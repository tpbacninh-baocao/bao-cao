# Hướng dẫn đổi mật khẩu theo chuẩn mới

Áp dụng khi: đổi lần đầu sang chuẩn mới (Quy chế ATTT 1225/QĐ-CT), đổi định kỳ, hoặc nghi lộ mật khẩu.

**Quy tắc:** ít nhất 14 ký tự, đủ chữ hoa, chữ thường, số, ký hiệu đặc biệt; không chứa tên tài khoản. Mật khẩu xem, đơn vị đổi **6 tháng/lần**; mật khẩu quản trị đổi **2 tháng/lần**. App tự nhắc khi đến hạn.

**Trước khi làm**
- Làm **ngoài giờ hành chính**, liền một mạch khoảng 30 phút, trên **máy quản trị**. Trong lúc làm, có vài phút app chưa hiện đủ số liệu.
- Mật khẩu cũ vẫn dùng được cho đến khi `cau_hinh.json` mới lên GitHub (Bước 3).
- Ghi mật khẩu cũ và mới ra giấy, cất nơi an toàn. **Không** để trình duyệt lưu mật khẩu, không gửi qua nhóm chung.

## Bước 1. Sao lưu
1. Mở app → đăng nhập quản trị → **⬇ Xuất → 💾 Sao lưu dữ liệu**. Cất tệp ở nơi an toàn.
2. ⛔ **Không tải tệp sao lưu (`Sao_luu_…`) lên GitHub.** Tệp này chưa khóa, mà kho GitHub thì ai cũng xem được. Lên GitHub chỉ có các tệp ở Bước 2.

## Bước 2. Đặt mật khẩu mới, tạo tệp
1. **⚙ Cài đặt** → mục **Bảo mật** → bấm **🎲 Tạo mật khẩu xem mới** và **🎲 Tạo mật khẩu quản trị mới** (hoặc tự gõ). **Ghi lại cả hai.**
2. Bấm **💾 Lưu mật khẩu cho máy này**. Khung phía trên hiện ❌ “CHƯA có hiệu lực”: đúng, vì tệp chưa lên GitHub.
3. Mục **👥 Mật khẩu đơn vị** → **🔁 Tạo lại tất cả theo chuẩn mới** → **💾 Lưu trên máy này** → **🖨 In phiếu giao mật khẩu**. **Không** bấm *Tạo mã gốc*.
4. Tạo các tệp (tải về máy):
   - **📄 Tạo file khoa_don_vi.json** (mật khẩu đơn vị);
   - **📄 Tạo file cau_hinh.json** (mật khẩu xem và quản trị);
   - **📄 Tạo file chu_ky.mahoa.json**: chỉ khi đang dùng chữ ký; hỏi thì nhập mật khẩu quản trị **mới**.

## Bước 3. Đưa lên GitHub
1. Kho `bao-cao` → **Settings → Secrets and variables → Actions**:
   - **New repository secret**: tên `MAT_KHAU_XEM_CU`, giá trị là mật khẩu xem **cũ** → **Add secret**;
   - `MAT_KHAU_XEM` → ✏ → dán mật khẩu xem **mới** → **Update secret**.
2. Trong app, khung Bảo mật → **⬆ Mở trang tải tệp lên GitHub** → kéo thả các tệp vừa tạo → kéo xuống cuối trang → bấm nút xanh **Commit changes**.
   - **Không bấm Commit changes thì tệp chưa được lưu**, app vẫn dùng mật khẩu cũ.
   - Tên tệp phải đúng `cau_hinh.json`, `khoa_don_vi.json`. Máy tải về thành `cau_hinh (1).json` thì đổi tên lại trước.
3. Đợi 1–2 phút → trong app bấm **🔎 Kiểm tra lại**. Cả 3 dòng ✅ là mật khẩu mới đã có hiệu lực.
4. Tác vụ **Đổi mật khẩu xem** tự chạy (tab **Actions**). Dấu ✔ xanh là xong. Báo đỏ thì bấm vào xem dòng lỗi, sửa rồi **Run workflow**; tác vụ không làm hỏng tệp nào.

## Bước 4. Xuất lại số liệu
1. **⬇ Xuất → ☁ Xuất file cho Google Drive** → chép đè lên thư mục Drive. App chỉ cho xuất khi mật khẩu mới đã có hiệu lực ở Bước 3.

## Bước 5. Kiểm tra, phát mật khẩu
1. Đóng hết cửa sổ ẩn danh, mở cửa sổ ẩn danh mới: mật khẩu cũ báo sai; mật khẩu mới vào được, đủ số liệu, văn bản đến, bản tin; mật khẩu quản trị mới mở được ⚙.
2. Thử mật khẩu của một đơn vị.
3. Phát mật khẩu xem mới cho lãnh đạo; phiếu cho 21 đơn vị (đưa trực tiếp hoặc phong bì).
4. GitHub → **Settings → Secrets…** → xóa `MAT_KHAU_XEM_CU`.

## Hỏi nhanh
- **Mở app, nhập đúng mật khẩu rồi mà còn hỏi thêm mật khẩu?** Tệp trên Drive và trang web đang khóa bằng 2 mật khẩu khác nhau, tức là đổi chưa xong. Làm nốt Bước 3, Bước 4.
- **Máy hỏi mật khẩu cũ sau khi đổi?** Máy đó còn số liệu khóa bằng mật khẩu cũ. Nhập mật khẩu xem cũ hoặc mật khẩu quản trị một lần. Không nhớ thì bấm *Bỏ qua lần này*, không mất gì, lần sau hỏi lại.
- **Quên hết mật khẩu?** Số liệu lưu trên máy không mở lại được. Đặt mật khẩu mới rồi khôi phục từ tệp sao lưu (Bước 1).
- **Nhập sai 5 lần?** App tạm khóa 5 phút, hết giờ tự mở.
- **Để yên 10 phút?** App tự khóa, nhập lại mật khẩu là dùng tiếp, việc đang làm dở còn nguyên. Màn hình điều hành 99 xã đang trình chiếu thì không tự khóa.
- **Chỉ đổi mật khẩu quản trị (2 tháng/lần)?** Làm Bước 1; đặt mật khẩu quản trị mới, lưu; tạo và tải lên `cau_hinh.json` (và `chu_ky.mahoa.json` nếu dùng chữ ký). Bỏ qua các việc khác.
