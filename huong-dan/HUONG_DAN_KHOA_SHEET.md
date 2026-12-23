# Khóa Google Sheet "Bản tin nhanh"

Trước đây app đọc Sheet bằng link nên Sheet phải mở "Bất kỳ ai có đường liên kết". Nay app đọc qua Apps Script, Sheet để **Hạn chế** được.

**Làm đúng thứ tự: Bước 1 xong, kiểm tra đúng, rồi mới làm Bước 3.** Làm bằng tài khoản Google là chủ Sheet.

## Bước 1. Dán Apps Script mới (khoảng 3 phút)
1. Mở tệp `cong-cu/apps-script-dong-bo.gs` trên GitHub → bấm nút **Copy raw file** (hai ô vuông chồng nhau, góc phải).
2. Mở Sheet → **Tiện ích mở rộng → Apps Script** → bấm vào khung mã, **Ctrl+A**, **Ctrl+V** → 💾 **Lưu**.
3. **Triển khai → Quản lý các bản triển khai → ✎ → Phiên bản: Phiên bản mới → Triển khai**. Không tạo bản triển khai mới (địa chỉ sẽ đổi).

Không phải cấp thêm quyền, không đổi mã bí mật, không phải tạo lại `cau_hinh.json`.

## Bước 2. Kiểm tra trước khi khóa
GitHub kho `bao-cao` → **Actions → Lấy tin tức → Run workflow**. Khoảng 1 phút sau mở lượt chạy vừa xong → **lay** → **Đọc Sheet, khóa bản tin**:
- Thấy "**Đọc Sheet qua Apps Script (Sheet không cần mở link)**" là đúng → làm Bước 3.
- Thấy "Apps Script là bản cũ" → làm lại Bước 1, nhớ mục 3 (Phiên bản mới).

## Bước 3. Khóa Sheet
1. Mở Sheet → **Chia sẻ** → *Quyền truy cập chung* → đổi sang **Hạn chế** → **Xong**.
2. Ai cần mở thẳng Sheet thì thêm đích danh email người đó.
3. Chạy lại **Lấy tin tức** như Bước 2: dấu ✔ xanh là đúng.
4. Mở link Sheet bằng cửa sổ ẩn danh (Ctrl+Shift+N): phải hiện yêu cầu đăng nhập.

## Khi có lỗi
| Thấy | Cách xử lý |
|---|---|
| "Sheet đã khóa nhưng Apps Script còn bản cũ" | Làm lại Bước 1. Bản tin cũ trên app vẫn còn, không mất |
| "Apps Script báo sai mã bí mật" | App → ⚙ Cài đặt → Đồng bộ Google Sheet → Thử kết nối, tạo lại `cau_hinh.json` |
| "Không đọc được Sheet qua Apps Script" | Google bận; lượt sau tự đọc lại |

App, lịch họp, chỉ đạo, giao việc và các tác vụ AI đang ghi vào Sheet không bị ảnh hưởng: đều dùng Apps Script hoặc tài khoản của chủ Sheet.
Trang web hoặc phần mềm khác (nếu có) đang đọc Sheet bằng link công khai sẽ không đọc được nữa.
