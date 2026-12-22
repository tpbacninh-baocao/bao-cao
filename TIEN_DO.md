# TIẾN ĐỘ – App Báo cáo điều hành

> Kho công khai: chỉ ghi chức năng và quyết định. **Không ghi số liệu thật.**

## 1. Chức năng đã có
- **Trang chủ:** nền sáng, 6 nhiệm vụ trên vòng tròn, mỗi nhiệm vụ một màu, số chạy khi mở, ô hiện dần; chỉ số chính, nút chuyển phần nhanh ▦, thanh Tab. Trang chủ của đơn vị cùng kiểu: giữa là thứ hạng chung, quanh là từng nhiệm vụ (thứ hạng + tỷ lệ chính), chạm để xem chi tiết.
- **Cổng mật khẩu** khi mở qua web; mật khẩu xem khóa số liệu; mật khẩu quản trị cho Nhập, Cài đặt, Xuất.
- **Phần 1. Thu NSNN:** A. theo khoản thu, đơn vị (có Hải quan); B. dự toán 99 xã, phường: bản đồ, tìm xã, top 10, lọc theo Thuế cơ sở, mẫu biểu nhập, **màn hình điều hành toàn màn hình**.
- **Phần 2.** Chiến dịch làm sạch MST 03, 06.
- **Phần 3.** Sự hài lòng NNT: A. tiến độ cỡ mẫu (Mẫu 01); B. theo dõi điều hành (Mẫu 02–05).
- **Phần 4.** Kiểm tra tại trụ sở NNT, có tỷ lệ hoàn thành kế hoạch phê duyệt.
- **Phần 5.** Kiểm tra tại trụ sở CQT.
- **Phần 6.** Công tác nợ, đánh giá theo mục tiêu Cục Thuế (8%, 5%).
- **Phần 7.** Tổng hợp đơn vị: sơ đồ bộ máy, chi tiết đơn vị, nhiệm vụ từ văn bản đến, lịch tuần.
- **Thanh Tab:** 10 tab một hàng (7 Tổng hợp đơn vị, 8 Văn bản đến, 9 Truyền thông), không đủ chỗ tự dùng tên ngắn.
- **Lịch họp:** soạn nhanh Thông báo / Giấy mời (Word, NĐ 30/2020, chèn chữ ký khi đăng nhập quản trị); nút 🗓 ở Trang chủ và thanh trên (chấm đỏ = cuộc họp mới, nhấp nháy khi còn ≤ 2 giờ); gộp họp từ văn bản đến + trang LichHop; phân công lãnh đạo dự (Trưởng, Phó Trưởng trang LĐ), đơn vị chủ trì chuẩn bị, phối hợp, chỉ đạo nhanh; ảnh thông báo gửi Zalo/mail; .ics.
- **Phần 9. Thông tin truyền thông:** tin từ Sheet "Bản tin nhanh" (tác vụ `lay-tin-tuc.yml` 2 giờ/lần, đã khóa); điểm tin, thống kê, lọc; đánh giá của tác vụ AI (trang DanhGia) hoặc phân loại sơ bộ theo từ khóa; nút Chỉ đạo → trang Chidao; ảnh Phiếu chỉ đạo, ảnh Điểm tin.
- **Mật khẩu đơn vị** (21 phòng, Thuế cơ sở): mỗi đơn vị chỉ thấy kết quả, thứ hạng của mình, văn bản chủ trì/phối hợp, lịch họp, chỉ đạo liên quan, bản tin (không chỉ đạo). **Nhật ký đăng nhập, sử dụng** (⬇ Xuất → 📜).
- **Đồng bộ Google Sheet** qua Apps Script (`cong-cu/apps-script-dong-bo.gs`): ghi LichHop, Chidao; chưa cài thì lưu trên máy. Phần 7 hiện chỉ đạo, cuộc họp giao đơn vị.
- **Văn bản đến:** thẻ số bấm để lọc, Danh sách, ☀ Báo cáo sáng (tự lập 6h hằng ngày), Điều hành nhanh, Tổng hợp (theo nơi phát hành, kỳ; sơ đồ, lộ trình; bản tin AI), Báo cáo nhanh, Hôm nay cần làm, Lịch họp (có tệp .ics), Lịch hạn, Ma trận ưu tiên, Theo đơn vị, Thống kê; tự kiểm tra 2 phút/lần, báo văn bản mới.
- Chung: xuất Ảnh, PDF, Excel, bản chia sẻ, sao lưu; thu gọn nội dung dài; giao diện điện thoại; đọc số liệu trực tuyến từ Google Drive.

## 2. Nhật ký
- 21/11/2026: **Chuyển mã nguồn về kho này** làm nguồn gốc duy nhất cho mọi máy. Thêm `dong_goi.py`, tác vụ tự đóng gói `dong-goi.yml`, `CLAUDE.md`, `TIEN_DO.md`, `.nojekyll`. Từ nay không tải `index.html`, `van-ban-den.html` lên bằng tay.

- 21/11/2026: Sửa thanh Tab; thêm Lịch họp (phân công, chỉ đạo, ảnh chia sẻ), Phần 9 Thông tin truyền thông, đồng bộ Google Sheet, tác vụ Lấy tin tức, hướng dẫn `HUONG_DAN_DONG_BO_SHEET.md`, `tac-vu/danh-gia-tin-tuc.md`. Tên cơ quan giữ "Thuế thành phố Bắc Ninh" (người dùng chốt lại 21/11/2026); danh sách lãnh đạo phó lấy chức vụ "Phó Trưởng…" ở trang LĐ.

- 21/11/2026: Chế độ đơn vị: ẩn thông tin quản trị (tự kiểm tra, Lấy ngay, hướng dẫn cài đặt); thêm Trung tâm điều hành thu NSNN cho Thuế cơ sở (xã, phường phụ trách) và Phòng CNTK, NVDTPC (toàn bộ); trang chủ đơn vị thiết kế lại (màu theo nhiệm vụ, chữ, số lớn).
- 21/11/2026: Thêm mật khẩu riêng cho 21 đơn vị (khoa_don_vi.json, thư mục don-vi/, Ket_qua_don_vi.json trên Drive), nhật ký đăng nhập; hướng dẫn `HUONG_DAN_MAT_KHAU_DON_VI.md`.

- 21/11/2026: Trang chủ chuyển sang nền sáng, màu riêng từng nhiệm vụ (lãnh đạo và đơn vị); trang chủ đơn vị làm lại theo kiểu vòng chức năng, chỉ hiện thứ hạng và tỷ lệ chính; hiệu ứng dùng được trên iPhone, Android (có tiền tố -webkit-, không dùng tính năng mới).
- 21/11/2026: Ước tính token khi app tự chạy (1 lần đo mỗi tác vụ): đánh giá tin (3 lần/ngày) ≈ 1,6 triệu token/lần; quét văn bản đến (4 lần/ngày) ≈ 2,5 triệu token/lần; tổng ≈ 14–15 triệu token/ngày, phần lớn là đọc lại ngữ cảnh đã lưu (giá rẻ). Các tác vụ GitHub (lấy tin, lấy văn bản, đóng gói) và app trên trình duyệt không tốn token.
- 21/11/2026: Giảm chi phí tác vụ AI: đánh giá tin chuyển sang Sonnet, 2 lần/ngày (7:42, 14:42), tối đa 40 tin/lần, thêm yêu cầu tự kiểm tra số hiệu, ngày, con số; quét văn bản đến (Sonnet) bỏ lần 23:40, còn 9:40, 12:40, 16:40. Ước tính còn ≈ 10–11 triệu token/ngày (≈ 5 USD theo giá công khai, trước ≈ 9 USD). Lịch dự phòng của "Lấy văn bản đến" đổi theo giờ quét mới.
- 21/11/2026: Làm rõ: app chỉ chép kết quả quét văn bản đến của kho `theo-doi-van-ban` (tác vụ GitHub, không AI, không tốn token); không quét lại Drive. Việc quét chỉ có 1 nơi là tác vụ "Quét văn bản đến".
- 21/11/2026: Soạn lời dặn mới cho tác vụ "Viết bài báo về thuế" (ngoài app): lấy chủ đề từ trang DanhGia thay vì đọc lại từng bài. Tác vụ chạy trên máy tính của người dùng nên người dùng phải tự dán lời dặn trên máy đó.
- 22/11/2026: Sửa tên đơn vị bị co "…" ở Phần 7 (do trùng tên kiểu thứ hạng của trang chủ đơn vị): tên đơn vị xuống dòng, điện thoại dọc đưa thứ hạng lên dòng trên; rà soát toàn app ở 3 khổ (máy tính, điện thoại ngang, dọc): Lịch họp, Văn bản đến (Điều hành nhanh, thanh theo đơn vị) không còn cắt tên; biểu đồ hiện đủ tên đơn vị.
- 26/11/2026: (1) Trang Văn bản đến: khung chi tiết luôn vừa màn hình điện thoại (link, tên tệp dài tự xuống dòng). (2) Nhập số liệu, Xuất báo cáo, Cài đặt chỉ hiện khi đăng nhập quản trị (ℹ → 🔐 Đăng nhập quản trị, hoặc chạm logo 5 lần); lãnh đạo, đơn vị không thấy. (3) Lịch họp: soạn nhanh Thông báo / Giấy mời ra file Word đúng thể thức NĐ 30/2020, chia sẻ trên điện thoại; chèn chữ ký người ký (file chu_ky.mahoa.json khóa bằng mật khẩu quản trị). Hướng dẫn `huong-dan/HUONG_DAN_SOAN_THONG_BAO.md`.
- 27/11/2026: Sửa lỗi điện thoại tự thu nhỏ trang Văn bản đến (chi tiết văn bản nằm lệch bên phải): nhãn đơn vị, lĩnh vực, trạng thái dài nay tự xuống dòng, trang không còn rộng hơn màn hình; chi tiết văn bản mở toàn màn hình. Áp dụng tương tự cho nhãn ở trang chính.
- 12/12/2026: Văn bản đến: bỏ trạng thái "quá hạn" (xác nhận hoàn thành làm tay trên Sổ theo dõi, hay sót): văn bản đã qua hạn ghi "Hết hạn" màu xám, không đưa vào việc phải làm, không đếm, không cảnh báo; thẻ "Quá hạn" đổi thành "Còn hạn phải làm". Văn bản đến bỏ khỏi xếp hạng đơn vị (Phần 7). Báo cáo nhanh thêm mẫu "Danh sách nhiệm vụ có hạn theo đơn vị chủ trì" (gộp hoặc mỗi đơn vị một trang; in, Word, Excel). Phát hiện ở kho theo-doi-van-ban: một lệnh sửa cũ ghi đè lệnh "Hoàn thành" mới hơn của 1378/TCCB-VBNB (lỗi trước bản sửa 05/12), cần sửa ở kho đó.
- 12/12/2026: Thẻ "Khẩn / Hỏa tốc" chỉ đếm văn bản khẩn, hỏa tốc CÒN HẠN phải thực hiện (bỏ văn bản đã qua hạn, chỉ để biết, không có hạn); áp dụng cả lọc, ma trận ưu tiên, nhận định. Người dùng đã duyệt phương án "Tổng hợp văn bản theo nơi phát hành, theo kỳ".
- 12/12/2026: Trang Văn bản đến thêm tab **📚 Tổng hợp**: chọn kỳ (hôm nay, tuần, tháng, quý, năm, tùy chọn), lọc nơi phát hành (Trung ương, Cục Thuế, Thuế tỉnh, UBND tỉnh, UBND thành phố, Sở Tài chính, Sở ngành khác, Kho bạc, Cơ quan khác), lĩnh vực, đơn vị, loại; 5 cách xem: Bản tin chỉ đạo (tóm tắt đã quét, không tốn phí, văn bản chỉ để biết gom cuối), Sơ đồ luồng (nơi phát hành → lĩnh vực → đơn vị, bấm để lọc), Lộ trình thời gian (thanh từ ngày nhận đến hạn theo đơn vị, có lịch họp), Đơn vị phải làm gì, Bản tin AI. Kết xuất In/PDF, Word, Excel, sao chép, in mỗi đơn vị một trang.
- 12/12/2026: **Bản tin AI giao ban** (quản trị bấm khi cần): tác vụ `viet-ban-tin-ai.yml` + `cong-cu/viet-ban-tin-ai.mjs` đọc văn bản đến của kỳ (tuần này/trước, tháng này/trước) và nhiệm vụ còn hạn 30 ngày tới, gọi AI viết theo bố cục I–V, khóa thành `ban-tin-ai.mahoa.json` (giữ 10 bản). Ngoại lệ gọi dịch vụ ngoài đã ghi trong CLAUDE.md. Hướng dẫn `huong-dan/HUONG_DAN_BAN_TIN_AI.md`.
- 12/12/2026: Rà soát khóa API: app chỉ dùng khóa Google Cloud để đọc Google Drive (nhập trong ⚙, không nằm trong kho); không có khóa Gemini/AI nào khác; kho theo-doi-van-ban không dùng khóa AI (quét bằng tác vụ Claude theo gói). Bản tin AI thêm lựa chọn **Google Gemini** (khóa Google AI Studio, ưu tiên khi có secret `GEMINI_API_KEY`) vì tài khoản Anthropic chưa nạp tiền.
- 12/12/2026: **Rà soát bảo mật** toàn bộ (lịch sử kho mọi nhánh, tệp công khai, cách khóa, Apps Script, tác vụ GitHub, thử chèn mã độc vào dữ liệu): lịch sử sạch, dữ liệu đều đã khóa. Đã sửa: lọc link chỉ nhận http(s); mặc định không nhớ mật khẩu trên máy; cảnh báo khi đặt mật khẩu xem/quản trị yếu (< 12 ký tự, thiếu loại ký tự); bỏ số lượng văn bản, tin khỏi nhật ký tác vụ công khai; trang chính chặn máy tìm kiếm. Báo cáo chi tiết gửi riêng cho người dùng (không đưa lên kho).
- 12/12/2026: Kiểm tra thư mục Drive số liệu: chỉ có file số liệu và file kết quả đơn vị, cả hai đã khóa; Excel gốc không nằm trong thư mục chia sẻ. App tìm thư mục theo mã (không theo đường dẫn) nên đổi tên, di chuyển thư mục vẫn chạy; đổi chia sẻ sang "Hạn chế" thì app không đọc được. Sheet "Bản tin nhanh" phải để "ai có link" vì tác vụ lấy tin đọc không đăng nhập (đề xuất chuyển sang đọc qua Apps Script, chờ người dùng quyết).
- 13/12/2026: **Báo cáo sáng 6h:** tác vụ `bao-cao-sang.yml` (5:40 giờ VN, GitHub có thể trễ vài phút) lấy văn bản đến, lập "Báo cáo nhanh công việc trong ngày" vai lãnh đạo (`VBDC.baoCaoSang`, `cong-cu/bao-cao-sang.mjs`), khóa thành `bao-cao-sang.mahoa.json` (giữ 30 ngày). Trang Văn bản đến thêm thẻ ☀ Báo cáo sáng (chọn ngày, tính lại theo số liệu mới nhất, In/Word/Sao chép); ẩn với mật khẩu đơn vị. Văn bản "Chưa xác định – cần thư ký phân" tính là chưa phân. Bản thử ngày 14/12 đã gửi riêng người dùng (không đưa lên kho). **Gửi email 6h:** tác vụ hẹn giờ của Claude (5:50 giờ VN, mỗi ngày) lấy văn bản đến, chạy `cong-cu/bao-cao-sang-tep.mjs` ra thư mục tạm ngoài kho và gửi thư Gmail (thân thư + tệp Word) vào email người dùng đã chọn; không lưu gì vào kho. Sửa: đơn vị ghi "Phòng Kiểm tra (chưa xác định số)" không bị tính là chưa phân.
- 22/12/2026: **Sửa văn bản đến chậm cập nhật:** kho theo dõi văn bản không tự gọi tác vụ "Lấy văn bản đến" như ghi chú cũ, còn lịch 3 lần/ngày của GitHub chạy trễ nhiều giờ (có ngày không chạy đến chiều). Đổi `lay-van-ban-den.yml` sang kiểm tra 20 phút/lần từ 6h đến 23h giờ Việt Nam; sổ không đổi thì không ghi gì.

## 3. Việc còn lại (người dùng làm trên GitHub)
- [ ] Tải ảnh chữ ký người ký trong ⚙ (đăng nhập quản trị) → tạo `chu_ky.mahoa.json` → tải lên kho (xem `huong-dan/HUONG_DAN_SOAN_THONG_BAO.md`).
- [ ] Làm theo `huong-dan/HUONG_DAN_MAT_KHAU_DON_VI.md`: dán Apps Script mới + `MA_NHAT_KY`; tạo mã gốc, mật khẩu đơn vị; secret `MA_GOC_DON_VI`; tải `khoa_don_vi.json`, `cau_hinh.json`; xuất kết quả đơn vị lên Drive.
- [ ] Làm theo `huong-dan/HUONG_DAN_DONG_BO_SHEET.md`: secret `SHEET_TIN_TUC_ID`; cài Apps Script, đặt `MA_BI_MAT`; nhập vào ⚙ Cài đặt, tạo lại `cau_hinh.json`.
- [x] 21/11/2026: đã nối Google Sheets (Composio), tạo trang **DanhGia**, tạo tác vụ đã lên lịch riêng **“Đánh giá tin thuế (Phần 9 – Thông tin truyền thông)”** chạy 7h42, 12h42, 16h42.
- [ ] **Dán lại `cong-cu/apps-script-dong-bo.gs` vào Apps Script, triển khai Phiên bản mới** (bản sửa 21/11/2026: cột có danh sách thả xuống như Lãnh đạo chủ trì, Phòng chủ trì tự chọn mục khớp, bản đầy đủ ghi cột “Lãnh đạo dự (app)”, “Đơn vị chuẩn bị (app)”).
- [x] 21/11/2026: đã gắn connector Composio cho tác vụ “Đánh giá tin thuế”; chạy thử ghi được 30 đánh giá vào trang DanhGia.
- [ ] Đóng yêu cầu gộp số 1 (nhánh `claude/cool-pasteur-yjowui`), **không Merge**: bản cũ.
- [ ] Bước 7 trong `huong-dan/HUONG_DAN_TRUC_TUYEN.md`: để Sổ theo dõi báo sang ngay khi có văn bản mới.
- [ ] Tạo khóa Google AI Studio và secret `GEMINI_API_KEY` (hoặc `ANTHROPIC_API_KEY`) theo `huong-dan/HUONG_DAN_BAN_TIN_AI.md` để dùng Bản tin AI.
- [ ] Sửa 1378/TCCB-VBNB trên Sổ theo dõi (chọn lại Hoàn thành) hoặc để Claude sửa ở kho theo-doi-van-ban.
- [ ] Bảo mật: bật 2FA tài khoản GitHub; mật khẩu xem, quản trị ≥ 12 ký tự mạnh; thư mục Drive chỉ chứa file đã khóa, giới hạn khóa API; `VANBAN_TOKEN` chỉ đọc; xóa nhánh cũ `claude/cool-pasteur-yjowui`.
- [ ] Ghi lịch gia hạn mã `VANBAN_TOKEN`. Đổi mật khẩu xem thì đổi cả secret `MAT_KHAU_XEM`.

## 4. Cần xác nhận
- Hướng dẫn sử dụng chưa mô tả đủ cổng mật khẩu, Phần 7, Điều hành nhanh, Báo cáo nhanh.
- Khuôn dạng một số trường văn bản đến (trạng thái, lĩnh vực, giờ họp) suy ra từ trang cũ; đối chiếu khi gặp hiển thị sai.
