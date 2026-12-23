# Hướng dẫn đổi mật khẩu theo chuẩn mới

Áp dụng khi: đổi lần đầu sang chuẩn mới (Quy chế ATTT 1225/QĐ-CT), đổi định kỳ, hoặc nghi lộ mật khẩu.

**Quy tắc:** ít nhất 14 ký tự, đủ chữ hoa, chữ thường, số, ký hiệu đặc biệt; không chứa tên tài khoản. Mật khẩu xem, đơn vị đổi **6 tháng/lần**; mật khẩu quản trị đổi **2 tháng/lần**. App tự nhắc khi đến hạn.

**Trước khi làm**
- Làm **ngoài giờ hành chính**, liền một mạch khoảng 30 phút, trên **máy quản trị**. Trong lúc làm, có vài phút app chưa hiện đủ số liệu.
- Mật khẩu cũ vẫn dùng được cho đến khi xong Bước 3.
- Ghi mật khẩu cũ và mới ra giấy, cất nơi an toàn. **Không** để trình duyệt lưu mật khẩu, không gửi qua nhóm chung.

## Bước 1. Sao lưu
1. Mở app → đăng nhập quản trị → **⬇ Xuất** → **Sao lưu**. Giữ tệp này nơi an toàn: tệp chưa khóa, ai có tệp đều đọc được. Xong việc, kiểm tra app chạy tốt thì xóa đi.

## Bước 2. Đặt mật khẩu mới trong app
1. **⚙ Cài đặt** → mục **Bảo mật** → bấm **🎲 Tạo mật khẩu xem mới** và **🎲 Tạo mật khẩu quản trị mới** (hoặc tự gõ). Bấm **👁 Hiện/ẩn mật khẩu**, **ghi lại cả hai**.
2. Bấm **💾 Lưu mật khẩu cho máy này**.
3. Mục **👥 Mật khẩu đơn vị** → **🔁 Tạo lại tất cả theo chuẩn mới** → **💾 Lưu trên máy này** → **🖨 In phiếu giao mật khẩu**. **Không** bấm *Tạo mã gốc*.
4. Tạo 3 tệp (tải về máy):
   - **📄 Tạo file khoa_don_vi.json**;
   - **📄 Tạo file chu_ky.mahoa.json** (chỉ khi đang dùng chữ ký; hỏi mật khẩu thì nhập mật khẩu quản trị **mới**);
   - **📄 Tạo file cau_hinh.json**.

## Bước 3. Đưa lên GitHub
1. Kho `bao-cao` → **Settings → Secrets and variables → Actions → New repository secret**: tên `MAT_KHAU_XEM_CU`, giá trị là mật khẩu xem **cũ** → **Add secret**.
2. Kho → **Add file → Upload files** → kéo thả các tệp vừa tạo → **Commit changes**. Tên tệp phải đúng, không có “(1)”.
3. Quay lại **Settings → Secrets…** → `MAT_KHAU_XEM` → ✏ → dán mật khẩu xem **mới** → **Update secret**.
4. Làm ngay: **Actions → Đổi mật khẩu xem → Run workflow**. Đợi dấu ✔ xanh (khoảng 1 phút).
   - Báo đỏ: bấm vào xem dòng cuối. Thường do chưa tải `cau_hinh.json` mới hoặc dán thừa dấu cách. Sửa rồi chạy lại; tác vụ không làm hỏng tệp nào.

## Bước 4. Xuất lại số liệu
1. Trong app: **⬇ Xuất → ☁ Xuất file cho Google Drive** → chép đè lên thư mục Drive. Tệp cũ vẫn khóa bằng mật khẩu cũ nên bước này bắt buộc.

## Bước 5. Kiểm tra, phát mật khẩu
1. Mở app ở cửa sổ ẩn danh: mật khẩu cũ báo sai; mật khẩu mới vào được, đủ số liệu, văn bản đến, bản tin.
2. Thử mật khẩu của một đơn vị.
3. Phát mật khẩu xem mới cho lãnh đạo; phiếu cho 21 đơn vị (đưa trực tiếp hoặc phong bì).
4. GitHub → **Settings → Secrets…** → xóa `MAT_KHAU_XEM_CU`.

## Hỏi nhanh
- **Máy hỏi mật khẩu cũ sau khi đổi?** Máy đó còn số liệu khóa bằng mật khẩu cũ. Nhập mật khẩu xem cũ hoặc mật khẩu quản trị một lần. Bấm *Hủy* cũng không mất gì, lần sau hỏi lại.
- **Quên hết mật khẩu?** Số liệu lưu trên máy không mở lại được. Đặt mật khẩu mới rồi khôi phục từ tệp sao lưu (Bước 1).
- **Nhập sai 5 lần?** App tạm khóa 5 phút, hết giờ tự mở.
- **Để yên 10 phút?** App tự khóa, nhập lại mật khẩu là dùng tiếp, việc đang làm dở còn nguyên. Màn hình điều hành 99 xã đang trình chiếu thì không tự khóa.
- **Chỉ đổi mật khẩu quản trị (2 tháng/lần)?** Làm Bước 1; đặt mật khẩu quản trị mới, lưu; tạo và tải lên `cau_hinh.json` (và `chu_ky.mahoa.json` nếu dùng chữ ký). Bỏ qua các việc khác.
