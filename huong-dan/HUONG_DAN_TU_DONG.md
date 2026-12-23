# Để app chạy tự động đúng giờ (email 6h sáng, lấy văn bản đến, bản tin)

## Vì sao trước đây chạy sai giờ
Lịch hẹn của GitHub (miễn phí) **không bảo đảm giờ**: hẹn 5h40 có hôm 8h22–10h29 mới chạy, nhiều lần bị bỏ qua. App đã đổi cách làm:

| Việc | Hiện nay (không phải làm gì) | Sau khi làm Phần A, B dưới đây |
|---|---|---|
| Nút bản tin trên Trang chủ (sáng, 11h30 trưa, 16h30 chiều) | Luôn có ngay khi mở app, tự đổi đúng giờ theo đồng hồ của máy; số liệu theo lượt quét Sổ gần nhất | Văn bản mới về app sớm hơn |
| Báo cáo sáng lưu theo ngày | Hẹn 12 lần từ 0h13 đến 5h43, lần nào GitHub chạy trước thì lập luôn; nếu cả đêm bị bỏ qua thì lập bù trong ngày | Lập trong khoảng 5h20–6h |
| **Email báo cáo sáng** | Chưa gửi được | Gửi khoảng **6h sáng**, mỗi ngày một thư (Phần A) |
| Lấy văn bản đến về app | Vài lần/ngày, giờ không cố định | **30 phút/lần**, 6h–23h (Phần B) |
| Tin tức, lịch họp | Vài lần/ngày | 2 giờ/lần (Phần B) |
| Nút **Lấy ngay**, **Viết bản tin mới**, **Lập lại** | Phải sang GitHub bấm Run workflow | Bấm ngay trong app (Phần B) |

## Phần A. Dán Apps Script mới (khoảng 5 phút, bắt buộc)
Làm bằng tài khoản Google là chủ Sheet "Bản tin nhanh".
1. Mở Sheet → **Tiện ích mở rộng → Apps Script**. Xóa hết mã cũ, dán toàn bộ tệp `cong-cu/apps-script-dong-bo.gs` → 💾 **Lưu**.
2. Thanh trên: chọn hàm **thuGuiEmail** → **▶ Chạy** → *Xem xét quyền* → chọn tài khoản → *Nâng cao* → *Đi tới …* → **Cho phép**. Đúng: hộp thư có thư "[Văn phòng] Thư thử".
3. **Triển khai → Quản lý các bản triển khai → ✎ → Phiên bản: Phiên bản mới → Triển khai** (địa chỉ giữ nguyên).
4. Thử gửi báo cáo ngay: GitHub kho `bao-cao` → **Actions → Báo cáo sáng → Run workflow** → tích **Gửi email báo cáo ngay bây giờ** → **Run workflow**. Khoảng 1 phút sau hộp thư có báo cáo kèm tệp Word.

- Thư gửi tới **chủ Sheet**. Muốn gửi thêm lãnh đạo: Apps Script → ⚙ **Cài đặt dự án → Thuộc tính tập lệnh → Thêm**: tên `EMAIL_BAO_CAO_SANG`, giá trị là các email cách nhau dấu phẩy (ghi cả email của mình). Ghi `khong` để tắt.
- GitHub chạy trễ sau 6h thì thư gửi ngay khi có báo cáo (đến 11h); làm thêm Phần B để luôn đúng giờ.
- Bước này cũng bật việc chép dữ liệu lên Google Drive cho **bản nội bộ**.

## Phần B. Đồng hồ hẹn giờ và nút chạy ngay trong app (khoảng 5 phút, nên làm)
1. GitHub → ảnh đại diện → **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**:
   - *Token name*: `dong-ho-bao-cao`; *Expiration*: dài nhất cho phép (ghi lịch nhắc gia hạn);
   - *Resource owner*: `tpbacninh-baocao`; *Repository access*: **Only select repositories** → `bao-cao`;
   - *Repository permissions*: **Actions → Read and write**. Không chọn quyền nào khác → **Generate token** → sao chép mã.
2. Apps Script → ⚙ **Cài đặt dự án → Thuộc tính tập lệnh → Thêm**: tên `GH_TOKEN`, giá trị dán mã vừa tạo → **Lưu**.
3. Chọn hàm **caiHenGio** → **▶ Chạy** (chỉ một lần). Đúng: nhật ký ghi "Đã bật đồng hồ hẹn giờ…", GitHub → Actions có lượt "Lấy văn bản đến" mới.
4. Mở app, trang Văn bản đến, đăng nhập quản trị → bấm **⚙ Lấy ngay (quản trị)**: đúng là hiện "Đã ra lệnh…", không mở sang GitHub.

> Mã này chỉ bấm chạy, dừng được tác vụ của kho `bao-cao`; không đọc được số liệu, không sửa được mã nguồn. Chỉ dán vào Thuộc tính tập lệnh, không gửi qua Zalo, email, không ghi vào kho.
> Tắt đồng hồ: Apps Script → ⏰ **Trình kích hoạt** → xóa dòng `nhipHenGio`.

## Khi có lỗi
| Thấy | Cách xử lý |
|---|---|
| Actions → Báo cáo sáng ghi "Apps Script trên Sheet là bản cũ" | Làm lại Phần A, nhớ bước 3 |
| Bấm Lấy ngay báo "Chưa bật nút chạy ngay" | Chưa có `GH_TOKEN`, hoặc chưa làm Phần A |
| Báo "Mã GitHub sai hoặc đã hết hạn" | Tạo mã mới, dán đè vào `GH_TOKEN` |
| Bản tin sáng ghi chữ đỏ "đã hơn … giờ, có thể chưa mới" | Tác vụ quét văn bản đến của Sổ theo dõi chưa chạy, hoặc chưa lấy về app |
