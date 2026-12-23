// Đổi mật khẩu xem: mở các tệp dữ liệu đã khóa bằng mật khẩu CŨ rồi khóa lại bằng mật khẩu MỚI, giữ nguyên nội dung
// (lịch sử bản tin, báo cáo sáng, giờ văn bản về…). Tệp đã mở được bằng mật khẩu mới thì bỏ qua.
// Dùng:  MAT_KHAU_XEM=<mới> MAT_KHAU_XEM_CU=<cũ> node cong-cu/khoa-lai.mjs
// Nhật ký tác vụ công khai: chỉ in tên tệp và kết quả.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pbkdf2Sync, randomBytes, createCipheriv, createDecipheriv } from 'node:crypto';

const GOC = process.env.THU_MUC || join(dirname(fileURLToPath(import.meta.url)), '..'), LAP = 250000;
const TEP = ['van-ban-den.mahoa.json', 'tin-tuc.mahoa.json', 'bao-cao-sang.mahoa.json', 'ban-tin-ai.mahoa.json'];
const moi = process.env.MAT_KHAU_XEM || '', cu = process.env.MAT_KHAU_XEM_CU || '';
if (!moi) { console.error('Chưa có secret MAT_KHAU_XEM (mật khẩu xem mới).'); process.exit(2); }

const khoa = (mk, o) => pbkdf2Sync(Buffer.from(mk, 'utf8'), Buffer.from(o.salt, 'base64'), o.lap || LAP, 32, 'sha256');
function mo(o, mk) {
  if (!mk) return null;
  try { const b = Buffer.from(o.du, 'base64'), d = createDecipheriv('aes-256-gcm', khoa(mk, o), Buffer.from(o.iv, 'base64'));
    d.setAuthTag(b.subarray(b.length - 16)); return Buffer.concat([d.update(b.subarray(0, b.length - 16)), d.final()]); } catch { return null; }
}
const doc = t => JSON.parse(readFileSync(join(GOC, t), 'utf8'));

// Mật khẩu trong secret phải đúng là mật khẩu của cau_hinh.json đang có trong kho – sai thì dừng, không đụng tệp nào
if (existsSync(join(GOC, 'cau_hinh.json')) && !mo(doc('cau_hinh.json'), moi)) {
  console.error('DỪNG: secret MAT_KHAU_XEM không mở được cau_hinh.json trong kho. Kiểm tra: đã tải cau_hinh.json MỚI lên GitHub chưa, secret có đúng mật khẩu xem mới không (không thừa dấu cách).');
  process.exit(3);
}
let loi = 0;
for (const t of TEP) {
  if (!existsSync(join(GOC, t))) { console.log(t + ': không có – bỏ qua'); continue; }
  const o = doc(t);
  if (mo(o, moi)) { console.log(t + ': đã đúng mật khẩu mới'); continue; }
  const nd = mo(o, cu);
  if (!nd) { loi++; console.log(t + ': KHÔNG mở được bằng mật khẩu cũ (secret MAT_KHAU_XEM_CU)'); continue; }
  const salt = randomBytes(16), iv = randomBytes(12), c = createCipheriv('aes-256-gcm', khoa(moi, { salt: salt.toString('base64') }), iv);
  const du = Buffer.concat([c.update(nd), c.final(), c.getAuthTag()]);
  const ra = { ...o, lap: LAP, salt: salt.toString('base64'), iv: iv.toString('base64'), du: du.toString('base64') };
  if (Buffer.compare(mo(ra, moi), nd)) { loi++; console.log(t + ': khóa lại không khớp – giữ tệp cũ'); continue; }
  writeFileSync(join(GOC, t), JSON.stringify(ra) + '\n'); console.log(t + ': ĐÃ KHÓA LẠI');
}
if (loi) { console.error('Còn ' + loi + ' tệp chưa khóa lại được.'); process.exit(4); }
console.log('Xong. Hãy xóa secret MAT_KHAU_XEM_CU.');
