// Lấy bản tin từ Google Sheet "Bản tin nhanh" (Sheet1: tin; DanhGia: đánh giá của tác vụ AI; LĐ; LichHop; Chidao),
// lọc tin 60 ngày gần đây, khóa bằng "mật khẩu xem" (AES-GCM 256, PBKDF2-SHA256 250000 vòng – đúng khuôn dạng của app)
// rồi ghi tin-tuc.mahoa.json để Phần 9 – Thông tin truyền thông và Lịch họp đọc.
//
// Dùng:  MAT_KHAU_XEM=... node cong-cu/lay-tin-tuc.mjs tin-tuc.mahoa.json
// Đọc qua Apps Script (lệnh doc_tin) nên Sheet để "Hạn chế" được. Địa chỉ + mã: secret DONG_BO_URL, DONG_BO_MA hoặc cau_hinh.json (đã khóa).
// Chỉ khi Apps Script còn là bản cũ mới tạm đọc bằng link công khai (cần SHEET_TIN_TUC_ID và Sheet còn mở link).
// Nhật ký tác vụ là CÔNG KHAI: chỉ in tình trạng, không in nội dung, địa chỉ, lỗi chi tiết của Apps Script.
// Thử trên máy không cần mạng: NGUON_CSV=<thư mục có Sheet1.csv, DanhGia.csv, LĐ.csv, LichHop.csv, Chidao.csv>.
// Nội dung không đổi (bỏ qua giờ cập nhật) thì không ghi lại tệp, in "KHONG-DOI".
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pbkdf2Sync, randomBytes, createCipheriv, createDecipheriv } from 'node:crypto';
import { DS_DON_VI, dvLienQuan, layGoc, khoaDonVi, ghiNeuDoi } from './don-vi.mjs';

const LAP = 250000, SO_NGAY = Number(process.env.SO_NGAY_TIN || 60), TOI_DA = 4000;
const [, , ra] = process.argv;
const ID = (process.env.SHEET_TIN_TUC_ID || '').trim(), mk = process.env.MAT_KHAU_XEM || '', NGUON = process.env.NGUON_CSV || '';
if (!ra) { console.error('Thiếu tham số: <tệp-ra>'); process.exit(2); }
if (mk.length < 8) { console.error('Chưa có MAT_KHAU_XEM (hoặc quá ngắn).'); process.exit(2); }

/* ---------- đọc CSV (RFC 4180) ---------- */
function docCSV(txt) {
  const rows = []; let row = [], o = '', q = false;
  txt = txt.replace(/^﻿/, '');
  for (let i = 0; i < txt.length; i++) {
    const c = txt[i];
    if (q) { if (c === '"') { if (txt[i + 1] === '"') { o += '"'; i++; } else q = false; } else o += c; continue; }
    if (c === '"') q = true; else if (c === ',') { row.push(o); o = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && txt[i + 1] === '\n') i++; row.push(o); rows.push(row); row = []; o = ''; }
    else o += c;
  }
  if (o !== '' || row.length) { row.push(o); rows.push(row); }
  return rows;
}
const boDau = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/\s+/g, ' ').trim();
function thanhDoiTuong(rows) {
  const i0 = rows.findIndex(r => r.some(c => String(c).trim())); if (i0 < 0) return [];
  const h = rows[i0].map(c => String(c).trim());
  return rows.slice(i0 + 1).filter(r => r.some(c => String(c).trim())).map(r => Object.fromEntries(h.map((k, j) => [k || 'cot' + (j + 1), String(r[j] ?? '').trim()]).filter(([k]) => k)));
}
/* ---------- đọc qua Apps Script (Sheet không cần mở link) ---------- */
function cauHinhDongBo() {
  const u = process.env.DONG_BO_URL || '', m = process.env.DONG_BO_MA || ''; if (u && m) return { url: u, ma: m };
  try {
    let o = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'cau_hinh.json'), 'utf8'));
    if (o.maHoa) { const b = Buffer.from(o.du, 'base64'), d = createDecipheriv('aes-256-gcm', pbkdf2Sync(Buffer.from(mk, 'utf8'), Buffer.from(o.salt, 'base64'), o.lap || LAP, 32, 'sha256'), Buffer.from(o.iv, 'base64'));
      d.setAuthTag(b.subarray(b.length - 16)); o = JSON.parse(Buffer.concat([d.update(b.subarray(0, b.length - 16)), d.final()]).toString('utf8')); }
    const c = o.dongBo; return c && c.url && c.ma ? c : null;
  } catch { return null; }
}
/* Trả về { trang } khi đọc được; { cu: true } khi Apps Script là bản cũ hoặc chưa cài; còn lại báo lỗi, dừng, giữ nguyên tệp cũ */
async function docQuaAppsScript() {
  const c = cauHinhDongBo(); if (!c || !/^https:\/\/script\.google(usercontent)?\.com\//.test(c.url)) return { cu: true };
  for (let i = 0; i < 3; i++) {
    let j = null;
    try { const r = await fetch(c.url, { method: 'POST', redirect: 'follow', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, signal: AbortSignal.timeout(120000), body: JSON.stringify({ ma: c.ma, loai: 'doc_tin', nguoi: 'Tự động', du: { so_ngay: SO_NGAY } }) }); j = await r.json(); } catch { /* mạng, trang lỗi của Google: thử lại */ }
    if (j && j.ok && j.trang && Array.isArray(j.trang.Sheet1) && j.trang.Sheet1.length) return { trang: j.trang };
    if (j && /Không rõ yêu cầu/.test(j.loi || '')) return { cu: true };
    if (j && /Sai mã bí mật/.test(j.loi || '')) { console.error('Apps Script báo sai mã bí mật đồng bộ – tạo lại cau_hinh.json trong app (hoặc sửa secret DONG_BO_MA).'); process.exit(3); }
    if (i < 2) await new Promise(z => setTimeout(z, Number(process.env.CHO_MS || 5000) * (i + 1)));
  }
  console.error('Không đọc được Sheet qua Apps Script (đã thử 3 lần) – giữ nguyên bản tin cũ, lượt sau đọc lại.'); process.exit(3);
}
const AS = NGUON ? { cu: true } : await docQuaAppsScript();
if (AS.trang) console.log('Đọc Sheet qua Apps Script (Sheet không cần mở link).');
else if (!NGUON) { console.log('::warning::Apps Script là bản cũ – tạm đọc theo cách cũ. Cần dán bản mới (huong-dan/HUONG_DAN_KHOA_SHEET.md).');
  if (!ID) { console.error('Chưa có SHEET_TIN_TUC_ID để đọc tạm bằng link.'); process.exit(2); } }

async function layTrang(ten, batBuoc) {
  if (AS.trang) return thanhDoiTuong(AS.trang[ten] || []);
  try {
    let txt;
    if (NGUON) { const f = join(NGUON, ten + '.csv'); if (!existsSync(f)) { if (batBuoc) throw new Error('không thấy ' + f); return []; } txt = readFileSync(f, 'utf8'); }
    else {
      const url = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(ID)}/gviz/tq?tqx=out:csv&headers=1&sheet=${encodeURIComponent(ten)}`;
      let r; for (let i = 0; i < 4; i++) { try { r = await fetch(url); if (r.ok) break; } catch (e) { r = null; } await new Promise(z => setTimeout(z, 2000 * (i + 1))); }
      if (!r || !r.ok) throw new Error('mã ' + (r ? r.status : 'mạng'));
      txt = await r.text();
      if (/^\s*<!DOCTYPE|<html/i.test(txt)) throw new Error('Sheet đã khóa nhưng Apps Script còn bản cũ – làm theo huong-dan/HUONG_DAN_KHOA_SHEET.md');
    }
    return thanhDoiTuong(docCSV(txt));
  } catch (e) { if (batBuoc) throw new Error(`Không đọc được trang "${ten}": ${e.message}`); console.warn(`Bỏ qua trang "${ten}": ${e.message}`); return []; }
}
const gt = (o, ...ten) => { for (const t of ten) { const k = Object.keys(o).find(x => boDau(x) === boDau(t)); if (k && o[k] !== '') return o[k]; } return ''; };
const ngayISO = s => { s = String(s || '').trim(); let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/); if (m) return m[0].slice(0, 10); m = s.match(/(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})/); if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`; m = s.match(/Date\((\d{4}),(\d{1,2}),(\d{1,2})/); if (m) return `${m[1]}-${String(+m[2] + 1).padStart(2, '0')}-${m[3].padStart(2, '0')}`; return ''; };
const homNay = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const truNgay = (a, n) => { const d = new Date(a + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - n); return d.toISOString().slice(0, 10); };
const tu = truNgay(homNay, SO_NGAY);
const linkAnToan = u => /^https?:\/\//i.test(u) ? u : '';

/* ---------- các cột đánh giá do tác vụ AI ghi (trang DanhGia hoặc thêm cột ở Sheet1) ---------- */
const COT_DG = { muc_do: ['Mức độ', 'muc_do'], loai_tin: ['Loại tin', 'loai_tin'], chinh_thong: ['Chính thống', 'chinh_thong'], tom_tat: ['Tóm tắt', 'tom_tat'],
  can_cu: ['Căn cứ', 'can_cu'], trich_dan: ['Trích dẫn', 'trich_dan'], hieu_luc: ['Hiệu lực', 'hieu_luc'], anh_huong_nnt: ['Ảnh hưởng NNT', 'anh_huong_nnt'],
  viec_cqt: ['Việc CQT phải làm', 'viec_cqt'], de_xuat_dv: ['Đề xuất đơn vị', 'de_xuat_dv'], han_de_xuat: ['Hạn đề xuất', 'han_de_xuat'], tu_khoa: ['Từ khóa', 'tu_khoa'], danh_gia_luc: ['Đánh giá lúc', 'danh_gia_luc'] };
const layDG = o => { const r = {}; for (const [k, ten] of Object.entries(COT_DG)) { const v = gt(o, ...ten); if (v) r[k] = v.slice(0, 3000); } return r; };


// CHỈ SO SÁNH hai cách đọc; chỉ in số dòng, số ô lệch, không in nội dung
if (!AS.trang) { console.log('SO: khong doc duoc qua Apps Script'); process.exit(1); }
const moi = {}, cu = {}, TR = ['Sheet1', 'DanhGia', 'LĐ', 'LichHop', 'Chidao'];
for (const t of TR) moi[t] = thanhDoiTuong(AS.trang[t] || []);
AS.trang = null; for (const t of TR) cu[t] = await layTrang(t, true);
const gon = o => Object.fromEntries(Object.entries(o).filter(([k, v]) => v !== '').map(([k, v]) => [k.replace(/\s+/g, ' '), v.replace(/\s+/g, ' ')]));
const trongKhoang = o => { const n = ngayISO(gt(o, 'date', 'Ngày')); return n && n >= tu; };
cu.Sheet1 = cu.Sheet1.filter(trongKhoang); moi.Sheet1 = moi.Sheet1.filter(trongKhoang);
const L = new Set(cu.Sheet1.map(o => gt(o, 'link'))); for (const x of [cu, moi]) x.DanhGia = x.DanhGia.filter(o => L.has(gt(o, 'link')));
for (const t of TR) { const a = cu[t], b = moi[t]; let lech = 0, chiCu = 0, chiMoi = 0, rongCu = 0; const cot = new Set();
  a.forEach((o, i) => { rongCu += Object.entries(o).filter(([k, v]) => /^cot\d+$/.test(k) && v === '').length; const x = gon(o), y = gon(b[i] || {}); for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) if (x[k] !== y[k]) { cot.add(k.slice(0, 40)); if (y[k] == null) chiCu++; else if (x[k] == null) chiMoi++; else lech++; } });
  console.log(`SO ${t}: cach cu ${a.length ? 'co' : 'khong'} dong, cung so dong: ${a.length === b.length}; o khac chu: ${lech}; o chi cach cu co: ${chiCu}; o chi cach moi co: ${chiMoi}; o trong cua cot khong ten chi cach cu co: ${rongCu}; cot lech: ${[...cot].join(' / ') || 'khong'}`); }
