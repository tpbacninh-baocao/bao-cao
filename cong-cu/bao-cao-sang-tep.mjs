// Lập "Báo cáo nhanh công việc trong ngày" ra tệp CHƯA KHÓA để gửi email riêng cho lãnh đạo
// (tác vụ hẹn giờ của Claude dùng; KHÔNG chạy trên GitHub, KHÔNG đưa các tệp ra vào kho).
// Dùng:  node cong-cu/bao-cao-sang-tep.mjs <van-ban-den.json> <thư-mục-ra> [YYYY-MM-DD]
// Ghi:   tieu-de.txt (tiêu đề thư), bao-cao.html (thân thư), bao-cao.txt (bản chữ), Bao_cao_sang_dd_mm_yyyy.doc (Word)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const [, , vao, ra, ngayVao] = process.argv;
if (!vao || !ra) { console.error('Thiếu tham số: <van-ban-den.json> <thư-mục-ra> [YYYY-MM-DD]'); process.exit(2); }
const GOC = join(dirname(fileURLToPath(import.meta.url)), '..');
if (resolve(ra).startsWith(resolve(GOC) + '/')) { console.error('Thư mục ra phải nằm NGOÀI kho (kho công khai).'); process.exit(2); }

const ngay = (ngayVao || '').trim() || new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
if (!/^\d{4}-\d{2}-\d{2}$/.test(ngay) || isNaN(Date.parse(ngay))) { console.error('Ngày không đúng dạng YYYY-MM-DD.'); process.exit(2); }

const cs = {};
new Function('window', readFileSync(join(GOC, 'nguon/van_ban_den_chung.js'), 'utf8'))(cs);
const V = cs.VBDC;
let data;
try { data = JSON.parse(readFileSync(vao, 'utf8')); if (!Array.isArray(data.van_ban)) throw new Error('thiếu van_ban'); }
catch (e) { console.error('Tệp văn bản đến không hợp lệ: ' + e.message); process.exit(3); }

const capNhat = data.cap_nhat_luc ? new Date(data.cap_nhat_luc).toLocaleString('vi-VN',
  { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' }) : '';
const r = V.baoCaoSang(V.chuanBi(data, ngay), ngay, { capNhat });
const d = V.dmy(ngay), ten = 'Bao_cao_sang_' + d.replace(/\//g, '_');
mkdirSync(ra, { recursive: true });
writeFileSync(join(ra, 'tieu-de.txt'), 'Báo cáo nhanh công việc ' + V.thu(ngay) + ' ' + d);
writeFileSync(join(ra, 'bao-cao.html'), '<div style="font-family:\'Times New Roman\',Times,serif;font-size:14px;line-height:1.4;color:#000;max-width:1000px">' + r.html.replace(/;font-size:10\.5pt"/g, '"') + '</div>');   // thân thư: bỏ cỡ chữ ô cho gọn
writeFileSync(join(ra, 'bao-cao.txt'), r.text);
writeFileSync(join(ra, ten + '.doc'), '﻿' + V.trangIn(r.tieu + ' ' + d, r.html, true));
console.log('DA-GHI ' + ten);
