# Bản nội bộ – dùng app trên máy mạng nội bộ (chặn trang web, chỉ vào được Google)

Máy ở mạng nội bộ không mở được trang web của app, nhưng vào được Google Drive. Bản nội bộ là **2 tệp** (`index.html`, `van-ban-den.html`) chép về máy, mở bằng Chrome/Edge. App lấy **mọi dữ liệu từ Google Drive**: số liệu, văn bản đến, bản tin, báo cáo sáng, bản tin AI.

## 1. Cách hoạt động
- Số liệu: như cũ, đọc tệp số liệu trên Drive, tự kiểm tra 5 phút/lần.
- Văn bản đến và các tệp khác: tác vụ trên GitHub tự chép các tệp **đã khóa** lên thư mục con **`du-lieu-app`** trong thư mục Drive số liệu.
  - Tác vụ *Lấy văn bản đến* chép mỗi lần chạy, khi có thay đổi: 30 phút/lần (6h–23h) nếu đã bật đồng hồ hẹn giờ (`HUONG_DAN_TU_DONG.md`), chưa bật thì chỉ vài lần/ngày do lịch GitHub hay trễ.
  - Tác vụ *Bản nội bộ lên Google Drive* chạy khi app có bản mới, và hẹn 3 lần/ngày (6h15, 12h15, 17h15; GitHub có thể trễ vài giờ).
- App trên máy tự kiểm tra Drive: trang Văn bản đến 2 phút/lần, app chính 5 phút/lần.
- Tệp trên Drive đều đã khóa bằng mật khẩu xem. Mở app phải nhập **mật khẩu xem**.
- Việc chép lên Drive do Apps Script của Google Sheet làm (chạy bằng tài khoản chủ Sheet). GitHub không giữ quyền ghi Drive nào.

## 2. Làm một lần (quản trị)
1. **Cập nhật Apps Script:** mở Apps Script của Sheet "Bản tin nhanh" → dán lại toàn bộ tệp `cong-cu/apps-script-dong-bo.gs` → Lưu.
2. **Cấp quyền:** ở thanh trên chọn hàm **thuGuiEmail** → **▶ Chạy** → *Xem xét quyền* → chọn tài khoản → *Nâng cao* → *Đi tới …* → **Cho phép**. Lần này Google hỏi thêm quyền **Google Drive**.
3. **Triển khai phiên bản mới:** *Triển khai → Quản lý các bản triển khai → ✎ → Phiên bản: Phiên bản mới → Triển khai*.
4. Tài khoản chủ Sheet phải có **quyền sửa** thư mục Drive số liệu, vì Apps Script tạo thư mục con `du-lieu-app` trong đó.
5. Trên GitHub: *Actions → Bản nội bộ lên Google Drive → Run workflow*. Hoặc chờ lần chạy tự động. Nhật ký có dòng *"Đã lưu index.html …"* là xong.

## 3. Cài trên máy mạng nội bộ
1. **Kiểm tra mạng:** trên máy đó mở `https://www.googleapis.com/drive/v3/files`.
   - Thấy một trang chữ báo lỗi (có chữ *error*) là **được**.
   - Trình duyệt báo bị chặn thì nhờ quản trị mạng mở **`www.googleapis.com`**. Vào được drive.google.com chưa chắc đã vào được địa chỉ này.
2. Mở Google Drive → thư mục số liệu → **`du-lieu-app`** → tải **`index.html`** và **`van-ban-den.html`** về **cùng một thư mục** trên máy (ví dụ `D:\BaoCao`).
3. Mở `index.html` bằng Chrome hoặc Edge (nháy đúp, hoặc kéo tệp vào trình duyệt). Nhập **mật khẩu xem**. Có thể tạo lối tắt ra màn hình.
4. Bấm **Văn bản đến** để sang trang văn bản (mở thẳng `van-ban-den.html` cũng được).

## 4. Khi có bản app mới
Cuối màn hình hiện dải **"🆕 Có bản app mới"**. Tải lại 2 tệp trong `du-lieu-app`, chép đè lên 2 tệp cũ, rồi mở lại. Dữ liệu không phải tải lại, vì app luôn đọc dữ liệu mới nhất từ Drive.

## 5. Giới hạn của bản nội bộ
- Chưa dùng được **mật khẩu đơn vị**. Dùng mật khẩu xem (lãnh đạo) hoặc mật khẩu quản trị.
- Các chức năng ghi vào Google Sheet (phân công, chỉ đạo, lịch họp, mục 🏛 Văn phòng, nhật ký đăng nhập) chỉ chạy khi máy vào được `script.google.com`.
- Nút mở tệp văn bản gốc mở trang Google Drive/Docs. Máy vào được Drive là xem được.
- Đổi mật khẩu xem thì phải tải lại 2 tệp app (sau khi tác vụ chạy lại với `cau_hinh.json` mới).

## 6. Khi có trục trặc
- *"Trên Google Drive chưa có thư mục du-lieu-app"*: tác vụ chép chưa chạy được. Xem nhật ký tác vụ *Bản nội bộ lên Google Drive*.
  - Nếu báo *"Apps Script … chưa triển khai phiên bản mới, chưa cấp quyền Drive"* thì làm lại mục 2.
- *"Không tải được dữ liệu… (máy phải vào được www.googleapis.com)"*: xem mục 3, bước 1.
- Nhật ký báo *"Chưa có cấu hình Apps Script"*: thêm secret của kho `DONG_BO_URL` (địa chỉ web app) và `DONG_BO_MA` (mã đồng bộ). Thường không cần, vì đã có trong `cau_hinh.json`.
