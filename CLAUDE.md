# CLAUDE.md – App Báo cáo điều hành, Thuế thành phố Bắc Ninh

Đọc hết tệp này và `TIEN_DO.md` trước khi làm bất cứ việc gì.

## Người dùng
- Cán bộ Văn phòng, **không biết lập trình**. Luôn trả lời bằng **tiếng Việt**, câu ngắn, tránh thuật ngữ.
- Tự chạy lệnh, tự kiểm thử, tự sửa lỗi. Chỉ hỏi khi cần quyết định nghiệp vụ hoặc cần họ bấm thử; khi hỏi, nêu phương án khuyến nghị.
- Kết thúc mỗi lượt: (1) tóm tắt đã làm; (2) các bước bấm để kiểm tra, thấy gì là đúng; (3) cập nhật `TIEN_DO.md`.

## Kho này là NGUỒN GỐC DUY NHẤT của app
- Dùng được từ mọi máy. Mọi thay đổi phải **lên nhánh `main`** mới tính là xong.
- Người dùng đã chọn (21/11/2026): **commit và push thẳng lên `main`**, không để việc nằm trên nhánh `claude/...`. Nếu môi trường không cho đẩy lên `main`, báo rõ và hướng dẫn gộp ngay.
- Trước khi sửa: lấy bản mới nhất của `main`. Kho có tác vụ tự ghi `van-ban-den.mahoa.json` nên trước khi push phải `git pull --rebase`.

## Cấu trúc
```
nguon/dieu_hanh.src.html    mã nguồn app (SỬA Ở ĐÂY)
nguon/van-ban-den.html      mã nguồn trang Văn bản đến (SỬA Ở ĐÂY)
nguon/van_ban_den_chung.js  thư viện dùng chung của 2 trang (ô /*@@VBDC@@*/)
nguon/thu_ky.js             phần 10 – Phòng Thư ký (ô /*@@THUKY@@*/ trong dieu_hanh.src.html)
nguon/phong_thu_ky*.webp, .json   ảnh mô hình 3D phòng Thư ký + tọa độ chỗ ngồi, 2 màn hình (dựng bằng cong-cu/ve-phong-thu-ky.py; dong_goi.py nhúng vào app, ô <!--@@ANHTK@@-->, "@@PHONGTK@@")
nguon/ban_do_99_xa.json     bản đồ 99 xã, phường (tinhthanhpho.com, CC BY 4.0)
dong_goi.py                 đóng gói ra index.html, van-ban-den.html
thu-vien/                   danh sách thư viện (package.json, package-lock.json)
huong-dan/                  hướng dẫn sử dụng, cài đặt; huong-dan/tac-vu/ là tệp tác vụ mẫu
.github/workflows/          dong-goi.yml (tự đóng gói), doi-mat-khau.yml (khóa lại dữ liệu khi đổi mật khẩu xem), lay-van-ban-den.yml (lấy văn bản đến), lay-tin-tuc.yml (bản tin), viet-ban-tin-ai.yml (bản tin AI), bao-cao-sang.yml (báo cáo sáng, hẹn nhiều lần 0h13–5h43)
cong-cu/                    loc-van-ban-den.mjs (bỏ văn bản mật, che tên doanh nghiệp – chạy đầu tiên), ma-hoa-van-ban-den.mjs, bao-cao-sang.mjs + gui-bao-cao-sang.mjs (lập, khóa; chuyển Apps Script gửi email 6h), khoa-lai.mjs (đổi mật khẩu xem), tu-giao-van-phong.mjs (tự giao việc Văn phòng + email, chạy trong lay-van-ban-den.yml), lay-tin-tuc.mjs (đọc Sheet, khóa), apps-script-dong-bo.gs (dán vào Apps Script của Sheet),
                            don-vi.mjs (danh sách, khóa đơn vị – đọc chính nguon/van_ban_den_chung.js), goi-van-ban-don-vi.mjs
index.html, van-ban-den.html   KẾT QUẢ ĐÓNG GÓI – không sửa tay
cau_hinh.json, van-ban-den.mahoa.json, tin-tuc.mahoa.json, khoa_don_vi.json, don-vi/, chu_ky.mahoa.json, ban-tin-ai.mahoa.json, bao-cao-sang.mahoa.json   tệp đã khóa – không sửa, không xóa (chu_ky.mahoa.json: chữ ký người ký, khóa bằng mật khẩu quản trị)
```
- Đóng gói để thử: `cd thu-vien && npm ci --ignore-scripts && cd .. && python dong_goi.py`.
- Trên GitHub, `dong-goi.yml` tự đóng gói khi `nguon/`, `dong_goi.py` hoặc thư viện đổi.

## Bảo mật (bắt buộc) – KHO NÀY CÔNG KHAI
- **Không đưa vào kho:** số liệu thật (kể cả số tổng hợp dùng khi thử), mã số thuế, tên người nộp thuế, nội dung văn bản đến, mật khẩu, khóa API, link thư mục Drive, email cá nhân. Không ghi các thứ đó vào `TIEN_DO.md`, tin commit.
- Kiểm thử bằng **dữ liệu giả**, để ngoài kho. Biểu mẫu thật người dùng đính kèm chỉ đọc trong thư mục tạm, không commit.
- Số liệu báo cáo nằm trên Google Drive, đã khóa bằng mật khẩu xem (AES-GCM 256, PBKDF2-SHA256 250.000 vòng). Mật khẩu quản trị chỉ lưu dạng băm.
- Không dùng CDN. Không gọi dịch vụ ngoài, trừ Google Drive API đã có. Ngoại lệ đã duyệt (12/12/2026): tác vụ `viet-ban-tin-ai.yml` (chỉ khi quản trị bấm tay; **đã dừng tự viết chiều thứ Sáu** theo yêu cầu người dùng 23/12/2026, chờ phê duyệt dùng AI – không bật lại khi chưa hỏi) gọi API AI Google Gemini (secret `GEMINI_API_KEY`, ưu tiên) hoặc Anthropic (secret `ANTHROPIC_API_KEY`) để viết bản tin giao ban; không gửi văn bản mật; kết quả khóa bằng mật khẩu xem.
- Trang Văn bản đến chỉ mở link Google Drive/Docs.
- **Văn bản đến phải lọc trước khi dùng** (người dùng yêu cầu 23/12/2026): `VBDC.locVanBan` bỏ hẳn văn bản có độ mật, che tên doanh nghiệp, mã số thuế bằng “•••”. Tác vụ chạy `cong-cu/loc-van-ban-den.mjs` ngay sau bước tải `van-ban-den.json`; mọi tác vụ mới dùng tệp này cũng phải chạy bước đó trước. App lọc thêm lần nữa khi mở (`da_loc`). Nhập văn bản bằng cách khác sau này cũng phải qua `locVanBan`.
- **Bản nội bộ đã gỡ bỏ** (23/12/2026, theo Quy chế ATTT 1225/QĐ-CT): không làm lại bản mở bằng tệp đọc qua Drive để đi vòng chỗ mạng chặn.
- **Quy tắc mật khẩu** (`VBDC.kiemMK`): đặt mới ≥ 14 ký tự, đủ hoa, thường, số, ký hiệu, không chứa tên tài khoản; nhắc đổi 6 tháng (xem, đơn vị), 2 tháng (quản trị). Mật khẩu cũ vẫn mở được đến khi người dùng đổi. Không có ô nhớ mật khẩu. Sai 5 lần khóa 5 phút (`VBDC.thuSai`). Không thao tác 10 phút tự khóa (`VBDC.tuKhoa`), trừ màn hình điều hành 99 xã đang trình chiếu.
- **Dữ liệu lưu trên máy luôn khóa** qua `VBDC.kho` (khóa dữ liệu bọc bằng mật khẩu xem, quản trị). Khóa lưu mới có số liệu, mã, tên người phải thêm vào `KHO_DS`; không ghi thẳng `localStorage`.
- Đổi mật khẩu xem (`huong-dan/HUONG_DAN_DOI_MAT_KHAU.md`): mật khẩu ĐANG DÙNG luôn là mật khẩu mở được `cau_hinh.json` trên web. Mỗi tác vụ chạy `cong-cu/khoa-lai.mjs` ở đầu: chọn đúng trong 2 secret `MAT_KHAU_XEM`, `MAT_KHAU_XEM_CU`, khóa lại 4 tệp dữ liệu nếu lệch, đưa vào biến `MK_DUNG`; không khớp thì giữ nguyên, không ghi. Bước mới dùng mật khẩu xem phải lấy `env.MK_DUNG`, không lấy thẳng secret. App đối chiếu với web ở ⚙ Bảo mật (`doiChieuWeb`), chặn xuất Drive khi lệch.
- **Đã đăng nhập bằng mật khẩu mới thì không hỏi, không nhắc mật khẩu cũ** (người dùng yêu cầu 23/12/2026). Nhập sai chỉ báo “Mật khẩu không đúng. Hãy liên hệ quản trị.”, không thêm giải thích. Sau cổng không hỏi mật khẩu xem lần hai: Drive không mở được thì báo “đang chờ quản trị cập nhật”. Kho của máy khóa bằng mật khẩu trước được cất riêng (`catRieng`, đuôi `_cu1…3`), quản trị đăng nhập thì tự gộp (`layLai`) hoặc bấm Mở lại trong ⚙.

## Phân quyền (mật khẩu)
- Mục **🏛 Văn phòng** (trang Văn bản đến) chỉ mở bằng mật khẩu quản trị. Tên cán bộ Văn phòng, bảng phân công, số liệu giao việc **không đưa vào kho**: chỉ ở máy quản trị và Google Sheet (VP_PhanCong, VP_TheoDoi). Mỗi cán bộ có danh sách nhiệm vụ (`nv`); thông báo phân công mới thì lập tệp `van-phong-phan-cong` gửi riêng người dùng nhập, `ghepPC` giữ mã, email, cài đặt cũ.
- Mục **10. Thư ký** chỉ hiện sau khi đăng nhập quản trị (`laThuKy`); mật khẩu xem, đơn vị, bản chia sẻ không thấy; khóa quản trị thì xóa kết quả (`tkyDon`). Chạy theo quy tắc ngay trên máy, **không gọi AI, không gửi gì ra ngoài** (người dùng chưa duyệt dùng AI). Thêm mảng thư ký = 1 dòng trong `TKY_DS`; thêm mục báo cáo đột xuất = 1 dòng trong `TKY_MUC`. Sổ yêu cầu lưu trên máy, đã khóa (`TKY_KEY` trong `KHO_DS`). Tab A là mô hình 3D **nhìn thẳng từ phía trước** (người dùng yêu cầu 25/12/2026: hai màn hình phải thẳng, không nghiêng theo tường; ảnh dựng sẵn, chỗ hai màn hình để trong suốt cho nội dung thật nằm dưới; nhãn không đè lên màn hình; nút thao tác luôn thấy, chữ dài thì cuộn); thêm thư ký thì phải dựng lại ảnh, chưa dựng thì dùng dạng danh sách. **Luồng việc** 4 bước (`TKY_BUOC`), chuyển thư ký, ghi chú: `tkyDoi`, khóa `TKY_LUONG_KEY` (chỉ trên máy quản trị, không ghi Sheet, không thay cho Sổ theo dõi văn bản). **Thư ký riêng** (`rieng`, `tkyRiengNap`) chỉ gom việc của thư ký khác (`R.rieng.gom`), không tạo việc mới để khỏi đếm hai lần; không ghi tên người trong mã. **Báo cáo nhanh** (`TKY_BN`, `tkyMoNhanh`): bấm là tải lại nguồn cần thiết (`TKY_NGUON`) rồi mới lập, luôn ghi “số liệu đến ngày…”, cảnh báo số cũ (`TKY_CU`); PDF lập ngay trên máy (`tkyTaoPDF`). Thêm mảng = 1 dòng trong `TKY_BN`.
- **Mật khẩu xem** = lãnh đạo (toàn bộ). **Mật khẩu đơn vị** (21 đơn vị, `VBDC.DS_DON_VI`) = chỉ dữ liệu đơn vị mình; không chỉ đạo, phân công, nhập, cài đặt. **Mật khẩu quản trị** = nhập, cài đặt, xuất.
- Dữ liệu đơn vị khóa bằng khóa riêng = HMAC-SHA256(mã gốc, "bao-cao-don-vi|<MÃ>"); mã gốc ở secret `MA_GOC_DON_VI`, máy quản trị, `cau_hinh.json` (đã khóa). Không bao giờ đưa số liệu đơn vị khác vào gói của một đơn vị (chỉ giá trị của mình + thứ hạng, số đơn vị).
- Nhật ký đăng nhập, sử dụng: trang NhatKy qua Apps Script (`MA_NHAT_KY` chỉ ghi được nhật ký).

## Luồng dữ liệu
- **Số liệu:** nhập Excel trên app → Xuất file cho Drive (đã khóa) → mọi máy đọc từ Drive, tự kiểm tra 5 phút/lần.
- **Bản tin, lịch họp, chỉ đạo:** Google Sheet "Bản tin nhanh" (Sheet1, DanhGia, LĐ, LichHop, Chidao) → `lay-tin-tuc.yml` đọc qua Apps Script (lệnh `doc_tin`, chỉ 5 trang này; không thêm VP_*, NhatKy), khóa thành `tin-tuc.mahoa.json`. **Sheet để "Hạn chế", không yêu cầu mở link công khai** (`huong-dan/HUONG_DAN_KHOA_SHEET.md`). App ghi phân công, chỉ đạo qua Apps Script (địa chỉ + mã trong `cau_hinh.json` đã khóa). Không đưa mã Sheet, link Sheet vào kho.
- **Giờ chạy:** lịch `schedule` của GitHub trễ 2–5 giờ, bỏ qua phần lớn lượt → KHÔNG hứa giờ dựa vào nó. Giờ đúng do Apps Script (`nhipHenGio`, cần `GH_TOKEN` trong Thuộc tính tập lệnh; email sáng `guiBaoCaoSangDenGio`) – `huong-dan/HUONG_DAN_TU_DONG.md`. Bản tin sáng trên Trang chủ tính ngay trên máy (`VBDC.baoCaoSang`) nên không phụ thuộc lịch.
- **Bản tin theo buổi** (`VBDC.kyBanTin`, `baoCaoSang` với `ky`): sáng = văn bản đến hết hôm trước; 11h30 trưa = thêm văn bản buổi sáng; 16h30 chiều = thêm buổi chiều. Sổ chỉ có ngày đến; giờ lấy ở `ve_luc` do `ma-hoa-van-ban-den.mjs` ghi khi lần đầu thấy văn bản (tách buổi ở 13h).
- **Văn bản đến:** kho riêng tư `theo-doi-van-ban` tạo `xuat/van-ban-den.json` → tác vụ `lay-van-ban-den.yml` lấy về, khóa thành `van-ban-den.mahoa.json` → trang tự kiểm tra 2 phút/lần. **Kho này KHÔNG quét lại văn bản trên Drive và không dùng AI** cho văn bản đến: chỉ chép kết quả đã quét của `theo-doi-van-ban` (không tốn token). Không thêm bước quét, đọc PDF vào kho này.

## Quy tắc nghiệp vụ đã chốt
- Tiền lưu nội bộ theo **triệu đồng**, hiển thị tỷ đồng qua một hàm chung (`tyDong`). Chia cho 0 hiện "–".
- Tỷ lệ của nhóm = tổng tử số ÷ tổng mẫu số, không lấy bình quân tỷ lệ.
- Tiến độ thời gian: Thu NSNN, 99 xã theo ngày; kiểm tra, nợ theo tháng ÷ 12.
- Màu: xanh đậm đạt/vượt; xanh đạt tiến độ; vàng chậm; đỏ chậm quá ngưỡng trong ⚙ (mặc định 10 điểm %).
- Phần 4: tỷ lệ hoàn thành kế hoạch phê duyệt = cột (7) = (6) ÷ (5).
- Phần 6: mục tiêu Cục Thuế (lưu trong ⚙): tổng nợ/tổng thu ≤ 8% (cột 15); nợ thuế, phí/tổng thu ≤ 5% (cột 19).
- 99 xã: "còn phải thu" của một Thuế cơ sở = tổng dự toán – tổng thực hiện (âm thì 0).
- Đơn vị chủ trì của văn bản đến luôn là **dự kiến** cho đến khi thư ký xác nhận trên Sổ theo dõi.
- Mục "Các doanh nghiệp trọng điểm" của biểu thu NSNN có tên doanh nghiệp: **không đọc, không đưa vào app**.

## Cách làm việc
- Giữ nguyên chức năng đã có khi nâng cấp. Mở app qua web có cổng mật khẩu.
- Kiểm tra cả máy tính và khổ điện thoại (375px, xoay ngang): không tràn ngang, không lỗi console.
- Nội dung commit bằng tiếng Việt.
