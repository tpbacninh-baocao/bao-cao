// Đưa tệp (đã khóa) lên thư mục con "du-lieu-app" của thư mục Google Drive số liệu, cho BẢN NỘI BỘ của app
// (máy ở mạng nội bộ chặn trang web: mở app bằng tệp, đọc dữ liệu qua Google Drive).
// Ghi qua Apps Script của Sheet (chạy bằng tài khoản chủ Sheet) – kho không giữ quyền ghi Drive nào.
// Địa chỉ + mã Apps Script, link thư mục Drive lấy từ cau_hinh.json (giải khóa bằng MAT_KHAU_XEM);
// hoặc secret DONG_BO_URL, DONG_BO_MA, DRIVE_THU_MUC. Tệp không đổi (so mã băm) thì không gửi lại.
// Nhật ký tác vụ công khai: chỉ in tên tệp (vốn có sẵn trong kho) và kết quả.
// Dùng:  MAT_KHAU_XEM=... node cong-cu/day-len-drive.mjs <tệp> [<tệp> ...]
import { readFileSync, existsSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pbkdf2Sync, createDecipheriv, createHash } from 'node:crypto';

const GOC = join(dirname(fileURLToPath(import.meta.url)), '..');
const bao = t => console.log('[Đưa lên Drive] ' + t);
const thoat = t => { bao(t); process.exit(0); };
const tep = process.argv.slice(2).filter(p => existsSync(p));
if (!tep.length) thoat('Không có tệp nào – bỏ qua.');

function giaiMa(o, mk) {
  const buf = Buffer.from(o.du, 'base64');
  const k = pbkdf2Sync(Buffer.from(mk, 'utf8'), Buffer.from(o.salt, 'base64'), o.lap || 250000, 32, 'sha256');
  const d = createDecipheriv('aes-256-gcm', k, Buffer.from(o.iv, 'base64'));
  d.setAuthTag(buf.subarray(buf.length - 16));
  return Buffer.concat([d.update(buf.subarray(0, buf.length - 16)), d.final()]).toString('utf8');
}
function cauHinh() {
  let o = {};
  const mk = process.env.MAT_KHAU_XEM || '', p = join(GOC, 'cau_hinh.json');
  if (mk.length >= 8 && existsSync(p)) { try { const x = JSON.parse(readFileSync(p, 'utf8')); o = x && x.maHoa ? JSON.parse(giaiMa(x, mk)) : x || {}; } catch { o = {}; } }
  const url = process.env.DONG_BO_URL || (o.dongBo && o.dongBo.url) || '', ma = process.env.DONG_BO_MA || (o.dongBo && o.dongBo.ma) || '';
  const link = process.env.DRIVE_THU_MUC || o.link || '';
  return { url, ma, link };
}
function maLink(x) {
  const s = String(x || '').trim(); let m = s.match(/\/folders\/([\w-]{10,})/); if (m) return { loai: 'thuMuc', id: m[1] };
  m = s.match(/\/file\/d\/([\w-]{10,})/) || s.match(/[?&]id=([\w-]{10,})/); if (m) return { loai: 'file', id: m[1] };
  return /^[\w-]{20,}$/.test(s) ? { loai: 'thuMuc', id: s } : null;
}
const c = cauHinh();
if (!c.url || !c.ma) thoat('Chưa có cấu hình Apps Script (cau_hinh.json hoặc secret DONG_BO_URL, DONG_BO_MA) – bỏ qua.');
if (!/^https:\/\/script\.google(usercontent)?\.com\//.test(c.url)) thoat('Địa chỉ Apps Script không hợp lệ – bỏ qua.');
const tm = maLink(c.link);
if (!tm) thoat('Chưa có link thư mục Google Drive trong cấu hình – bỏ qua.');

async function goi(loai, du) {
  const r = await fetch(c.url, { method: 'POST', redirect: 'follow', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ ma: c.ma, loai, du, nguoi: 'Tự động', luc: new Date().toISOString() }) });
  let j; try { j = await r.json(); } catch { throw new Error('Apps Script trả lời không đúng khuôn dạng (chưa triển khai phiên bản mới, chưa cấp quyền Drive?)'); }
  if (!j || !j.ok) throw new Error((j && j.loi) ? String(j.loi).replace(/https?:\S+/g, '…').slice(0, 160) : 'Apps Script báo lỗi');
  return j;
}

let co = {};
try { const j = await goi('ds_tep_drive', { thu_muc: tm }); co = j.tep || {}; }
catch (e) { thoat('Chưa dùng được: ' + e.message + ' – bỏ qua.'); }
let gui = 0, giu = 0, loi = 0;
for (const p of tep) {
  const ten = basename(p), nd = readFileSync(p, 'utf8'), bam = createHash('sha256').update(nd).digest('hex');
  if (co[ten] === bam) { giu++; continue; }
  try { await goi('luu_tep_drive', { thu_muc: tm, ten, noi_dung: nd, bam }); gui++; bao('Đã lưu ' + ten); }
  catch (e) { loi++; bao('Chưa lưu được ' + ten + ': ' + e.message); }
}
bao('Xong: lưu mới ' + gui + ', không đổi ' + giu + (loi ? ', lỗi ' + loi : '') + '.');
