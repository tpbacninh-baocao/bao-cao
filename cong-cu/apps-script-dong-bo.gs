/**
 * ĐỒNG BỘ APP BÁO CÁO ĐIỀU HÀNH ↔ GOOGLE SHEET "Bản tin nhanh"
 * App ghi phân công lãnh đạo dự họp (trang LichHop) và chỉ đạo (trang Chidao); đọc lại danh sách lãnh đạo (LĐ),
 * lịch họp, chỉ đạo để mọi máy cùng thấy.
 *
 * CÀI ĐẶT (làm 1 lần, xem huong-dan/HUONG_DAN_DONG_BO_SHEET.md):
 *  1. Mở Sheet "Bản tin nhanh" → Tiện ích mở rộng → Apps Script → xóa mã mẫu, dán toàn bộ tệp này → Lưu.
 *  2. Cài đặt dự án (bánh răng) → Thuộc tính tập lệnh → Thêm: MA_BI_MAT = một chuỗi ngẫu nhiên dài ≥ 20 ký tự.
 *  3. Triển khai → Tùy chọn triển khai mới → Loại: Ứng dụng web → Thực thi với tư cách: Tôi;
 *     Người có quyền truy cập: Bất kỳ ai → Triển khai → cho phép quyền → sao chép URL (kết thúc bằng /exec).
 *  2b. (Mật khẩu đơn vị, nhật ký) Thêm thuộc tính MA_NHAT_KY = chuỗi ngẫu nhiên ≥ 20 ký tự (tạo trong app ⚙ Cài đặt → Mật khẩu đơn vị).
 *      Mã này CHỈ cho phép ghi nhật ký đăng nhập, sử dụng (trang NhatKy) – các đơn vị dùng, không ghi/đọc được gì khác.
 *  4. Trong app: ⚙ Cài đặt → Đồng bộ Google Sheet → dán URL và MA_BI_MAT → Thử kết nối → Tạo file cau_hinh.json.
 * Cột có danh sách thả xuống (VD Lãnh đạo chủ trì, Phòng chủ trì): tự chọn mục khớp; bản đầy đủ ghi ở cột “… (app)”.
 * Mã bí mật chỉ nằm trong cau_hinh.json đã khóa bằng mật khẩu xem – người không có mật khẩu xem không gọi được.
 * Mục 🏛 Văn phòng (trang Văn bản đến, chỉ quản trị): tự tạo trang VP_PhanCong (bảng phân công cán bộ Văn phòng)
 * và VP_TheoDoi (giao việc, tiến độ từng văn bản Văn phòng chủ trì). Cập nhật tệp này: dán lại toàn bộ → Lưu →
 * Triển khai → Quản lý các bản triển khai → ✎ → Phiên bản: Phiên bản mới → Triển khai (giữ nguyên URL).
 * Email giao việc (22/12/2026) dùng MailApp: chọn hàm thuGuiEmail ở thanh trên → ▶ Chạy → Cho phép quyền "Gửi email thay bạn",
 * rồi Triển khai → Quản lý các bản triển khai → ✎ → Phiên bản mới (không làm bước này thì web app vẫn chạy bản cũ).
 * Báo cáo sáng (bản 2026-12-25): GitHub lập báo cáo sau 0h, gửi sang đây; Apps Script giữ lại và gửi email đúng khoảng 6h sáng cho chủ Sheet
 * (đổi người nhận: thuộc tính EMAIL_BAO_CAO_SANG = các email cách nhau dấu phẩy; ghi "khong" để tắt).
 * Đồng hồ hẹn giờ (tùy chọn): thuộc tính GH_TOKEN = mã GitHub chỉ có quyền Actions của kho bao-cao → chạy hàm caiHenGio một lần.
 * Khi đó các tác vụ GitHub chạy đúng giờ và quản trị bấm "Lấy ngay", "Viết bản tin" ngay trong app. Xem HUONG_DAN_TU_DONG.md.
 * Khóa Sheet (bản 2026-12-27): tác vụ "Lấy tin tức" đọc tin, lịch họp, chỉ đạo qua đây (lệnh doc_tin) nên Sheet KHÔNG cần mở
 * "Bất kỳ ai có đường liên kết" nữa. Dán bản này, triển khai phiên bản mới rồi mới chuyển Sheet sang "Hạn chế".
 * Thư gửi từ tài khoản chủ Sheet, chỉ tới email trong bảng phân công; nội dung lấy từ trang VP_TheoDoi.
 */
const TRANG = { LD: 'LĐ', HOP: 'LichHop', CD: 'Chidao', NK: 'NhatKy', VP: 'VP_TheoDoi', VPPC: 'VP_PhanCong' };
const COT_VP = ['Khóa', 'Vai trò Văn phòng', 'Số ký hiệu', 'Ngày nhận', 'Trích yếu', 'Hạn văn bản', 'Lĩnh vực', 'Lãnh đạo phụ trách', 'Cán bộ chủ trì', 'Phối hợp', 'Hạn giao',
  'Trạng thái', 'Tiến độ (%)', 'Kết quả, ghi chú', 'Nhắc gần nhất', 'Email đã gửi', 'Link văn bản', 'Người cập nhật', 'Cập nhật lúc', 'Dữ liệu (app) – không sửa tay'];
const COT_JSON = 'Dữ liệu (app) – không sửa tay';
const PHIEN_BAN = '2026-12-27';   // app so phiên bản này để biết Apps Script đã cập nhật chưa
const COT_NK = ['Thời gian', 'Vai trò', 'Đơn vị', 'Hành động', 'Chi tiết', 'Thiết bị', 'Trình duyệt', 'Phiên'];
const TZ = 'Asia/Ho_Chi_Minh';

function doGet() { return traVe({ ok: false, loi: 'Hãy gọi bằng app Báo cáo điều hành.' }); }

function doPost(e) {
  let yc;
  try { yc = JSON.parse(e.postData.contents); } catch (x) { return traVe({ ok: false, loi: 'Yêu cầu không đúng khuôn dạng.' }); }
  const tt = PropertiesService.getScriptProperties();
  const ma = tt.getProperty('MA_BI_MAT') || '', maNK = tt.getProperty('MA_NHAT_KY') || '';
  if (ma.length < 20) return traVe({ ok: false, loi: 'Apps Script chưa đặt MA_BI_MAT (ít nhất 20 ký tự) trong Thuộc tính tập lệnh.' });
  const laQT = !!yc && yc.ma === ma, laNK = !!yc && maNK.length >= 20 && yc.ma === maNK;
  if (!laQT && !(laNK && yc.loai === 'nhatky')) { Utilities.sleep(800); return traVe({ ok: false, loi: 'Sai mã bí mật đồng bộ.' }); }
  try {
    if (yc.loai === 'nhatky') return traVe(ghiNhatKy(yc.du));
    if (yc.loai === 'doc_nhatky') return traVe(docNhatKy());
    if (yc.loai === 'doc') return traVe(docTatCa());
    if (yc.loai === 'doc_tin') return traVe(docTin(yc.du || {}));
    if (yc.loai === 'doc_vp') return traVe(docVP());
    if (yc.loai === 'chay_tac_vu') return traVe(chayTacVu(yc.du || {}));
    if (yc.loai === 'ds_tep_drive') return traVe(dsTepDrive(yc.du || {}));
    const khoa = LockService.getDocumentLock(); khoa.waitLock(20000);
    try {
      if (yc.loai === 'hop') return traVe(ghiHop(yc.du || {}, yc.nguoi));
      if (yc.loai === 'chidao') return traVe(ghiChiDao(yc.du || {}, yc.nguoi));
      if (yc.loai === 'ghi_vp') return traVe(ghiVP(yc.du, yc.nguoi));
      if (yc.loai === 'ghi_pc_vp') return traVe(ghiPCVP(yc.du || {}, yc.nguoi));
      if (yc.loai === 'gui_mail_vp') return traVe(guiMailVP(yc.du || {}));
      if (yc.loai === 'thu_mail_vp') return traVe(thuMailVP(yc.du || {}));
      if (yc.loai === 'gui_bao_cao_sang') return traVe(nhanBaoCaoSang(yc.du || {}));
      if (yc.loai === 'luu_tep_drive') return traVe(luuTepDrive(yc.du || {}));
    } finally { khoa.releaseLock(); }
    return traVe({ ok: false, loi: 'Không rõ yêu cầu: ' + yc.loai });
  } catch (x) { return traVe({ ok: false, loi: 'Lỗi Apps Script: ' + x.message }); }
}

function traVe(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function trang(ten) { const s = SpreadsheetApp.getActive().getSheetByName(ten); if (!s) throw new Error('Không thấy trang "' + ten + '"'); return s; }
function boDau(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/\s+/g, ' ').trim(); }
/* Giá trị ô → chữ (ngày dd/MM/yyyy, giờ HH:mm) */
function chu(v) {
  if (v instanceof Date) return v.getFullYear() < 1901 ? Utilities.formatDate(v, TZ, 'HH:mm') : Utilities.formatDate(v, TZ, 'dd/MM/yyyy');
  return v == null ? '' : String(v);
}
/* Chống chèn công thức: ô bắt đầu bằng = + - @ thì thêm dấu ' */
function an(v) { let s = String(v == null ? '' : v).slice(0, 3000); if (/^[=+\-@]/.test(s)) s = "'" + s; return s; }
function docTrang(ten) {
  const s = SpreadsheetApp.getActive().getSheetByName(ten); if (!s || s.getLastRow() < 1) return [];
  const v = s.getDataRange().getValues(); const h = v[0].map(chu);
  return v.slice(1).filter(r => r.some(c => c !== '' && c != null)).map(r => { const o = {}; h.forEach((k, j) => { if (k) o[k] = chu(r[j]); }); return o; });
}
function docTatCa() {
  const gioiHan = new Date(); gioiHan.setDate(gioiHan.getDate() - 90);
  const hop = docTrang(TRANG.HOP).filter(o => { const k = Object.keys(o).find(x => boDau(x) === 'ngay hop'); const m = k && String(o[k]).match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/); return !m || new Date(+m[3], +m[2] - 1, +m[1]) >= gioiHan; });
  return { ok: true, lanh_dao: docTrang(TRANG.LD), lich_hop: hop, chi_dao: docTrang(TRANG.CD).slice(-500) };
}
/* Cho tác vụ "Lấy tin tức": chỉ trả 5 trang dưới đây, dạng chữ như nhìn thấy trên Sheet. KHÔNG thêm VP_PhanCong, VP_TheoDoi, NhatKy vào đây.
   Sheet1 có hơn chục nghìn dòng: chỉ gửi tin trong so_ngay gần đây (dòng không đọc được ngày vẫn gửi để bên nhận tự xét) và đánh giá của các tin đó. */
function docTin(d) {
  const doc = ten => { const s = SpreadsheetApp.getActive().getSheetByName(ten); return s && s.getLastRow() > 0 ? s.getDataRange().getDisplayValues() : null; };
  const viTri = (h, ds) => h.findIndex(x => ds.indexOf(boDau(x)) >= 0);
  const soNgay = Math.min(400, Math.max(1, Number(d.so_ngay) || 60)) + 10, moc = Date.now() - soNgay * 864e5;
  const ngay = s => { let m = String(s).match(/^\s*(\d{4})-(\d{2})-(\d{2})/); if (m) return Date.UTC(+m[1], +m[2] - 1, +m[3]);
    m = String(s).match(/(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})/); return m ? Date.UTC(+m[3], +m[2] - 1, +m[1]) : NaN; };
  let tin = doc('Sheet1'); if (!tin) throw new Error('Không thấy trang "Sheet1"');
  const cN = viTri(tin[0], ['date', 'ngay']), cL = viTri(tin[0], ['link']);
  if (cN >= 0) tin = tin.filter((r, i) => { const n = ngay(r[cN]); return !i || isNaN(n) || n >= moc; });
  let dg = doc('DanhGia');
  if (dg && cL >= 0) { const co = {}; tin.forEach(r => { co[String(r[cL]).trim()] = 1; }); const c = viTri(dg[0], ['link']); if (c >= 0) dg = dg.filter((r, i) => !i || co[String(r[c]).trim()]); }
  const trang = { Sheet1: tin, DanhGia: dg || [] }; trang[TRANG.LD] = doc(TRANG.LD) || []; trang[TRANG.HOP] = doc(TRANG.HOP) || []; trang[TRANG.CD] = doc(TRANG.CD) || [];
  return { ok: true, phien_ban: PHIEN_BAN, trang: trang };
}
/* Cột theo tên (thiếu thì thêm vào cuối hàng tiêu đề) */
function cot(s, ten, them) {
  const n = Math.max(1, s.getLastColumn()); const h = s.getRange(1, 1, 1, n).getValues()[0].map(chu);
  let i = h.findIndex(x => boDau(x) === boDau(ten));
  if (i < 0 && them) { i = h.length; s.getRange(1, i + 1).setValue(ten); }
  return i < 0 ? -1 : i + 1;
}
/* Ô có danh sách thả xuống (chỉ nhận giá trị trong danh sách): tìm mục khớp nhất; không khớp thì trả null */
function dsThaXuong(o) {
  const dv = o.getDataValidation(); if (!dv) return null;
  const T = SpreadsheetApp.DataValidationCriteria, loai = dv.getCriteriaType();
  if (loai === T.VALUE_IN_LIST) return { ds: dv.getCriteriaValues()[0].map(String), chat: !dv.getAllowInvalid() };
  if (loai === T.VALUE_IN_RANGE) return { ds: [].concat.apply([], dv.getCriteriaValues()[0].getValues()).map(String).filter(String), chat: !dv.getAllowInvalid() };
  return null;
}
const khoaDV = s => boDau(s).replace(/^đ\/c:?|^d\/c:?/, '').replace(/\b(phong|so|thue|tinh|thanh pho)\b/g, '').replace(/[^a-z0-9]/g, '');
const tenNguoi = s => boDau(String(s).replace(/^\s*đ\/c:?\s*/i, '').split(/\s*[-–]\s*/)[0]).replace(/[^a-z ]/g, '').trim();
function khopMuc(ds, gt, laNguoi) {
  if (ds.indexOf(gt) >= 0) return gt;
  if (laNguoi) { const t = tenNguoi(gt); return ds.find(x => t && tenNguoi(x) === t) || null; }
  const k = khoaDV(gt); if (!k) return null;
  return ds.find(x => khoaDV(x) === k) || ds.find(x => { const kx = khoaDV(x); return kx.length > 2 && (kx.indexOf(k) >= 0 || k.indexOf(kx) >= 0); }) || null;
}
/* Ghi một ô; ô có danh sách thả xuống thì ghi mục khớp (không khớp thì giữ nguyên ô và báo lại) */
function ghiO(s, hang, cot, gt, canhBao, laNguoi) {
  const o = s.getRange(hang, cot); let v = gt == null ? '' : String(gt);
  const tx = dsThaXuong(o);
  if (tx && tx.chat && v) { const m = khopMuc(tx.ds, v, laNguoi); if (m == null) { canhBao.push(s.getRange(1, cot).getValue() + ': "' + v + '" không có trong danh sách thả xuống – giữ nguyên ô.'); return false; } v = m; }
  try { o.setValue(tx && tx.chat ? v : an(v)); return true; } catch (x) { canhBao.push(s.getRange(1, cot).getValue() + ': ' + x.message); return false; }
}
function ghiHop(d, nguoi) {
  const s = trang(TRANG.HOP);
  ['Mã cuộc họp', 'Lãnh đạo dự (app)', 'Đơn vị chuẩn bị (app)', 'Chỉ đạo', 'Người phân công', 'Cập nhật lúc'].forEach(t => cot(s, t, true));
  const C = t => cot(s, t, true);
  const n = s.getLastRow(); const v = n > 1 ? s.getRange(2, 1, n - 1, s.getLastColumn()).getValues() : [];
  const cMa = C('Mã cuộc họp'), cVB = C('Văn bản họp'), cNgay = C('Ngày họp');
  const so = boDau(d.van_ban).replace(/[^a-z0-9\/]/g, '');
  let dong = v.findIndex(r => String(r[cMa - 1]) === String(d.ma_hop));
  if (dong < 0) dong = v.findIndex(r => so && boDau(r[cVB - 1]).replace(/[^a-z0-9\/]/g, '') === so && chu(r[cNgay - 1]) === d.ngay);
  let hang;
  if (dong < 0) { hang = Math.max(2, n + 1); const cStt = cot(s, 'Số thứ tự', false); if (cStt > 0) s.getRange(hang, cStt).setValue(v.length + 1); }
  else hang = dong + 2;
  const canhBao = [];
  const neuTrong = (t, gt) => { const c = C(t); if (!String(s.getRange(hang, c).getValue()) && gt) ghiO(s, hang, c, gt, canhBao); };
  const dat = (t, gt, laNguoi) => ghiO(s, hang, C(t), gt, canhBao, laNguoi);
  const dsLD = String(d.lanh_dao || '').split(/\s*;\s*/).filter(String);
  neuTrong('Văn bản họp', d.van_ban); neuTrong('Ngày văn bản', d.ngay_van_ban); neuTrong('Nơi phát hành', d.noi_phat_hanh); neuTrong('Nội dung cuộc họp', d.noi_dung);
  neuTrong('Giờ họp', d.gio); neuTrong('Ngày họp', d.ngay); neuTrong('Địa điểm', d.dia_diem); neuTrong('Link Giấy mời', d.link_gm);
  dat('Mã cuộc họp', d.ma_hop);
  // Cột có danh sách thả xuống chỉ nhận 1 lãnh đạo, 1 phòng: ghi người/đơn vị đầu tiên khớp danh sách; bản đầy đủ ghi ở cột “(app)”
  dat('Lãnh đạo dự (app)', d.lanh_dao); dat('Đơn vị chuẩn bị (app)', d.phong_chu_tri);
  if (dsLD.length) dat('Lãnh đạo chủ trì', dsLD[0], true); else dat('Lãnh đạo chủ trì', '');
  dat('Phòng chủ trì', d.phong_chu_tri); dat('Thành phần tham gia', d.thanh_phan);
  dat('Trạng thái', d.trang_thai); dat('Chỉ đạo', d.chi_dao); dat('Người phân công', d.nguoi || nguoi); dat('Cập nhật lúc', d.luc || new Date().toISOString());
  return { ok: true, hang: hang, canh_bao: canhBao };
}
function ghiChiDao(d, nguoi) {
  const s = trang(TRANG.CD);
  ['stt', 'Lãnh đạo chỉ đạo', 'Văn bản\\bài báo gốc', 'Nội dung chỉ đạo', 'Đơn vị chủ trì', 'Đơn vị phối hợp', 'Hạn thực hiện', 'Link đính kèm', 'Đơn vị đã tiếp nhận', 'Đơn vị đã hoàn thành', 'Báo cáo kết quả', 'Thời gian giao', 'Phụ trách'].forEach(t => cot(s, t, true));
  const hang = s.getLastRow() + 1; const canhBao = []; const dat = (t, gt) => ghiO(s, hang, cot(s, t, true), gt, canhBao);
  dat('stt', d.stt); dat('Lãnh đạo chỉ đạo', d.lanh_dao); dat('Văn bản\\bài báo gốc', d.goc); dat('Nội dung chỉ đạo', d.noi_dung); dat('Đơn vị chủ trì', d.chu_tri);
  dat('Đơn vị phối hợp', d.phoi_hop); dat('Hạn thực hiện', d.han); dat('Link đính kèm', d.link); dat('Thời gian giao', d.thoi_gian); dat('Phụ trách', d.phu_trach || nguoi);
  return { ok: true, hang: hang, canh_bao: canhBao };
}

/* ---------- Nhật ký đăng nhập, sử dụng (trang NhatKy) ---------- */
function trangNK() {
  const ss = SpreadsheetApp.getActive(); let s = ss.getSheetByName(TRANG.NK);
  if (!s) { s = ss.insertSheet(TRANG.NK); s.getRange(1, 1, 1, COT_NK.length).setValues([COT_NK]).setFontWeight('bold'); s.setFrozenRows(1); }
  return s;
}
function ghiNhatKy(ds) {
  if (!Array.isArray(ds) || !ds.length) return { ok: true, ghi: 0 };
  const bo = CacheService.getScriptCache(), k = 'nk-' + Math.floor(Date.now() / 60000), dem = +(bo.get(k) || 0);
  if (dem > 600) return { ok: false, loi: 'Quá nhiều nhật ký trong 1 phút.' };
  ds = ds.slice(0, 50); bo.put(k, String(dem + ds.length), 120);
  const hang = ds.map(o => { o = o || {}; const t = new Date(o.luc || Date.now());
    return [isNaN(t) ? new Date() : t, o.vai, o.dv, o.hd, o.ct, o.tb, o.td, o.ph].map((v, i) => i === 0 ? v : an(String(v == null ? '' : v).slice(0, 300))); });
  const khoa = LockService.getDocumentLock(); khoa.waitLock(20000);
  try { const s = trangNK(); s.getRange(s.getLastRow() + 1, 1, hang.length, COT_NK.length).setValues(hang); s.getRange(2, 1, s.getLastRow() - 1, 1).setNumberFormat('dd/MM/yyyy HH:mm:ss'); }
  finally { khoa.releaseLock(); }
  return { ok: true, ghi: hang.length };
}
function docNhatKy() {
  const s = trangNK(); const n = s.getLastRow(); if (n < 2) return { ok: true, nhat_ky: [] };
  const tu = Math.max(2, n - 4999); const v = s.getRange(tu, 1, n - tu + 1, COT_NK.length).getValues();
  return { ok: true, nhat_ky: v.map(r => ({ luc: r[0] instanceof Date ? r[0].toISOString() : String(r[0]), vai: r[1], dv: r[2], hd: r[3], ct: r[4], tb: r[5], td: r[6], ph: r[7] })) };
}

/* ---------- Văn phòng: theo dõi giao việc văn bản đến (VP_TheoDoi), bảng phân công (VP_PhanCong) ---------- */
function trangVP(ten, dau) {
  const ss = SpreadsheetApp.getActive(); let s = ss.getSheetByName(ten);
  if (!s) { s = ss.insertSheet(ten); if (dau) { s.getRange(1, 1, 1, dau.length).setValues([dau]).setFontWeight('bold'); s.setFrozenRows(1); } }
  return s;
}
/* Cột theo tên tiêu đề (trang cũ thiếu cột thì tự thêm) */
function cotVP(s) { const m = {}; COT_VP.forEach(t => { m[t] = cot(s, t, true); }); return m; }
function bangVP() {
  const s = SpreadsheetApp.getActive().getSheetByName(TRANG.VP); if (!s || s.getLastRow() < 2) return { s: s, c: s ? cotVP(s) : null, hang: [] };
  const c = cotVP(s), n = s.getLastColumn(); return { s: s, c: c, hang: s.getRange(2, 1, s.getLastRow() - 1, n).getValues() };
}
function docVP() {
  const out = { ok: true, phien_ban: PHIEN_BAN, theo_doi: [], phan_cong: docPC() };
  const b = bangVP();
  b.hang.forEach(r => { try { const o = JSON.parse(r[b.c[COT_JSON] - 1]); if (o && o.k) out.theo_doi.push(o); } catch (x) {} });
  return out;
}
function docPC() {
  const p = SpreadsheetApp.getActive().getSheetByName(TRANG.VPPC); if (!p) return null;
  try { const o = JSON.parse(String(p.getRange(1, 2).getValue() || '')); return o && Array.isArray(o.can_bo) ? o : null; } catch (x) { return null; }
}
function ghiVP(ds, nguoi) {
  if (!Array.isArray(ds) || !ds.length) return { ok: true, ghi: 0 };
  ds = ds.slice(0, 300);
  const s = trangVP(TRANG.VP, COT_VP), c = cotVP(s), w = s.getLastColumn();
  const n = s.getLastRow(), khoa = n > 1 ? s.getRange(2, c['Khóa'], n - 1, 1).getValues().map(r => String(r[0])) : [];
  let ghi = 0;
  ds.forEach(o => {
    const r = o && o.rec, h = (o && o.hien) || {}; if (!r || !r.k) return;
    const json = JSON.stringify(r); if (json.length > 45000) return;
    const i = khoa.indexOf(String(r.k)); let hang, dong;
    if (i >= 0) {   // bản trên Sheet mới hơn thì giữ (hai máy sửa cùng lúc)
      hang = i + 2; dong = s.getRange(hang, 1, 1, w).getValues()[0];
      try { const cu = JSON.parse(dong[c[COT_JSON] - 1]); if (cu && cu.luc && r.luc && String(cu.luc) > String(r.luc)) return; } catch (x) {}
    } else { hang = s.getLastRow() + 1; khoa.push(String(r.k)); dong = new Array(w).fill(''); }
    const dat = (t, v) => { dong[c[t] - 1] = v; };
    dat('Khóa', String(r.k)); dat('Vai trò Văn phòng', an(h.vai)); dat('Số ký hiệu', an(h.so)); dat('Ngày nhận', an(h.ngay_nhan)); dat('Trích yếu', an(h.trich_yeu));
    dat('Hạn văn bản', an(h.han)); dat('Lĩnh vực', an(h.linh_vuc)); dat('Lãnh đạo phụ trách', an(h.lanh_dao)); dat('Cán bộ chủ trì', an(h.chu_tri)); dat('Phối hợp', an(h.phoi_hop));
    dat('Hạn giao', an(h.han_giao)); dat('Trạng thái', an(h.trang_thai)); dat('Tiến độ (%)', an(h.tien_do)); dat('Kết quả, ghi chú', an(h.ghi_chu)); dat('Nhắc gần nhất', an(h.nhac));
    dat('Link văn bản', /^https:\/\/(drive|docs)\.google\.com\//.test(h.link || '') ? h.link : '');
    dat('Người cập nhật', an(r.nguoi || nguoi || '')); dat('Cập nhật lúc', r.luc ? new Date(r.luc) : new Date()); dat(COT_JSON, json);
    s.getRange(hang, 1, 1, w).setValues([dong]); ghi++;
  });
  if (s.getLastRow() > 1) s.getRange(2, c['Cập nhật lúc'], s.getLastRow() - 1, 1).setNumberFormat('dd/MM/yyyy HH:mm');
  return { ok: true, ghi: ghi };
}
/* ---------- Gửi email giao việc / nhắc việc ----------
   App chỉ gửi danh sách khóa văn bản; nội dung thư lấy từ trang VP_TheoDoi, người nhận chỉ lấy từ bảng phân công (VP_PhanCong).
   Mỗi cán bộ chủ trì một thư gộp các văn bản; đồng gửi cán bộ phối hợp (và lãnh đạo phụ trách nếu bật). */
const laEmail = e => /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[a-z]{2,}$/i.test(String(e || '').trim());
const escH = t => String(t == null ? '' : t).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
function guiMailVP(d) {
  const ds = Array.isArray(d.ds) ? d.ds.slice(0, 60) : []; if (!ds.length) return { ok: true, gui: [], bo: [] };
  const pc = docPC(); if (!pc) return { ok: false, loi: 'Chưa có bảng phân công trên Sheet (trang VP_PhanCong).' };
  const cb = {}; pc.can_bo.forEach(x => { cb[x.ma] = x; });
  const ccLD = !(pc.mail && pc.mail.cc_ld === false);
  const b = bangVP(); if (!b.s) return { ok: false, loi: 'Chưa có trang VP_TheoDoi.' };
  const theoKhoa = {}; b.hang.forEach((r, i) => { theoKhoa[String(r[b.c['Khóa'] - 1])] = { r: r, i: i }; });
  const g = c => (o, t) => o.r[c[t] - 1];
  const lay = g(b.c), bo = [], nhom = {};
  ds.forEach(x => {
    const o = theoKhoa[String(x.k)]; if (!o) { bo.push({ k: x.k, ly_do: 'văn bản chưa có trên Sheet' }); return; }
    let rec = {}; try { rec = JSON.parse(lay(o, COT_JSON)) || {}; } catch (e) {}
    const ct = cb[rec.cb]; if (!ct) { bo.push({ k: x.k, ly_do: 'chưa giao cán bộ' }); return; }
    if (!laEmail(ct.email)) { bo.push({ k: x.k, ly_do: ct.ten + ' chưa có email' }); return; }
    const kieu = x.kieu === 'nhac' ? 'nhac' : 'giao', key = kieu + '|' + rec.cb;
    const n = nhom[key] = nhom[key] || { kieu: kieu, ct: ct, cc: {}, ds: [] };
    (rec.ph || []).concat(ccLD && rec.ld ? [rec.ld] : []).forEach(m => { const p = cb[m]; if (p && laEmail(p.email) && p.ma !== ct.ma) n.cc[p.email.trim()] = 1; });
    n.ds.push({ k: x.k, o: o, rec: rec });
  });
  const gui = []; let soThu = 0;
  Object.keys(nhom).forEach(key => {
    const n = nhom[key], cc = Object.keys(n.cc);
    if (MailApp.getRemainingDailyQuota() < 1 + cc.length) { n.ds.forEach(x => bo.push({ k: x.k, ly_do: 'hết hạn mức gửi thư trong ngày của Google' })); return; }
    const dong = n.ds.map((x, i) => {
      const link = lay(x.o, 'Link văn bản');
      return '<tr><td style="' + TD + ';text-align:center">' + (i + 1) + '</td><td style="' + TD + '"><b>' + escH(lay(x.o, 'Số ký hiệu')) + '</b><br><small>nhận ' + escH(chu(lay(x.o, 'Ngày nhận'))) + '</small>' +
        (/^Phối hợp/.test(String(lay(x.o, 'Vai trò Văn phòng'))) ? '<br><i>Văn phòng ' + escH(lay(x.o, 'Vai trò Văn phòng')).toLowerCase() + '</i>' : '') + '</td>' +
        '<td style="' + TD + '">' + escH(lay(x.o, 'Trích yếu')) + (link ? '<br><a href="' + escH(link) + '">Xem văn bản trên Drive</a>' : '') + '</td>' +
        '<td style="' + TD + ';text-align:center">' + escH(chu(lay(x.o, 'Hạn giao')) || chu(lay(x.o, 'Hạn văn bản')) || 'Không nêu') + (chu(lay(x.o, 'Hạn văn bản')) && chu(lay(x.o, 'Hạn giao')) ? '<br><small>hạn VB: ' + escH(chu(lay(x.o, 'Hạn văn bản'))) + '</small>' : '') + '</td>' +
        '<td style="' + TD + '">' + escH(lay(x.o, 'Phối hợp')) + '</td><td style="' + TD + '">' + escH(lay(x.o, 'Trạng thái')) + (n.kieu === 'nhac' ? ' · ' + escH(lay(x.o, 'Tiến độ (%)')) + '%' : '') + (lay(x.o, 'Kết quả, ghi chú') ? '<br><small>' + escH(lay(x.o, 'Kết quả, ghi chú')) + '</small>' : '') + '</td></tr>';
    }).join('');
    const hanSom = n.ds.map(x => String(chu(lay(x.o, 'Hạn giao')) || chu(lay(x.o, 'Hạn văn bản')) || '')).filter(String).map(t => t.split('/').reverse().join('-')).sort()[0];
    const tieuDe = (n.kieu === 'nhac' ? '[Văn phòng] Nhắc việc: ' : '[Văn phòng] Giao việc: ') + n.ds.length + ' văn bản' + (hanSom ? ' – hạn sớm nhất ' + hanSom.split('-').reverse().slice(0, 2).join('/') : '');
    const html = '<div style="font-family:Arial,sans-serif;font-size:14px;color:#111">' +
      '<p>Kính gửi đồng chí <b>' + escH(n.ct.ten) + '</b>,</p>' +
      '<p>' + (n.kieu === 'nhac' ? 'Văn phòng nhắc đồng chí các việc đang được giao, đề nghị khẩn trương hoàn thành, cập nhật kết quả:' : 'Văn phòng giao đồng chí <b>chủ trì</b> tham mưu, xử lý các văn bản sau:') + '</p>' +
      '<table style="border-collapse:collapse;width:100%;font-size:13px"><tr>' + ['STT', 'Văn bản', 'Trích yếu', 'Hạn hoàn thành', 'Phối hợp', 'Tình trạng'].map(t => '<th style="' + TD + ';background:#e5eeff">' + t + '</th>').join('') + '</tr>' + dong + '</table>' +
      (cc.length ? '<p style="font-size:12.5px;color:#555">Đồng gửi: cán bộ phối hợp' + (ccLD ? ', lãnh đạo Văn phòng phụ trách' : '') + '.</p>' : '') +
      '<p>Đề nghị đồng chí chủ động thực hiện, báo cáo kết quả, khó khăn vướng mắc về lãnh đạo Văn phòng trước hạn.</p>' +
      '<p style="font-size:12px;color:#666">Thư gửi tự động từ mục Văn phòng – app Báo cáo điều hành, Thuế thành phố Bắc Ninh (' + Utilities.formatDate(new Date(), TZ, 'HH:mm dd/MM/yyyy') + ').</p></div>';
    const vb = n.ds.map((x, i) => (i + 1) + '. ' + lay(x.o, 'Số ký hiệu') + ' – ' + lay(x.o, 'Trích yếu') + ' – hạn ' + (chu(lay(x.o, 'Hạn giao')) || chu(lay(x.o, 'Hạn văn bản')) || 'không nêu')).join('\n');
    try {
      MailApp.sendEmail(Object.assign(cc.length ? { cc: cc.join(',') } : {}, { to: n.ct.email.trim(), subject: tieuDe, htmlBody: html, body: 'Kính gửi đồng chí ' + n.ct.ten + ',\n' + vb, name: 'Văn phòng – Thuế thành phố Bắc Ninh' }));
      soThu++;
      const luc = Utilities.formatDate(new Date(), TZ, 'dd/MM/yyyy HH:mm') + ' → ' + n.ct.email.trim() + (cc.length ? ' (cc ' + cc.length + ')' : '');
      n.ds.forEach(x => { b.s.getRange(x.o.i + 2, b.c['Email đã gửi']).setValue(an(luc)); gui.push({ k: x.k, kieu: n.kieu, toi: n.ct.ten }); });
    } catch (e) { n.ds.forEach(x => bo.push({ k: x.k, ly_do: 'Gmail báo lỗi: ' + e.message })); }
  });
  return { ok: true, gui: gui, bo: bo, so_thu: soThu, con_lai: MailApp.getRemainingDailyQuota() };
}
const TD = 'border:1px solid #9aa7b8;padding:5px 7px;vertical-align:top';
const THU_THU = 'Đây là thư thử của mục Văn phòng – app Báo cáo điều hành, Thuế thành phố Bắc Ninh. Nhận được thư này nghĩa là việc gửi email giao việc đã hoạt động.';
/* App bấm "Gửi thư thử" cho một cán bộ trong bảng phân công */
function thuMailVP(d) {
  const pc = docPC(); if (!pc) return { ok: false, loi: 'Chưa có bảng phân công trên Sheet (trang VP_PhanCong).' };
  const c = pc.can_bo.find(x => x.ma === d.ma); if (!c) return { ok: false, loi: 'Không thấy cán bộ trong bảng phân công trên Sheet.' };
  if (!laEmail(c.email)) return { ok: false, loi: c.ten + ' chưa có email' };
  if (MailApp.getRemainingDailyQuota() < 1) return { ok: false, loi: 'Hết hạn mức gửi thư trong ngày của Google.' };
  MailApp.sendEmail({ to: c.email.trim(), subject: '[Văn phòng] Thư thử – email giao việc', body: 'Kính gửi đồng chí ' + c.ten + ',\n' + THU_THU, name: 'Văn phòng – Thuế thành phố Bắc Ninh' });
  return { ok: true, toi: c.ten + ' (' + c.email.trim() + ')', con_lai: MailApp.getRemainingDailyQuota() };
}
/* ---------- Bản nội bộ: tác vụ GitHub đưa tệp (đã khóa) lên thư mục con "du-lieu-app" của thư mục Drive số liệu ----------
   Máy ở mạng nội bộ chặn trang web mở app bằng tệp, đọc các tệp này qua Google Drive. Chỉ nhận đúng các tên dưới;
   tệp .json phải là bản đã khóa. Tệp mới được chia sẻ "Bất kỳ ai có đường liên kết – Người xem" (giống tệp số liệu). */
const TM_APP = 'du-lieu-app';
const TEP_APP = ['index.html', 'van-ban-den.html', 'phien-ban-app.json', 'van-ban-den.mahoa.json', 'tin-tuc.mahoa.json',
  'bao-cao-sang.mahoa.json', 'ban-tin-ai.mahoa.json', 'chu_ky.mahoa.json'];
function thuMucApp(d) {
  const tm = d.thu_muc || {}; if (!/^[\w-]{10,}$/.test(tm.id || '')) throw new Error('Thiếu mã thư mục Drive.');
  const cha = tm.loai === 'file' ? DriveApp.getFileById(tm.id).getParents().next() : DriveApp.getFolderById(tm.id);
  const it = cha.getFoldersByName(TM_APP); if (it.hasNext()) return it.next();
  const f = cha.createFolder(TM_APP);
  f.setDescription('Dữ liệu cho bản nội bộ của app Báo cáo điều hành (tự động, đã khóa) – không sửa, không xóa.');
  try { f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) {}
  return f;
}
function dsTepDrive(d) {
  const f = thuMucApp(d), out = {}; const it = f.getFiles();
  while (it.hasNext()) { const t = it.next(); out[t.getName()] = t.getDescription() || ''; }
  return { ok: true, phien_ban: PHIEN_BAN, tep: out };
}
function luuTepDrive(d) {
  const ten = String(d.ten || ''), nd = String(d.noi_dung || ''), bam = String(d.bam || '').slice(0, 80);
  if (TEP_APP.indexOf(ten) < 0) return { ok: false, loi: 'Tên tệp không được phép: ' + ten };
  if (!nd || nd.length > 20 * 1024 * 1024) return { ok: false, loi: 'Tệp rỗng hoặc quá lớn.' };
  if (/\.json$/.test(ten)) { let o; try { o = JSON.parse(nd); } catch (e) { return { ok: false, loi: 'Tệp JSON hỏng.' }; }
    if (ten !== 'phien-ban-app.json' && !(o && (o.maHoa || o.salt))) return { ok: false, loi: 'Chỉ nhận tệp đã khóa.' }; }
  const f = thuMucApp(d), it = f.getFilesByName(ten), kieu = /\.html$/.test(ten) ? 'text/html' : 'application/json';
  let t;
  if (it.hasNext()) { t = it.next(); if (bam && t.getDescription() === bam) return { ok: true, khong_doi: true }; t.setContent(nd); }
  else { t = f.createFile(Utilities.newBlob(nd, kieu, ten)); try { t.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) {} }
  if (bam) t.setDescription(bam);
  return { ok: true, id: t.getId() };
}
/* Chạy tay trong trình soạn Apps Script (chọn thuGuiEmail → ▶ Chạy) để Google hỏi và cấp quyền gửi email,
   đồng thời gửi một thư thử tới chính tài khoản chủ Sheet. */
function thuGuiEmail() {
  DriveApp.getRootFolder();         // để Google hỏi luôn quyền Google Drive (bản nội bộ)
  ScriptApp.getProjectTriggers();   // … quyền đặt hẹn giờ (email báo cáo sáng 6h, đồng hồ tác vụ)
  const toi = Session.getEffectiveUser().getEmail();
  MailApp.sendEmail({ to: toi, subject: '[Văn phòng] Thư thử – đã cấp quyền gửi email', body: THU_THU, name: 'Văn phòng – Thuế thành phố Bắc Ninh' });
  Logger.log('Đã gửi thư thử tới ' + toi + '. Còn gửi được ' + MailApp.getRemainingDailyQuota() + ' người nhận hôm nay.');
}
/* ---------- Email báo cáo sáng ----------
   GitHub lập báo cáo từ sau 0h (giờ chạy của GitHub không cố định) rồi gửi sang đây. Trước 5:45: cất lại, hẹn 5:55 mới gửi.
   Từ 5:45 đến 11h: gửi ngay. Mỗi ngày chỉ gửi một thư. Người nhận: chủ Sheet, hoặc thuộc tính EMAIL_BAO_CAO_SANG. */
const BCS = { DA: 'BCS_DA_GUI', NGAY: 'BCS_NGAY', PHAN: 'BCS_PHAN_', HAM: 'guiBaoCaoSangDenGio' };
const gioVN = f => Utilities.formatDate(new Date(), TZ, f);
function nguoiNhanBCS() {
  const e = String(PropertiesService.getScriptProperties().getProperty('EMAIL_BAO_CAO_SANG') || '').trim();
  if (/^kh[oô]ng$/i.test(e)) return [];
  const ds = e.split(/[,;\s]+/).filter(laEmail);
  return ds.length ? ds.slice(0, 20) : [Session.getEffectiveUser().getEmail()];
}
function nhanBaoCaoSang(d) {
  const tt = PropertiesService.getScriptProperties(), ngay = String(d.ngay || ''), html = String(d.html || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ngay) || !html || html.length > 190000) return { ok: false, loi: 'Báo cáo sáng không đúng khuôn dạng.' };
  if (!nguoiNhanBCS().length) return { ok: true, tinh: 'da-tat' };
  if (ngay !== gioVN('yyyy-MM-dd') && !d.gui_ngay) return { ok: true, tinh: 'khac-ngay' };
  if (tt.getProperty(BCS.DA) === ngay && !d.gui_ngay) return { ok: true, tinh: 'da-gui' };
  const phut = Number(gioVN('H')) * 60 + Number(gioVN('m'));
  if (d.gui_ngay || phut >= 345) {
    if (!d.gui_ngay && phut >= 660) return { ok: true, tinh: 'qua-gio' };
    guiThuBCS(d, ngay); return { ok: true, tinh: 'da-gui' };
  }
  try {
    xoaPhanBCS(tt);
    const goi = Utilities.base64Encode(Utilities.gzip(Utilities.newBlob(JSON.stringify({ tieu_de: d.tieu_de, html: html, text: d.text }), 'application/json')).getBytes());
    const pr = {}; for (let i = 0; i * 8000 < goi.length; i++) pr[BCS.PHAN + ('00' + i).slice(-3)] = goi.slice(i * 8000, (i + 1) * 8000);
    pr[BCS.NGAY] = ngay; tt.setProperties(pr);
    ScriptApp.getProjectTriggers().forEach(t => { if (t.getHandlerFunction() === BCS.HAM) ScriptApp.deleteTrigger(t); });
    ScriptApp.newTrigger(BCS.HAM).timeBased().at(new Date(ngay + 'T05:55:00+07:00')).create();
    return { ok: true, tinh: 'hen-6h' };
  } catch (e) { guiThuBCS(d, ngay); return { ok: true, tinh: 'da-gui' }; }   // không đặt được hẹn giờ thì gửi luôn, còn hơn không gửi
}
function xoaPhanBCS(tt) { Object.keys(tt.getProperties()).forEach(k => { if (k.indexOf(BCS.PHAN) === 0 || k === BCS.NGAY) tt.deleteProperty(k); }); }
function guiBaoCaoSangDenGio() {   // hẹn giờ gọi khoảng 6h sáng
  const tt = PropertiesService.getScriptProperties(), p = tt.getProperties(), ngay = p[BCS.NGAY] || '';
  ScriptApp.getProjectTriggers().forEach(t => { if (t.getHandlerFunction() === BCS.HAM) ScriptApp.deleteTrigger(t); });
  if (!ngay || p[BCS.DA] === ngay || ngay !== gioVN('yyyy-MM-dd')) { xoaPhanBCS(tt); return; }
  const goi = Object.keys(p).filter(k => k.indexOf(BCS.PHAN) === 0).sort().map(k => p[k]).join('');
  const d = JSON.parse(Utilities.ungzip(Utilities.newBlob(Utilities.base64Decode(goi), 'application/x-gzip')).getDataAsString('UTF-8'));
  guiThuBCS(d, ngay); xoaPhanBCS(tt);
}
function guiThuBCS(d, ngay) {
  const toi = nguoiNhanBCS(), nd = ngay.split('-').reverse(); if (!toi.length) return;
  if (MailApp.getRemainingDailyQuota() < toi.length) throw new Error('Hết hạn mức gửi thư trong ngày của Google.');
  const than = '<div style="font-family:\'Times New Roman\',Times,serif;font-size:14px;line-height:1.4;color:#000;max-width:1000px">' + d.html + '</div>';
  MailApp.sendEmail({ to: toi.join(','), subject: String(d.tieu_de || 'Báo cáo nhanh công việc ngày ' + nd.join('/')).slice(0, 200), htmlBody: than, body: String(d.text || 'Báo cáo xem trong thân thư.'), name: 'Báo cáo sáng – Thuế thành phố Bắc Ninh',
    attachments: [Utilities.newBlob('\uFEFF<html><head><meta charset="utf-8"></head><body style="font-family:\'Times New Roman\'">' + d.html + '</body></html>', 'application/msword', 'Bao_cao_sang_' + nd.join('_') + '.doc')] });
  PropertiesService.getScriptProperties().setProperty(BCS.DA, ngay);
}
/* ---------- Đồng hồ hẹn giờ cho các tác vụ GitHub (tùy chọn) ----------
   Lịch của chính GitHub hay chạy trễ nhiều giờ. Có thuộc tính GH_TOKEN (mã GitHub loại fine-grained, chỉ kho bao-cao, chỉ quyền
   Actions: Read and write) thì Apps Script ra lệnh đúng giờ, và quản trị bấm chạy được ngay trong app. */
const KHO_APP = 'tpbacninh-baocao/bao-cao';
const TAC_VU = ['lay-van-ban-den.yml', 'lay-tin-tuc.yml', 'bao-cao-sang.yml', 'viet-ban-tin-ai.yml', 'day-len-drive.yml'];
const KY_AI = ['tuan-nay', 'tuan-truoc', 'thang-nay', 'thang-truoc'];
function chayTacVu(d) {
  const ten = String(d.ten || ''), ma = PropertiesService.getScriptProperties().getProperty('GH_TOKEN') || '';
  if (TAC_VU.indexOf(ten) < 0) return { ok: false, loi: 'Tác vụ không được phép.' };
  if (!ma) return { ok: false, loi: 'CHUA_CO_GH_TOKEN' };
  const than = { ref: 'main' }; if (ten === 'viet-ban-tin-ai.yml') than.inputs = { ky: KY_AI.indexOf(d.ky) >= 0 ? d.ky : 'tuan-nay' };
  const r = UrlFetchApp.fetch('https://api.github.com/repos/' + KHO_APP + '/actions/workflows/' + ten + '/dispatches', { method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + ma.trim(), Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' }, payload: JSON.stringify(than) });
  const c = r.getResponseCode(); if (c >= 200 && c < 300) return { ok: true };
  return { ok: false, loi: c === 401 ? 'Mã GitHub (GH_TOKEN) sai hoặc đã hết hạn – tạo mã mới.' : c === 403 || c === 404 ? 'Mã GitHub (GH_TOKEN) thiếu quyền Actions của kho bao-cao.' : 'GitHub trả lời mã ' + c + '.' };
}
function nhipHenGio() {   // 10 phút một lần
  const tt = PropertiesService.getScriptProperties(), h = Number(gioVN('H')), m = Number(gioVN('m')), ngay = gioVN('yyyy-MM-dd');
  const lam = (khoa, o, ten) => { if (tt.getProperty(khoa) === o) return; const r = chayTacVu({ ten: ten }); if (r.ok) tt.setProperty(khoa, o); else console.warn(ten + ': ' + r.loi); };
  if (h === 5 && m >= 20) lam('HEN_BCS', ngay, 'bao-cao-sang.yml');                                          // báo cáo sáng: 5:20–5:59
  if (h >= 6 && h <= 22) lam('HEN_VBD', ngay + ' ' + h + (m < 30 ? 'a' : 'b'), 'lay-van-ban-den.yml');        // văn bản đến: 30 phút/lần, 6h–23h
  if (h >= 6 && h <= 22 && h % 2 === 0) lam('HEN_TIN', ngay + ' ' + h, 'lay-tin-tuc.yml');                    // bản tin, lịch họp: 2 giờ/lần
}
function caiHenGio() {   // ▶ Chạy hàm này MỘT lần sau khi thêm thuộc tính GH_TOKEN
  const r = chayTacVu({ ten: 'lay-van-ban-den.yml' });
  if (!r.ok) throw new Error(r.loi === 'CHUA_CO_GH_TOKEN' ? 'Chưa có thuộc tính tập lệnh GH_TOKEN.' : r.loi);
  ScriptApp.getProjectTriggers().forEach(t => { if (t.getHandlerFunction() === 'nhipHenGio') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('nhipHenGio').timeBased().everyMinutes(10).create();
  Logger.log('Đã bật đồng hồ hẹn giờ: văn bản đến 30 phút/lần, bản tin 2 giờ/lần, báo cáo sáng 5:20–5:59.');
}
function ghiPCVP(d, nguoi) {
  const pc = d.pc; if (!pc || !Array.isArray(pc.can_bo)) return { ok: false, loi: 'Bảng phân công không đúng khuôn dạng.' };
  const json = JSON.stringify(pc); if (json.length > 45000) return { ok: false, loi: 'Bảng phân công quá lớn.' };
  const s = trangVP(TRANG.VPPC, null), h = d.hien || {};
  s.clear();
  s.getRange(1, 1, 1, 3).setValues([['Dữ liệu (app) – không sửa tay', json, 'Cập nhật: ' + an(nguoi || '') + ' ' + Utilities.formatDate(new Date(), TZ, 'dd/MM/yyyy HH:mm')]]);
  let hang = 3;
  const bang = (dau, ds) => { if (!ds || !ds.length) return; s.getRange(hang, 1, 1, dau.length).setValues([dau]).setFontWeight('bold');
    s.getRange(hang + 1, 1, ds.length, dau.length).setValues(ds.map(r => dau.map((_, j) => an(r[j] == null ? '' : r[j])))); hang += ds.length + 2; };
  bang(['Mã', 'Họ và tên', 'Chức vụ', 'Vai trò', 'Email'], (h.can_bo || []).slice(0, 200));
  bang(['Mã lĩnh vực', 'Lĩnh vực', 'Lãnh đạo phụ trách', 'Cán bộ chủ trì', 'Phối hợp'], (h.linh_vuc || []).slice(0, 100));
  return { ok: true };
}
