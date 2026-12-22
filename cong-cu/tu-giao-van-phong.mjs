// Tự giao việc văn bản đến cho cán bộ Văn phòng và tự gửi email (chạy trong tác vụ "Lấy văn bản đến", 20 phút/lần).
// - Bảng phân công (tên, email cán bộ) và theo dõi giao việc chỉ nằm trên Google Sheet: đọc, ghi qua Apps Script (doc_vp, ghi_vp, gui_mail_vp).
// - Địa chỉ + mã Apps Script lấy từ cau_hinh.json (giải khóa bằng MAT_KHAU_XEM), hoặc secret DONG_BO_URL, DONG_BO_MA.
// - Chỉ chạy khi quản trị đã bật "🤖 Tự giao" ở 🏛 Văn phòng → ⚙ Phân công; chỉ xét văn bản nhận từ ngày bật.
// - Nhật ký tác vụ là CÔNG KHAI: chỉ in số lượng, không in tên, số văn bản, nội dung, địa chỉ.
// Dùng:  MAT_KHAU_XEM=... node cong-cu/tu-giao-van-phong.mjs <van-ban-den.json>
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pbkdf2Sync, createDecipheriv } from 'node:crypto';

const GOC = join(dirname(fileURLToPath(import.meta.url)), '..');
const MOI_LAN = 40;            // tối đa văn bản tự giao mỗi lần chạy
const THU_LAI_NGAY = 2;        // gửi lại email lỗi trong 2 ngày, tối đa 3 lần
const bao = t => console.log('[Tự giao Văn phòng] ' + t);
const thoat = t => { bao(t); process.exit(0); };

const vao = process.argv[2];
if (!vao || !existsSync(vao)) thoat('Không có tệp văn bản đến – bỏ qua.');

function giaiMa(o, mk) {
  const buf = Buffer.from(o.du, 'base64');
  const k = pbkdf2Sync(Buffer.from(mk, 'utf8'), Buffer.from(o.salt, 'base64'), o.lap || 250000, 32, 'sha256');
  const d = createDecipheriv('aes-256-gcm', k, Buffer.from(o.iv, 'base64'));
  d.setAuthTag(buf.subarray(buf.length - 16));
  return Buffer.concat([d.update(buf.subarray(0, buf.length - 16)), d.final()]).toString('utf8');
}
function cauHinhDongBo() {
  const u = process.env.DONG_BO_URL || '', m = process.env.DONG_BO_MA || '';
  if (u && m) return { url: u, ma: m };
  const mk = process.env.MAT_KHAU_XEM || '', tep = join(GOC, 'cau_hinh.json');
  if (mk.length < 8 || !existsSync(tep)) return null;
  try { let o = JSON.parse(readFileSync(tep, 'utf8')); if (o && o.maHoa) o = JSON.parse(giaiMa(o, mk)); const c = o && o.dongBo; return c && c.url && c.ma ? c : null; }
  catch { return null; }
}
const cfg = cauHinhDongBo();
if (!cfg) thoat('Chưa có cấu hình đồng bộ Google Sheet trong cau_hinh.json (hoặc secret DONG_BO_URL, DONG_BO_MA) – bỏ qua.');
if (!/^https:\/\/script\.google(usercontent)?\.com\//.test(cfg.url)) thoat('Địa chỉ Apps Script không hợp lệ – bỏ qua.');

async function goi(loai, du) {
  const r = await fetch(cfg.url, { method: 'POST', redirect: 'follow', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ ma: cfg.ma, loai, du: du == null ? null : du, nguoi: 'Tự động', luc: new Date().toISOString() }) });
  let j; try { j = await r.json(); } catch { throw new Error('Apps Script trả lời không đúng khuôn dạng (chưa triển khai, chưa cấp quyền?)'); }
  if (!j || !j.ok) throw new Error('Apps Script báo lỗi (' + loai + ')');
  return j;
}

const cs = {};
new Function('window', readFileSync(join(GOC, 'nguon/van_ban_den_chung.js'), 'utf8'))(cs);
const V = cs.VBDC;

let data;
try { data = JSON.parse(readFileSync(vao, 'utf8')); if (!Array.isArray(data.van_ban)) throw 0; } catch { thoat('Tệp văn bản đến không hợp lệ – bỏ qua.'); }

const homVN = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
const HOM = homVN();
const khoaVB = v => String(v.so_den || v.so_ky_hieu || '');
const soKH = v => v.so_ky_hieu || (v.so_den ? 'Số đến ' + v.so_den : '(chưa có số)');
const nhoNhat = (v, f) => { const hs = []; if (v[f]) hs.push(v[f]); (v.nhiem_vu || []).forEach(n => { if (n && n[f]) hs.push(n[f]); }); hs.sort(); return hs[0] || null; };
const dmy = s => s ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : '';
const linkAnToan = u => /^https:\/\/(drive|docs)\.google\.com\//.test(u || '') ? u : '';
const laVP = v => (v.mat ? V.maDV(v.don_vi_chu_tri) : V.khoaDV(v.don_vi_chu_tri)) === 'VP';

async function chay() {
  let d;
  try { d = await goi('doc_vp'); } catch (e) { thoat('Chưa đọc được Google Sheet: ' + e.message + ' – bỏ qua.'); }
  if (!d.phien_ban) thoat('Apps Script trên Sheet là bản cũ (cần dán bản mới, triển khai phiên bản mới) – bỏ qua.');
  const pc = d.phan_cong, tg = pc && pc.tu_giao;
  if (!pc || !tg || !tg.bat) thoat('Chưa bật tự giao (🏛 Văn phòng → ⚙ Phân công) – bỏ qua.');
  const cbs = {}; (pc.can_bo || []).forEach(c => { cbs[c.ma] = c; });
  const ten = m => (cbs[m] && cbs[m].ten) || '';
  const td = {}; (d.theo_doi || []).forEach(r => { if (r && r.k) td[r.k] = r; });
  const tuNgay = tg.tu_ngay || HOM;
  const luc = new Date().toISOString();

  const hien = (v, r) => ({ vai: 'Chủ trì', link: v.mat ? '' : linkAnToan(v.thu_muc_url || ''), so: soKH(v), ngay_nhan: dmy(v.ngay_nhan),
    trich_yeu: (v.mat ? 'Văn bản mật – xử lý theo quy định' : (v.trich_yeu || '')).slice(0, 400), han: dmy(nhoNhat(v, 'han')),
    linh_vuc: V.lvVP(r.lv).ten, lanh_dao: ten(r.ld), chu_tri: ten(r.cb), phoi_hop: (r.ph || []).map(ten).join('; '), han_giao: dmy(r.han),
    trang_thai: r.tt === 'dang' ? 'Đang thực hiện' : 'Đã giao', tien_do: r.pt || 0, ghi_chu: r.gc || '', nhac: '' });

  // 1. Văn bản mới do Văn phòng chủ trì, chưa có trên Sheet → giao theo bảng phân công
  const moi = [], boQua = { chuaRo: 0, chuaXN: 0, khongChac: 0 };
  for (const v of data.van_ban) {
    const k = khoaVB(v); if (!k || td[k]) continue;
    if ((v.ngay_nhan || '') < tuNgay || !laVP(v)) continue;
    if (v.trang_thai === 'Hoàn thành' || v.trang_thai === 'Chỉ để biết') continue;
    if (tg.xac_nhan && !v.chu_tri_da_xac_nhan) { boQua.chuaXN++; continue; }
    const lv = V.lvVanBan(v);
    if (tg.chac && lv.tin !== 'cao') { boQua.khongChac++; continue; }
    const md = pc.mac_dinh || {}, x = (lv.ma === 'khac' ? md : (pc.linh_vuc || {})[lv.ma]) || {};
    const cb = cbs[x.chu_tri] ? x.chu_tri : '';
    if (!cb) { boQua.chuaRo++; continue; }
    const hanVB = nhoNhat(v, 'han');
    let han = nhoNhat(v, 'han_noi_bo');
    if (!han && hanVB) { han = V.luiNgayLam(hanVB, 2); if (v.ngay_nhan && han < v.ngay_nhan) han = hanVB; }
    const r = { k, lv: lv.ma, ld: (cbs[x.lanh_dao] ? x.lanh_dao : '') || (cbs[md.lanh_dao] ? md.lanh_dao : ''), cb,
      ph: (x.phoi_hop || []).filter(m => cbs[m] && m !== cb), han: han || '', tt: 'giao', pt: 0, gc: '', tu: 1, luc, nguoi: 'Tự động',
      ls: [{ luc, nd: 'Tự giao theo bảng phân công: ' + ten(cb) }] };
    moi.push({ v, r });
    if (moi.length >= MOI_LAN) break;
  }
  if (moi.length) await goi('ghi_vp', moi.map(o => ({ rec: o.r, hien: hien(o.v, o.r) })));

  // 2. Gửi email: văn bản vừa giao + văn bản tự giao trước đó chưa gửi được (trong 2 ngày, tối đa 3 lần)
  const coEmail = m => cbs[m] && /@/.test(cbs[m].email || '');
  const theoK = {}; data.van_ban.forEach(v => { theoK[khoaVB(v)] = v; });
  const ds = moi.map(o => o.r).filter(r => coEmail(r.cb));
  Object.values(td).forEach(r => { if (r.tu && !r.mail && (r.mailLoi || 0) < 3 && ['giao', 'dang'].includes(r.tt) && coEmail(r.cb) && theoK[r.k]
    && Date.now() - Date.parse(r.ls && r.ls[0] ? r.ls[0].luc : r.luc) < THU_LAI_NGAY * 86400e3) ds.push(r); });
  let gui = 0, thu = 0, loi = 0;
  if (ds.length) {
    let j = null;
    try { j = await goi('gui_mail_vp', { ds: ds.slice(0, 60).map(r => ({ k: r.k, kieu: 'giao' })) }); } catch (e) { bao('Chưa gửi được email: ' + e.message); }
    const lucM = new Date().toISOString(), daGui = new Set(((j && j.gui) || []).map(o => o.k));
    gui = daGui.size; thu = (j && j.so_thu) || 0; loi = ds.length - gui;
    const capNhat = ds.slice(0, 60).map(r => {
      const r2 = Object.assign({}, r, { luc: lucM });
      if (daGui.has(r.k)) { r2.mail = lucM; r2.mailToi = ten(r.cb); r2.ls = (r.ls || []).concat([{ luc: lucM, nd: 'Đã gửi email (' + ten(r.cb) + ')' }]).slice(-12); }
      else r2.mailLoi = (r.mailLoi || 0) + 1;
      return { rec: r2, hien: hien(theoK[r.k], r2) };
    });
    await goi('ghi_vp', capNhat);
  }
  bao('Văn bản mới tự giao: ' + moi.length + ' · email đã gửi: ' + gui + ' việc (' + thu + ' thư)' + (loi ? ' · chưa gửi được: ' + loi : '') +
    (boQua.chuaRo ? ' · chưa rõ người phụ trách: ' + boQua.chuaRo : '') + (boQua.chuaXN ? ' · chờ xác nhận chủ trì: ' + boQua.chuaXN : '') +
    (boQua.khongChac ? ' · chưa chắc lĩnh vực: ' + boQua.khongChac : '') + '.');
}
chay().catch(e => thoat('Lỗi: ' + e.message + ' – bỏ qua lần này.'));
