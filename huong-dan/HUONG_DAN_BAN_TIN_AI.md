# Hướng dẫn: Bản tin văn bản đến do AI viết (phục vụ giao ban)

Trang **Văn bản đến → 📚 Tổng hợp → 🤖 Bản tin AI** hiện các bản tin do AI viết theo văn phong báo cáo giao ban
(I. Tình hình tiếp nhận; II. Chỉ đạo quan trọng; III. Nhiệm vụ theo đơn vị chủ trì; IV. Lịch họp, mốc hạn; V. Đề xuất chỉ đạo).

- Phần "Bản tin chỉ đạo" (không AI, không tốn phí) vẫn là mặc định, dùng tóm tắt đã quét sẵn.
- Bản tin tuần **tự viết vào chiều thứ Sáu**, từ 15h (đúng giờ khi đã bật đồng hồ hẹn giờ – `HUONG_DAN_TU_DONG.md`, Phần B; chưa bật thì có thể trễ vài giờ, sang tối). Mỗi tuần chỉ viết một lần.
- Kỳ khác, hoặc cần gấp: **quản trị bấm**. Chiều thứ Sáu đã bấm viết tuần này thì máy không viết lại.
- Tắt tự viết: kho GitHub → Actions → Viết bản tin AI → ⋯ → **Disable workflow** (khi đó cũng không bấm tay được).
- Bản tin được khóa bằng **mật khẩu xem**, chỉ mở được trong app. **Văn bản mật không gửi cho AI.**
- AI chỉ dựa trên dữ liệu đã quét; vẫn phải **đối chiếu văn bản gốc** trước khi đưa vào báo cáo chính thức.

## Chọn khóa AI

App dùng được 2 loại khóa. Có khóa Gemini thì dùng Gemini; không có thì dùng khóa Anthropic.

| | Google AI Studio (Gemini) – khuyên dùng lúc này | Anthropic (Claude) |
|---|---|---|
| Secret trên GitHub | `GEMINI_API_KEY` | `ANTHROPIC_API_KEY` |
| Chi phí | Có **mức miễn phí** (giới hạn số lần/ngày, đủ cho vài bản tin/tuần) | Phải nạp tiền trước |
| Lưu ý dữ liệu | Ở mức **miễn phí**, Google có thể dùng nội dung gửi lên để cải tiến sản phẩm và người của Google có thể đọc. Muốn tránh: bật thanh toán (Billing) cho dự án Google, khi đó nội dung không bị dùng. | Không dùng nội dung để huấn luyện |

## Cách 1 – Khóa Google AI Studio (Gemini)

1. Vào **aistudio.google.com** bằng tài khoản Google của cơ quan.
2. Bấm **Get API key** (hoặc biểu tượng 🔑) → **Create API key** → chọn một dự án Google Cloud (hoặc để tự tạo dự án mới) → bấm tạo.
3. **Chép khóa** (dạng `AIza…`).
   - Đây là khóa **riêng cho AI**, khác khóa Google Drive đang nhập trong ⚙ của app. Không dùng lẫn hai khóa.
4. Mở kho `bao-cao` trên GitHub → **Settings → Secrets and variables → Actions → New repository secret**:
   - Name: `GEMINI_API_KEY`
   - Secret: dán khóa → **Add secret**.
5. (Không bắt buộc) Đổi mô hình: cùng trang đó, thẻ **Variables → New repository variable**, Name `GEMINI_MODEL`, Value tên mô hình (ví dụ `gemini-2.5-pro`). Không đặt thì app tự dùng mô hình Flash mới nhất.

## Cách 2 – Khóa Anthropic (khi tài khoản đã nạp tiền)

1. Vào **console.anthropic.com** → **Billing** nạp tiền → **API Keys → Create Key** → chép khóa.
2. Thêm secret `ANTHROPIC_API_KEY` như bước 4 ở trên.
3. Muốn chuyển hẳn sang Claude thì xóa secret `GEMINI_API_KEY`.

Ước tính phí khi dùng Claude: bản tin tuần khoảng 10–20 nghìn đồng, bản tin tháng khoảng 30–50 nghìn đồng.

Không dán khóa vào chỗ nào khác (không gửi qua Zalo, mail, không ghi vào tệp). Các secret `VANBAN_TOKEN`, `MAT_KHAU_XEM` đã có sẵn.

## Viết một bản tin

1. Mở trang Văn bản đến bằng tài khoản quản trị → **📚 Tổng hợp → 🤖 Bản tin AI** → bấm **✍ Viết bản tin mới (quản trị)**
   (hoặc vào kho GitHub → **Actions → Viết bản tin AI**).
2. Bấm **Run workflow**, chọn kỳ: `tuan-nay` (tuần này), `tuan-truoc`, `thang-nay`, `thang-truoc` → **Run workflow**.
3. Chờ khoảng 2–7 phút (dấu tích xanh), quay lại app bấm **↻ Tải lại bản tin**. Google quá tải thì hệ thống **tự đổi sang mô hình khác**, chờ rồi thử lại (tối đa khoảng 28 phút) – không cần bấm lại.
   Đã bật nút chạy ngay (`HUONG_DAN_TU_DONG.md`, Phần B): chọn kỳ và bấm **✍ Viết bản tin mới** ngay trong app, không cần sang GitHub.
4. Dùng nút **In / PDF**, **Word**, **Sao chép** để đưa vào báo cáo tuần, tháng.

App giữ 10 bản tin gần nhất; viết lại cùng một kỳ thì bản mới thay bản cũ.

## Khi có lỗi (dấu X đỏ trên GitHub)

Bấm vào lần chạy → bước **AI viết bản tin** để xem dòng báo lỗi:

| Báo lỗi | Cách xử lý |
|---|---|
| Chưa đặt khóa AI | Làm Cách 1 (hoặc Cách 2) |
| Khóa Gemini không đúng | Tạo lại khóa ở aistudio.google.com, dán lại secret `GEMINI_API_KEY` |
| Google từ chối khóa Gemini | Kiểm tra khóa tạo ở AI Studio (không phải khóa Drive), dự án còn hoạt động |
| Gemini báo hết hạn mức miễn phí | Chờ sang ngày hôm sau, hoặc bật Billing cho dự án Google |
| Máy chủ Gemini của Google đang quá tải (503) | Đã thử hết các mô hình nhiều lần – chạy lại sau 1–2 giờ |
| Không có mô hình … | Xóa hoặc sửa biến `GEMINI_MODEL` |
| Khóa AI (ANTHROPIC_API_KEY) không đúng / tài khoản hết tiền | Nạp tiền, tạo khóa mới, hoặc chuyển sang Gemini |
| Kỳ … chưa có văn bản đến nào | Chọn kỳ khác |
| AI từ chối / Gemini chặn yêu cầu | Chạy lại; nếu vẫn lỗi, báo người hỗ trợ |

Đổi mật khẩu xem: chạy lại tác vụ để viết bản tin mới bằng mật khẩu mới (bản tin cũ khóa bằng mật khẩu cũ sẽ không mở được).
