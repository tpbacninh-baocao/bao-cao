// Lập "Báo cáo nhanh công việc trong ngày" (vai lãnh đạo cơ quan) từ tệp văn bản đến,
// rồi khóa bằng mật khẩu xem vào bao-cao-sang.mahoa.json (giữ 30 báo cáo gần nhất, mới nhất trước).
// Dùng:  MAT_KHAU_XEM=... node cong-cu/bao-cao-sang.mjs <van-ban-den.json> <tệp-ra> [YYYY-MM-DD]
// CHI_KHI_THIEU=1: đã có báo cáo của ngày đó và đã qua 7h sáng thì giữ nguyên (không ghi đè bản đầu ngày bằng số liệu trong ngày).
// Không có ngày thì lấy ngày hôm nay theo giờ Việt Nam. Không in số lượng/nội dung (nhật ký tác vụ công khai).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pbkdf2Sync, randomBytes, createCipheriv, createDecipheriv } from 'node:crypto';

const LAP = 250000, GIU = 30;
const [, , vao, ra, ngayVao] = process.argv;
const mk = process.env.MAT_KHAU_XEM || '';
if (!vao || !ra) { console.error('Thiếu tham số: <van-ban-den.json> <tệp-ra> [YYYY-MM-DD]'); process.exit(2); }
if (mk.length < 8) { console.error('Chưa có MAT_KHAU_XEM (hoặc quá ngắn).'); process.exit(2); }

const homVN = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
const ngay = (ngayVao || '').trim() || homVN();
if (!/^\d{4}-\d{2}-\d{2}$/.test(ngay) || isNaN(Date.parse(ngay))) { console.error('Ngày không đúng dạng YYYY-MM-DD.'); process.exit(2); }

const GOC = join(dirname(fileURLToPath(import.meta.url)), '..');
const cs = {};
new Function('window', readFileSync(join(GOC, 'nguon/van_ban_den_chung.js'), 'utf8'))(cs);
const V = cs.VBDC;

let data;
try { data = JSON.parse(readFileSync(vao, 'utf8')); if (!Array.isArray(data.van_ban)) throw new Error('thiếu van_ban'); }
catch (e) { console.error('Tệp văn bản đến không hợp lệ: ' + e.message); process.exit(3); }

const khoa = salt => pbkdf2Sync(Buffer.from(mk, 'utf8'), salt, LAP, 32, 'sha256');
function giaiMa(o) {
  const buf = Buffer.from(o.du, 'base64');
  const d = createDecipheriv('aes-256-gcm', khoa(Buffer.from(o.salt, 'base64')), Buffer.from(o.iv, 'base64'));
  d.setAuthTag(buf.subarray(buf.length - 16));
  return Buffer.concat([d.update(buf.subarray(0, buf.length - 16)), d.final()]).toString('utf8');
}
function maHoa(txt) {
  const salt = randomBytes(16), iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', khoa(salt), iv);
  const ct = Buffer.concat([c.update(txt, 'utf8'), c.final(), c.getAuthTag()]);
  return { maHoa: 'AES-GCM', kdf: 'PBKDF2-SHA256', lap: LAP, salt: salt.toString('base64'), iv: iv.toString('base64'),
    du: ct.toString('base64'), ghiChu: 'Báo cáo sáng đã khóa bằng mật khẩu – chỉ mở được bằng app Báo cáo điều hành' };
}

const capNhat = data.cap_nhat_luc ? new Date(data.cap_nhat_luc).toLocaleString('vi-VN',
  { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' }) : '';
const r = V.baoCaoSang(V.chuanBi(data, ngay), ngay, { capNhat, ky: 'sang' });
const moi = { ngay, luc: new Date().toISOString(), nguon: data.cap_nhat_luc || '', tieu: r.tieu, html: r.html, text: r.text, so: r.so };

let cu = { phien_ban: 1, bao_cao: [] }, daChe = false;
/* Báo cáo các ngày trước lập khi chưa có bước che: che tên doanh nghiệp, mã số thuế trong tệp đang giữ */
function cheCu() { for (const b of cu.bao_cao) for (const k of ['html', 'text']) { const m = V.cheChuoi(b[k]); if (typeof b[k] === 'string' && m !== b[k].normalize('NFC')) { b[k] = m; daChe = true; } } }
const ghiCu = () => { if (daChe) { writeFileSync(ra, JSON.stringify(maHoa(JSON.stringify(cu))) + '\n'); console.log('DA-CHE báo cáo cũ'); } };
if (existsSync(ra)) {
  try { const o = JSON.parse(giaiMa(JSON.parse(readFileSync(ra, 'utf8')))); if (Array.isArray(o.bao_cao)) { cu = o; cheCu(); } }
  catch { console.log('Tệp cũ không mở được (có thể đã đổi mật khẩu xem) – lập tệp mới.'); }
}
const truocDo = cu.bao_cao.find(b => b.ngay === ngay);
if (truocDo && process.env.CHI_KHI_THIEU === '1' && new Date(Date.now() + 7 * 3600e3).getUTCHours() >= 7) { console.log('DA-CO báo cáo ngày ' + ngay); ghiCu(); process.exit(0); }
if (truocDo && truocDo.html === moi.html && truocDo.text === moi.text) { console.log('KHONG-DOI'); ghiCu(); process.exit(0); }
const ds = [moi, ...cu.bao_cao.filter(b => b.ngay !== ngay)].sort((a, b) => a.ngay < b.ngay ? 1 : -1).slice(0, GIU);
writeFileSync(ra, JSON.stringify(maHoa(JSON.stringify({ phien_ban: 1, cap_nhat_luc: moi.luc, bao_cao: ds }))) + '\n');
console.log('DA-GHI báo cáo ngày ' + ngay);
