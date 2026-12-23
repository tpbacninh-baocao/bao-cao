// Lọc tệp văn bản đến NGAY SAU KHI TẢI VỀ, trước mọi bước khác (khóa, chia cho đơn vị, giao việc, báo cáo sáng, bản tin AI):
//   - bỏ hẳn văn bản có độ mật; - che tên doanh nghiệp, mã số thuế bằng "•••". Luật lọc: VBDC.locVanBan (nguon/van_ban_den_chung.js).
// Ghi đè chính tệp vào. Lọc lỗi thì xóa tệp và dừng tác vụ, không để dữ liệu chưa lọc đi tiếp.
// Nhật ký tác vụ là CÔNG KHAI: không in tên, số văn bản, số lượng văn bản mật.
// Dùng:  node cong-cu/loc-van-ban-den.mjs <van-ban-den.json>
import { readFileSync, writeFileSync, rmSync } from 'node:fs';
import { VBDC } from './don-vi.mjs';

const tep = process.argv[2];
if (!tep) { console.error('Thiếu tham số: <van-ban-den.json>'); process.exit(2); }
try {
  const d = JSON.parse(readFileSync(tep, 'utf8'));
  if (!Array.isArray(d.van_ban)) throw new Error('thiếu van_ban');
  writeFileSync(tep, JSON.stringify(VBDC.locVanBan(d)));
  console.log('DA-LOC');
} catch { rmSync(tep, { force: true }); console.error('Không lọc được tệp văn bản đến – dừng, giữ nguyên dữ liệu cũ.'); process.exit(3); }
