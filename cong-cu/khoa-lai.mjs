// Đổi mật khẩu xem mà không mất dữ liệu. Chạy ở ĐẦU mỗi tác vụ có đọc, ghi tệp khóa bằng mật khẩu xem.
// 1. Mật khẩu ĐANG DÙNG = mật khẩu mở được cau_hinh.json đang có trên trang web, chọn trong 2 secret:
//    MAT_KHAU_XEM và MAT_KHAU_XEM_CU (chỉ có trong lúc đổi mật khẩu). Nhờ vậy đổi secret trước hay tải cau_hinh.json trước đều được.
// 2. Tệp dữ liệu nào còn khóa bằng mật khẩu kia thì khóa lại bằng mật khẩu đang dùng, giữ nguyên nội dung (lịch sử bản tin, giờ văn bản về…).
// 3. Ghi mật khẩu đang dùng vào biến MK_DUNG cho các bước sau. Không khớp mật khẩu nào → để trống: các bước sau bỏ qua, tệp cũ giữ nguyên.
// BAT_BUOC=1 (tác vụ "Đổi mật khẩu xem"): chưa đổi xong hoặc còn tệp không mở được thì báo lỗi. BAT_BUOC=khop ("Viết bản tin AI"): chỉ báo lỗi khi không khớp.
// Nhật ký tác vụ công khai: chỉ in tên tệp và kết quả.
import { readFileSync, writeFileSync, appendFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pbkdf2Sync, randomBytes, createCipheriv, createDecipheriv } from 'node:crypto';

const GOC = process.env.THU_MUC || join(dirname(fileURLToPath(import.meta.url)), '..'), LAP = 250000, BB = process.env.BAT_BUOC === '1', KHOP = !!process.env.BAT_BUOC;
const TEP = ['van-ban-den.mahoa.json', 'tin-tuc.mahoa.json', 'bao-cao-sang.mahoa.json', 'ban-tin-ai.mahoa.json'];
const moi = process.env.MAT_KHAU_XEM || '', cu = process.env.MAT_KHAU_XEM_CU || '';

const khoa = (mk, o) => pbkdf2Sync(Buffer.from(mk, 'utf8'), Buffer.from(o.salt, 'base64'), o.lap || LAP, 32, 'sha256');
function mo(o, mk) {
  if (!mk) return null;
  try { const b = Buffer.from(o.du, 'base64'), d = createDecipheriv('aes-256-gcm', khoa(mk, o), Buffer.from(o.iv, 'base64'));
    d.setAuthTag(b.subarray(b.length - 16)); return Buffer.concat([d.update(b.subarray(0, b.length - 16)), d.final()]); } catch { return null; }
}
const doc = t => JSON.parse(readFileSync(join(GOC, t), 'utf8'));
function choBuocSau(mk) {
  if (!process.env.GITHUB_ENV) return;
  const h = 'HET_' + randomBytes(12).toString('hex'); appendFileSync(process.env.GITHUB_ENV, `MK_DUNG<<${h}\n${mk}\n${h}\n`);
}

let dung = moi, kia = cu;
const ch = existsSync(join(GOC, 'cau_hinh.json')) ? doc('cau_hinh.json') : null;
if (ch && ch.maHoa) {
  if (mo(ch, moi)) console.log('Trang web đang dùng: mật khẩu trong secret MAT_KHAU_XEM.' + (cu ? ' Đổi xong thì xóa secret MAT_KHAU_XEM_CU.' : ''));
  else if (mo(ch, cu)) { dung = cu; kia = moi;
    console.log('::warning::Trang web còn dùng mật khẩu CŨ (cau_hinh.json mới chưa lên GitHub). Tác vụ tạm chạy bằng mật khẩu cũ, dữ liệu không bị ảnh hưởng.');
    if (BB) console.log('CHƯA ĐỔI XONG: hãy tải cau_hinh.json MỚI lên GitHub (Add file → Upload files → Commit changes).'); }
  else { choBuocSau('');
    console.log('::' + (KHOP ? 'error' : 'warning') + '::Secret MAT_KHAU_XEM (và MAT_KHAU_XEM_CU nếu có) KHÔNG mở được cau_hinh.json trên trang web: giữ nguyên dữ liệu cũ, chưa cập nhật. Đang đổi mật khẩu thì tải cau_hinh.json mới lên GitHub, hoặc thêm secret MAT_KHAU_XEM_CU = mật khẩu xem cũ.');
    process.exit(KHOP ? 3 : 0); }
}
if (!dung) { choBuocSau(''); console.error('Chưa có secret MAT_KHAU_XEM.'); process.exit(2); }
choBuocSau(dung);

let loi = 0;
for (const t of TEP) {
  if (!existsSync(join(GOC, t))) continue;
  const o = doc(t);
  if (mo(o, dung)) { console.log(t + ': đúng mật khẩu đang dùng'); continue; }
  const nd = mo(o, kia);
  if (!nd) { loi++; console.log(t + ': KHÔNG mở được bằng mật khẩu nào' + (cu ? '' : ' (chưa có secret MAT_KHAU_XEM_CU)')); continue; }
  const salt = randomBytes(16), iv = randomBytes(12), c = createCipheriv('aes-256-gcm', khoa(dung, { salt: salt.toString('base64') }), iv);
  const ra = { ...o, lap: LAP, salt: salt.toString('base64'), iv: iv.toString('base64'), du: Buffer.concat([c.update(nd), c.final(), c.getAuthTag()]).toString('base64') };
  const thu = mo(ra, dung); if (!thu || Buffer.compare(thu, nd)) { loi++; console.log(t + ': khóa lại không khớp – giữ tệp cũ'); continue; }
  writeFileSync(join(GOC, t), JSON.stringify(ra) + '\n'); console.log(t + ': ĐÃ KHÓA LẠI bằng mật khẩu đang dùng');
}
if (loi && BB) { console.log('::error::Còn ' + loi + ' tệp chưa khóa lại được.'); process.exit(4); }
if (BB && dung === cu && moi !== cu) process.exit(5);
