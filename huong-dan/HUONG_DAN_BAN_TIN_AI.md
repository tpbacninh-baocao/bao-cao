# Hướng dẫn: Bản tin văn bản đến do AI viết (phục vụ giao ban)

Trang **Văn bản đến → 📚 Tổng hợp → 🤖 Bản tin AI** hiện các bản tin do AI viết theo văn phong báo cáo giao ban
(I. Tình hình tiếp nhận; II. Chỉ đạo quan trọng; III. Nhiệm vụ theo đơn vị chủ trì; IV. Lịch họp, mốc hạn; V. Đề xuất chỉ đạo).

- Phần "Bản tin chỉ đạo" (không AI, không tốn phí) vẫn là mặc định, dùng tóm tắt đã quét sẵn.
- Bản tin AI chỉ viết **khi quản trị bấm**, mỗi lần tốn phí gọi AI (ước tính: bản tin tuần khoảng 10–20 nghìn đồng, bản tin tháng khoảng 30–50 nghìn đồng).
- Bản tin được khóa bằng **mật khẩu xem**, chỉ mở được trong app. Văn bản mật không gửi cho AI.
- AI chỉ dựa trên dữ liệu đã quét; vẫn phải **đối chiếu văn bản gốc** trước khi đưa vào báo cáo chính thức.

## Cài đặt một lần (quản trị)

1. Tạo khóa AI:
   - Vào **console.anthropic.com**, đăng nhập (hoặc tạo tài khoản của cơ quan), nạp tiền ở mục **Billing**.
   - Vào **API Keys → Create Key**, đặt tên "Ban tin van ban den", bấm tạo, **chép khóa** (chỉ hiện một lần).
2. Dán khóa vào kho GitHub:
   - Mở kho `bao-cao` → **Settings → Secrets and variables → Actions → New repository secret**.
   - Name: `ANTHROPIC_API_KEY`; Secret: dán khóa vừa chép → **Add secret**.
   - Không dán khóa vào chỗ nào khác (không gửi qua Zalo, mail, không ghi vào tệp).
3. Các secret `VANBAN_TOKEN`, `MAT_KHAU_XEM` đã có sẵn (dùng chung với tác vụ "Lấy văn bản đến").

## Viết một bản tin

1. Mở trang Văn bản đến bằng tài khoản quản trị → **📚 Tổng hợp → 🤖 Bản tin AI** → bấm **✍ Viết bản tin mới (quản trị)**
   (hoặc vào kho GitHub → **Actions → Viết bản tin AI**).
2. Bấm **Run workflow**, chọn kỳ: `tuan-nay` (tuần này), `tuan-truoc`, `thang-nay`, `thang-truoc` → **Run workflow**.
3. Chờ khoảng 2–3 phút (dấu tích xanh), quay lại app bấm **↻ Tải lại bản tin**.
4. Dùng nút **In / PDF**, **Word**, **Sao chép** để đưa vào báo cáo tuần, tháng.

App giữ 10 bản tin gần nhất; viết lại cùng một kỳ thì bản mới thay bản cũ.

## Khi có lỗi (dấu X đỏ trên GitHub)

Bấm vào lần chạy → bước **AI viết bản tin** để xem dòng báo lỗi:

| Báo lỗi | Cách xử lý |
|---|---|
| Chưa đặt secret ANTHROPIC_API_KEY | Làm bước 2 phần Cài đặt |
| Khóa AI không đúng hoặc đã bị thu hồi | Tạo khóa mới, dán lại secret |
| AI đang quá tải hoặc hết hạn mức | Kiểm tra tiền trong Billing; chạy lại sau ít phút |
| Kỳ … chưa có văn bản đến nào | Chọn kỳ khác |
| AI từ chối viết bản tin | Chạy lại; nếu vẫn lỗi, báo người hỗ trợ |

Đổi mật khẩu xem: chạy lại tác vụ để viết bản tin mới bằng mật khẩu mới (bản tin cũ khóa bằng mật khẩu cũ sẽ không mở được).
