// Chuyển "Báo cáo nhanh công việc trong ngày" cho Apps Script của Google Sheet để gửi email khoảng 6h sáng (mỗi ngày một thư).
// - Địa chỉ người nhận nằm ở Apps Script (chủ Sheet, hoặc thuộc tính EMAIL_BAO_CAO_SANG), KHÔNG có trong kho, không in ra nhật ký.
// - Địa chỉ + mã Apps Script: secret DONG_BO_URL, DONG_BO_MA hoặc cau_hinh.json (giải khóa bằng MAT_KHAU_XEM).
// - Nhật ký tác vụ là CÔNG KHAI: chỉ in tình trạng. Lỗi ở đây không làm hỏng việc lập báo cáo.
// Dùng:  MAT_KHAU_XEM=... [GUI_NGAY=1] node cong-cu/gui-bao-cao-sang.mjs <van-ban-den.json> [YYYY-MM-DD]
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pbkdf2Sync, createDecipheriv } from 'node:crypto';

const GOC = join(dirname(fileURLToPath(import.meta.url)), '..');
const thoat = t => { console.log('[Email báo cáo sáng] ' + t); process.exit(0); };
const [, , vao, ngayVao] = process.argv;
if (!vao || !existsSync(vao)) thoat('Không có tệp văn bản đến – bỏ qua.');
const homVN = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10), ngay = (ngayVao || '').trim() || homVN;
if (!/^\d{4}-\d{2}-\d{2}$/.test(ngay)) thoat('Ngày không đúng dạng – bỏ qua.');

function giaiMa(o, mk) {
  const buf = Buffer.from(o.du, 'base64'), k = pbkdf2Sync(Buffer.from(mk, 'utf8'), Buffer.from(o.salt, 'base64'), o.lap || 250000, 32, 'sha256');
  const d = createDecipheriv('aes-256-gcm', k, Buffer.from(o.iv, 'base64')); d.setAuthTag(buf.subarray(buf.length - 16));
  return Buffer.concat([d.update(buf.subarray(0, buf.length - 16)), d.final()]).toString('utf8');
}
function cauHinh() {
  const u = process.env.DONG_BO_URL || '', m = process.env.DONG_BO_MA || ''; if (u && m) return { url: u, ma: m };
  try { const o = JSON.parse(readFileSync(join(GOC, 'cau_hinh.json'), 'utf8')), c = (o.maHoa ? JSON.parse(giaiMa(o, process.env.MAT_KHAU_XEM || '')) : o).dongBo; return c && c.url && c.ma ? c : null; } catch { return null; }
}
const cfg = cauHinh();
if (!cfg || !/^https:\/\/script\.google(usercontent)?\.com\//.test(cfg.url)) thoat('Chưa có cấu hình đồng bộ Google Sheet – bỏ qua.');

const cs = {};
new Function('window', readFileSync(join(GOC, 'nguon/van_ban_den_chung.js'), 'utf8'))(cs);
const V = cs.VBDC;
let data;
try { data = JSON.parse(readFileSync(vao, 'utf8')); if (!Array.isArray(data.van_ban)) throw 0; } catch { thoat('Tệp văn bản đến không hợp lệ – bỏ qua.'); }
const luc = data.cap_nhat_luc ? new Date(data.cap_nhat_luc) : null;
const capNhat = luc ? luc.toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' }) : '';
const r = V.baoCaoSang(V.chuanBi(data, ngay), ngay, { capNhat, ky: 'sang' });
const cu = luc && Date.now() - luc.getTime() > 36 * 3600e3 ? '<p style="color:#b91c1c"><b>Lưu ý:</b> số liệu Sổ theo dõi chưa được cập nhật từ ' + capNhat + ' – kiểm tra tác vụ quét văn bản đến.</p>' : '';

const TT = { 'hen-6h': 'Đã nhận, hẹn gửi khoảng 6h sáng.', 'da-gui': 'Đã gửi (mỗi ngày một thư).', 'qua-gio': 'Đã quá buổi sáng – không gửi.', 'da-tat': 'Đang tắt gửi email.', 'khac-ngay': 'Không phải báo cáo của hôm nay – không gửi.' };
try {
  const tl = await fetch(cfg.url, { method: 'POST', redirect: 'follow', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, signal: AbortSignal.timeout(120000),
    body: JSON.stringify({ ma: cfg.ma, loai: 'gui_bao_cao_sang', nguoi: 'Tự động', luc: new Date().toISOString(),
      du: { ngay, tieu_de: 'Báo cáo nhanh công việc ' + V.thu(ngay) + ' ' + V.dmy(ngay), html: cu + r.html, text: r.text, gui_ngay: process.env.GUI_NGAY === '1' } }) });
  const j = await tl.json().catch(() => null);
  if (j && j.ok) thoat(TT[j.tinh] || 'Đã chuyển.');
  thoat(j && /Không rõ yêu cầu/.test(j.loi || '') ? 'Apps Script trên Sheet là bản cũ – cần dán bản mới, triển khai phiên bản mới (huong-dan/HUONG_DAN_TU_DONG.md).' : 'Apps Script báo lỗi – chưa gửi được.');
} catch { thoat('Không kết nối được Apps Script – chưa gửi được.'); }
