/* Thư viện dùng chung Văn bản đến (gộp sẵn trong trang, không cần file riêng) */
/* =====================================================================
   VĂN BẢN ĐẾN – THƯ VIỆN DÙNG CHUNG
   Dùng cho trang "Văn bản đến" (van-ban-den.html) và app Báo cáo điều hành (index.html):
   - tách nhiệm vụ từ văn bản đến, tính tình trạng hạn theo hôm nay;
   - quy đổi tên đơn vị chủ trì về mã đơn vị của app (QLDN1…, KT1…, TCS1…);
   - gợi ý việc phải làm theo ngày, lịch công việc trong tuần;
   - thống kê theo đơn vị, nhận định để lãnh đạo chỉ đạo;
   - dựng báo cáo nhanh (in / PDF / Word / văn bản / Excel).
   Không gọi dịch vụ ngoài; chạy hoàn toàn trên máy người xem.
   ===================================================================== */
(function(g){
'use strict';
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const boDau=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase();
const norm=s=>boDau(s).replace(/\s+/g,' ').trim();

/* ---------- ngày (chuỗi yyyy-mm-dd, theo múi giờ Việt Nam) ---------- */
const homNay=()=>{ try{ return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()); }catch(e){ const d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); } };
const dmy=s=>{ const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(s||''); return m?m[3]+'/'+m[2]+'/'+m[1]:(s||''); };
const dm=s=>dmy(s).slice(0,5);
const soNgay=(a,b)=>Math.round((Date.parse(a+'T00:00:00Z')-Date.parse(b+'T00:00:00Z'))/86400000);   // a – b (ngày)
const congNgay=(s,n)=>{ const d=new Date(s+'T00:00:00Z'); d.setUTCDate(d.getUTCDate()+n); return d.toISOString().slice(0,10); };
const thuSo=s=>new Date(s+'T00:00:00Z').getUTCDay();
const THU=['Chủ nhật','Thứ Hai','Thứ Ba','Thứ Tư','Thứ Năm','Thứ Sáu','Thứ Bảy'], THU_N=['CN','T2','T3','T4','T5','T6','T7'];
const thu=s=>THU[thuSo(s)];
const ngayLam=s=>{ const d=thuSo(s); return d!==0&&d!==6; };
function luiNgayLam(s,n){ let d=s, k=0; while(k<n){ d=congNgay(d,-1); if(ngayLam(d)) k++; } return d; }
function ngayLamTruoc(s){ let d=congNgay(s,-1); while(!ngayLam(d)) d=congNgay(d,-1); return d; }
function dauTuan(s){ return congNgay(s,-((thuSo(s)+6)%7)); }          // Thứ Hai
function cuoiTuan(s){ return congNgay(dauTuan(s),6); }                 // Chủ nhật
function kyBaoCao(ma,hom,tu,den){
  hom=hom||homNay();
  if(ma==='hom') return {tu:hom, den:hom, ten:'Ngày '+dmy(hom)};
  if(ma==='mai'){ const m=congNgay(hom,1); return {tu:m, den:m, ten:'Ngày mai '+dmy(m)}; }
  if(ma==='tuan') return {tu:dauTuan(hom), den:cuoiTuan(hom), ten:'Tuần này ('+dm(dauTuan(hom))+' – '+dmy(cuoiTuan(hom))+')'};
  if(ma==='tuantoi'){ const a=congNgay(dauTuan(hom),7); return {tu:a, den:congNgay(a,6), ten:'Tuần tới ('+dm(a)+' – '+dmy(congNgay(a,6))+')'}; }
  if(ma==='7') return {tu:congNgay(hom,-6), den:hom, ten:'7 ngày gần đây ('+dm(congNgay(hom,-6))+' – '+dmy(hom)+')'};
  if(ma==='7toi') return {tu:hom, den:congNgay(hom,6), ten:'7 ngày tới ('+dm(hom)+' – '+dmy(congNgay(hom,6))+')'};
  if(ma==='thang'){ const a=hom.slice(0,8)+'01'; const b=congNgay(congNgay(a,32).slice(0,8)+'01',-1); return {tu:a, den:b, ten:'Tháng '+(+hom.slice(5,7))+'/'+hom.slice(0,4)}; }
  if(ma==='30') return {tu:congNgay(hom,-29), den:hom, ten:'30 ngày gần đây'};
  const a=tu||hom, b=den&&den>=a?den:a; return {tu:a, den:b, ten:a===b?'Ngày '+dmy(a):'Từ '+dmy(a)+' đến '+dmy(b)};
}

/* ---------- đơn vị chủ trì → mã đơn vị của app ---------- */
function maDV(s){
  const n=norm(s).replace(/[\s,.\-_()]/g,''); let m;
  if(!n) return null;
  if((m=n.match(/qldn0?(\d)/))||(m=n.match(/doanhnghiepso0?(\d)/))||(m=n.match(/qlhtdn(?:so)?0?(\d)/))) return ['1','2','3'].includes(m[1])?'QLDN'+m[1]:null;
  if((m=n.match(/^(?:thue)?(?:tcs|coso)0?(\d+)/))||(m=n.match(/thuecoso0?(\d+)/))||(m=n.match(/tcs0?(\d+)/))||(m=n.match(/^(?:thue)?cs0?(\d+)$/))) return +m[1]>=1&&+m[1]<=10?'TCS'+(+m[1]):null;
  if((m=n.match(/kiemtra(?:so)?0?(\d)/))||(m=n.match(/^(?:phong)?kt0?(\d)$/))||(m=n.match(/ktra?(?:so)?0?(\d)/))) return ['1','2'].includes(m[1])?'KT'+m[1]:null;
  if(/cntk|canhankinhdoanh|hokinhdoanh/.test(n)) return 'CNTK';
  if(/tccb|tochuccanbo/.test(n)) return 'TCCB';
  if(/nvdtpc|nghiepvudutoan|dutoanphapche|phapche/.test(n)) return 'NVDTPC';
  if(/qlrr|quanlyruiro/.test(n)) return 'QLRR';
  if(/dlrr|dulieu/.test(n)) return 'DLRR';
  if(/^(?:phong)?vanphong|^vp$/.test(n)) return 'VP';
  return null;
}
const khoaDV=s=>maDV(s)||(s&&String(s).trim()?'X:'+norm(s):'X:chua-phan');
const TEN_DV={QLDN1:'Phòng Quản lý, hỗ trợ doanh nghiệp số 1',QLDN2:'Phòng Quản lý, hỗ trợ doanh nghiệp số 2',QLDN3:'Phòng Quản lý, hỗ trợ doanh nghiệp số 3',
  CNTK:'Phòng CNTK',KT1:'Phòng Kiểm tra 1',KT2:'Phòng Kiểm tra 2'};
Object.assign(TEN_DV,{VP:'Văn phòng',TCCB:'Phòng Tổ chức cán bộ',NVDTPC:'Phòng Nghiệp vụ – Dự toán – Pháp chế',QLRR:'Phòng Quản lý rủi ro',DLRR:'Phòng Dữ liệu và rủi ro'});
for(let i=1;i<=10;i++) TEN_DV['TCS'+i]='Thuế cơ sở '+i+' thành phố Bắc Ninh';
/* ---------- Đơn vị được cấp mật khẩu riêng (giữ khớp với cong-cu/don-vi.mjs – tệp đó đọc chính thư viện này) ---------- */
const DS_PHONG=['VP','QLDN1','QLDN2','QLDN3','CNTK','KT1','KT2','TCCB','NVDTPC','QLRR','DLRR'];
const DS_DON_VI=[...DS_PHONG,...Array.from({length:10},(_,i)=>'TCS'+(i+1))];
/* Đơn vị nêu trong một chuỗi (đơn vị chủ trì, phối hợp, thành phần): hiểu cả “các phòng”, “các Thuế cơ sở”, “các đơn vị” */
function dvLienQuan(s){
  const out=new Set(); const t=norm(s); if(!t) return out;
  if(/(cac|tat ca cac|toan bo cac) don vi|toan the/.test(t)){ DS_DON_VI.forEach(x=>out.add(x)); return out; }
  if(/(cac|tat ca cac|toan bo cac) phong/.test(t)) DS_PHONG.forEach(x=>out.add(x));
  if(/(cac|tat ca cac)? ?thue co so(?! ?\d)|cac tcs\b|cac co so/.test(t)) DS_DON_VI.filter(x=>/^TCS/.test(x)).forEach(x=>out.add(x));
  String(s).split(/[;,\n+]|\s+và\s+/).forEach(p=>{ const m=maDV(p); if(m) out.add(m); });
  return out;
}
/* ---------- Khóa riêng của đơn vị ----------
   khoa_don_vi.json: {lap, salt, ds:[{iv,du}]} – mỗi mục là thông tin một đơn vị (mã, tên, khóa dữ liệu…) khóa bằng mật khẩu đơn vị đó.
   Dữ liệu của đơn vị (don-vi/<MÃ>.*.json) khóa bằng khóa riêng (AES-GCM 256, khóa ngẫu nhiên suy từ “mã gốc” của quản trị). */
const b64d=t=>{ const b=atob(t), u=new Uint8Array(b.length); for(let i=0;i<b.length;i++) u[i]=b.charCodeAt(i); return u; };
const b64e=buf=>{ const u=new Uint8Array(buf); let x=''; for(let i=0;i<u.length;i+=0x8000) x+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000)); return btoa(x); };
let KHOA_DV_TEP=null;
async function moKhoaDonVi(mk,tep){      // tep: dùng tệp vừa tải thay cho bản đã đọc lúc mở trang
  if(!mk||!(window.crypto&&crypto.subtle)) return null;
  if(!KHOA_DV_TEP){ try{ const r=await fetch('khoa_don_vi.json?t='+Date.now(),{cache:'no-store'}); KHOA_DV_TEP=r.ok?await r.json():false; }catch(e){ return null; } }
  const o=tep||KHOA_DV_TEP; if(!o||!Array.isArray(o.ds)) return null;
  const g=await crypto.subtle.importKey('raw',new TextEncoder().encode(mk),'PBKDF2',false,['deriveKey']);
  const k=await crypto.subtle.deriveKey({name:'PBKDF2',salt:b64d(o.salt),iterations:o.lap||250000,hash:'SHA-256'},g,{name:'AES-GCM',length:256},false,['decrypt']);
  for(const e of o.ds){ try{ const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:b64d(e.iv)},k,b64d(e.du)); const v=JSON.parse(new TextDecoder().decode(pt)); if(v&&v.ma&&v.khoa) return v; }catch(x){} }
  return null;
}
const coTepKhoaDV=async()=>{ if(KHOA_DV_TEP===null){ try{ const r=await fetch('khoa_don_vi.json?t='+Date.now(),{cache:'no-store'}); KHOA_DV_TEP=r.ok?await r.json():false; }catch(e){ return null; } } return !!(KHOA_DV_TEP&&KHOA_DV_TEP.ds); };
const ngayKhoaDV=()=>KHOA_DV_TEP&&KHOA_DV_TEP.ds?String(KHOA_DV_TEP.tao||''):null;   // ngày đặt mật khẩu đơn vị (null: chưa dùng mật khẩu đơn vị)
async function giaiMaKhoa(o,khoaB64){
  const k=await crypto.subtle.importKey('raw',b64d(khoaB64),{name:'AES-GCM'},false,['decrypt']);
  const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:b64d(o.iv)},k,b64d(o.du)); return JSON.parse(new TextDecoder().decode(pt));
}
async function maHoaKhoa(obj,khoaB64){
  const k=await crypto.subtle.importKey('raw',b64d(khoaB64),{name:'AES-GCM'},false,['encrypt']); const iv=crypto.getRandomValues(new Uint8Array(12));
  const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},k,new TextEncoder().encode(JSON.stringify(obj))); return {maHoa:'AES-GCM',khoa:'don-vi',iv:b64e(iv),du:b64e(ct)};
}
/* Khóa dữ liệu của đơn vị = HMAC-SHA256(mã gốc, "bao-cao-don-vi|<MÃ>") – trùng cách tính của cong-cu/don-vi.mjs */
async function khoaTuGoc(gocB64,ma){ const k=await crypto.subtle.importKey('raw',b64d(gocB64),{name:'HMAC',hash:'SHA-256'},false,['sign']); return b64e(await crypto.subtle.sign('HMAC',k,new TextEncoder().encode('bao-cao-don-vi|'+ma))); }

/* ---------- chuẩn bị dữ liệu (cùng cách tính với trang Văn bản đến) ---------- */
const laKhan=v=>/khẩn|hỏa tốc/i.test(v.do_khan||'');
const laKhanCao=v=>/thượng khẩn|hỏa tốc/i.test(v.do_khan||'');
function hopCua(v){ const c=v.cuoc_hop; if(!c||!c.thoi_gian) return null; const s=String(c.thoi_gian); let ngay='', gio='';
  let m=/(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{1,2}):(\d{2}))?/.exec(s);
  if(m){ ngay=m[1]+'-'+m[2]+'-'+m[3]; if(m[4]) gio=m[4].padStart(2,'0')+':'+m[5]; }
  else { m=/(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})/.exec(s); if(!m) return null; ngay=m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0');
    const h=/(\d{1,2})\s*(?:h|giờ|:)\s*(\d{2})?/i.exec(s.replace(m[0],'')); if(h&&+h[1]<24) gio=h[1].padStart(2,'0')+':'+(h[2]||'00'); }
  return {ngay, gio, dd:c.dia_diem||'', ct:c.chu_tri_cuoc_hop||'', tp:c.thanh_phan||''}; }
const soKH=v=>v.so_ky_hieu||(v.so_den?'Số đến '+v.so_den:'(chưa có số)');
function hanChinh(v){ const hs=[]; if(v.han) hs.push(v.han); (v.nhiem_vu||[]).forEach(n=>{ if(n.han) hs.push(n.han); }); hs.sort(); return hs[0]||null; }
function ttHan(han,xong,hom){
  if(xong) return {ma:'xong', nhan:'Hoàn thành', lop:'good'};
  if(!han) return {ma:'khong-han', nhan:'Không nêu hạn', lop:'vien'};
  const c=soNgay(han,hom);
  if(c<0) return {ma:'het', nhan:'Hết hạn', c, lop:'vien'};   // hạn đã qua: không theo dõi, không báo quá hạn (xác nhận hoàn thành làm tay, hay sót)
  if(c===0) return {ma:'hom-nay', nhan:'Hạn hôm nay', c, lop:'cam'};
  if(c<=3) return {ma:'s1-3', nhan:'Còn '+c+' ngày', c, lop:'warn'};
  if(c<=7) return {ma:'tuan', nhan:'Còn '+c+' ngày', c, lop:'xanh'};
  return {ma:'xa', nhan:'Còn '+c+' ngày', c, lop:'good'};
}
function chuanBi(data,hom){
  hom=hom||homNay();
  return (data&&data.van_ban||[]).map((v,i)=>{ const o=Object.assign({},v); o._i=i; o._han=hanChinh(v); o._hop=v.mat?null:hopCua(v); o._khan=!v.mat&&laKhan(v);
    o._dv=v.don_vi_chu_tri||''; o._ma=v.mat?null:khoaDV(v.don_vi_chu_tri); o._t=v.mat?{ma:'mat'}:ttHan(o._han,v.trang_thai==='Hoàn thành',hom); return o; });
}

/* ---------- nhiệm vụ: mỗi văn bản → các việc có hạn; hạn nội bộ chưa ghi thì tính lùi 2 ngày làm việc ---------- */
function dsViec(DS,hom){
  hom=hom||homNay(); const out=[];
  for(const v of DS){
    if(v.mat||v.trang_thai==='Chỉ để biết') continue;   // văn bản chỉ để biết: không giao nhiệm vụ
    const xong=v.trang_thai==='Hoàn thành', deBiet=v.trang_thai==='Chỉ để biết';
    let ls=(v.nhiem_vu||[]).filter(n=>n&&(n.noi_dung||n.han)).map(n=>({nd:n.noi_dung||'Thực hiện nhiệm vụ theo văn bản', han:n.han||null, nb:n.han_noi_bo||null}));
    if(!ls.length&&(v.han||(v.viec_phai_lam||[]).length||(v.noi_dung_bao_cao||[]).length))
      ls=[{nd:(v.viec_phai_lam||[])[0]||((v.noi_dung_bao_cao||[])[0]&&('Báo cáo: '+v.noi_dung_bao_cao[0].noi_dung))||('Tham mưu xử lý văn bản: '+(v.trich_yeu||soKH(v))), han:v.han||null, nb:v.han_noi_bo||null, chung:true}];
    ls.forEach((n,k)=>{
      let nb=n.nb, nbTinh=false; if(!nb&&n.han&&v.han_noi_bo&&n.han===v.han) nb=v.han_noi_bo; if(!nb&&n.han){ nb=luiNgayLam(n.han,2); if(nb<(v.ngay_nhan||'')) nb=n.han; nbTinh=true; }
      if(!xong&&n.han&&n.han<hom) return;   // đã qua hạn: không đưa vào danh sách việc phải làm
      const t=ttHan(n.han,xong,hom);
      out.push({id:v._i+'.'+k, v, nd:n.nd, han:n.han, nb, nbTinh, chung:!!n.chung, xong, deBiet, t, ma:v._ma, dv:v._dv, xn:!!v.chu_tri_da_xac_nhan, khan:v._khan, khanCao:laKhanCao(v),
        quaNB:!xong&&nb&&nb<hom&&(!n.han||n.han>=hom)});
    });
  }
  out.forEach(t=>t.diem=diemUuTien(t,hom));
  return out;
}
function dsHop(DS){ return DS.filter(v=>v._hop).map(v=>({v, ngay:v._hop.ngay, gio:v._hop.gio, dd:v._hop.dd, ct:v._hop.ct, tp:v._hop.tp, ma:v._ma, dv:v._dv})).sort((a,b)=>(a.ngay+(a.gio||''))<(b.ngay+(b.gio||''))?-1:1); }
function diemUuTien(t,hom){
  if(t.xong) return 0; let d=0; const c=t.t.c;
  if(t.t.ma==='qua-han') d=100+Math.min(60,-c*3); else if(t.t.ma==='hom-nay') d=92; else if(t.t.ma==='s1-3') d=84-c*4; else if(t.t.ma==='tuan') d=55-c; else if(t.t.ma==='xa') d=25; else d=12;
  if(t.quaNB) d+=8; if(t.nb===hom) d+=10; if(t.khanCao) d+=18; else if(t.khan) d+=8; if(t.deBiet) d-=20; if(!t.ma||/^X:chua/.test(t.ma)) d+=4;
  return Math.max(1,d);
}

/* ---------- gợi ý thực hiện cho một việc ---------- */
function goiY(t,hom){
  hom=hom||homNay(); const v=t.v, a=[];
  if(t.xong) return ['Đã hoàn thành theo Sổ theo dõi.'];
  if(t.t.ma==='qua-han') a.push('⛔ Đã quá hạn '+(-t.t.c)+' ngày: khẩn trương hoàn thành, báo cáo lãnh đạo lý do hoặc xin gia hạn.');
  else if(t.t.ma==='hom-nay') a.push('🟠 Hạn chính thức hôm nay: hoàn thành, trình ký và gửi trong ngày.');
  else if(t.quaNB) a.push('🟡 Đã qua hạn nội bộ ('+dm(t.nb)+'): trình lãnh đạo ngay để kịp hạn '+dm(t.han)+'.');
  else if(t.nb===hom) a.push('🟡 Hôm nay là hạn nội bộ: hoàn thiện kết quả, trình lãnh đạo duyệt.');
  if(t.khanCao) a.push('⚡ Văn bản '+(v.do_khan||'khẩn')+': ưu tiên xử lý ngay trong ngày.');
  (v.viec_phai_lam||[]).slice(0,4).forEach(x=>{ if(x&&x!==t.nd) a.push('• '+x); });
  (v.noi_dung_bao_cao||[]).slice(0,3).forEach(b=>a.push('📝 Báo cáo: '+(b.noi_dung||'')+(b.gui_ai?' – gửi '+b.gui_ai:'')+(b.hinh_thuc?' ('+b.hinh_thuc+')':'')));
  if((v.phoi_hop||[]).length) a.push('🤝 Phối hợp: '+v.phoi_hop.join('; ')+'.');
  if(t.han&&t.t.ma!=='qua-han'&&t.t.ma!=='hom-nay'){
    const bd=ngayBatDau(t,hom);
    a.push('🗓 Triển khai từ '+(bd===hom?'hôm nay':thu(bd)+' '+dm(bd))+'; trình lãnh đạo trước '+thu(t.nb)+' '+dm(t.nb)+(t.nbTinh?' (tính lùi 2 ngày làm việc)':' (hạn nội bộ)')+'; gửi trước '+thu(t.han)+' '+dm(t.han)+'.');
  } else if(!t.han&&!t.deBiet) a.push('🗓 Văn bản không nêu hạn: chủ động lên kế hoạch, báo cáo lãnh đạo khi có kết quả.');
  if(!t.xn) a.push(t.ma&&!/^X:chua/.test(t.ma)?'ℹ Đơn vị chủ trì là dự kiến – chờ Văn phòng xác nhận trên Sổ theo dõi.':'ℹ Chưa phân đơn vị chủ trì – đề nghị Văn phòng trình lãnh đạo phân công.');
  if(v.can_ra_soat) a.push('⚠ Thông tin đang được rà soát – đối chiếu tệp gốc trước khi thực hiện.');
  if(t.deBiet) a.push('📁 Văn bản chủ yếu để biết – nghiên cứu, phổ biến trong đơn vị.');
  return a;
}
function ngayBatDau(t,hom){
  if(!t.nb) return hom;
  let bd=luiNgayLam(t.nb,t.khan?1:3); if(t.v.ngay_nhan&&soNgay(hom,t.v.ngay_nhan)<=1) bd=hom; return bd<hom?hom:bd;
}
/* ---------- lịch việc theo ngày (mốc: triển khai, hạn nội bộ, hạn chính thức, họp) ---------- */
function lichViec(tasks,hops,hom,tu,n){
  hom=hom||homNay(); tu=tu||hom; n=n||7; const den=congNgay(tu,n-1);
  const ngay=Array.from({length:n},(_,i)=>congNgay(tu,i)); const theo={}; ngay.forEach(d=>theo[d]=[]);
  const them=(d,o)=>{ if(theo[d]) theo[d].push(o); };
  for(const t of tasks){ if(t.xong||t.deBiet&&!t.han) continue;
    if(t.t.ma==='qua-han'){ them(hom,{kieu:'qua', t, uu:200+t.diem, text:'Quá hạn '+(-t.t.c)+' ngày – hoàn thành ngay'}); continue; }
    if(t.han) them(t.han,{kieu:'han', t, uu:150+t.diem, text:'Hạn chính thức – gửi kết quả'+((t.v.noi_dung_bao_cao||[])[0]&&t.v.noi_dung_bao_cao[0].gui_ai?' cho '+t.v.noi_dung_bao_cao[0].gui_ai:'')});
    if(t.nb&&t.nb!==t.han&&t.nb>=hom) them(t.nb,{kieu:'nb', t, uu:120+t.diem, text:'Hạn nội bộ – trình lãnh đạo duyệt'});
    else if(t.quaNB) them(hom,{kieu:'nb', t, uu:130+t.diem, text:'Đã qua hạn nội bộ – trình ngay'});
    const bd=ngayBatDau(t,hom); if(bd>=tu&&bd<=den&&bd!==t.nb&&bd!==t.han) them(bd,{kieu:'bd', t, uu:60+t.diem, text:bd===hom&&t.v.ngay_nhan&&soNgay(hom,t.v.ngay_nhan)<=1?'Văn bản mới – nghiên cứu, phân công cán bộ':'Bắt đầu triển khai, dự thảo kết quả'});
    if(!t.han&&t.v.ngay_nhan===hom) them(hom,{kieu:'bd', t, uu:40+t.diem, text:'Văn bản mới – nghiên cứu, lên kế hoạch'});
  }
  for(const h of hops||[]){ if(h.ngay>=tu&&h.ngay<=den) them(h.ngay,{kieu:'hop', h, uu:140, text:'Họp'+(h.gio?' '+h.gio:'')+(h.dd?' tại '+h.dd:'')});
    const tr=ngayLamTruoc(h.ngay); if(tr>=hom&&tr>=tu&&tr<=den) them(tr,{kieu:'cbhop', h, uu:70, text:'Chuẩn bị tài liệu, cử thành phần họp '+thu(h.ngay)+' '+dm(h.ngay)}); }
  return ngay.map(d=>({ngay:d, ds:theo[d].sort((a,b)=>b.uu-a.uu)}));
}

/* ---------- thống kê theo đơn vị chủ trì ---------- */
function tenKhoa(k,dv){ if(!k||k==='X:chua-phan') return 'Chưa phân đơn vị'; if(TEN_DV[k]) return TEN_DV[k]; return dv||k.replace(/^X:/,''); }
function thongKeDV(tasks,hops,hom){
  hom=hom||homNay(); const tuanDen=cuoiTuan(hom); const m={};
  const lay=(k,dv)=>m[k]=m[k]||{ma:k, ten:tenKhoa(k,dv), dv:dv||'', tong:0, dang:0, xong:0, qua:0, con:0, hom:0, s3:0, tuan:0, coHan:0, dungHan:0, khan:0, chuaXN:0, hop:0, nbQua:0, diem:0, vb:new Set()};
  for(const t of tasks){ const o=lay(t.ma||'X:chua-phan',t.dv); o.tong++; o.vb.add(t.v._i);
    if(t.xong) o.xong++; else { o.dang++; o.diem+=t.diem; }
    if(t.han){ o.coHan++; if(t.t.ma!=='qua-han') o.dungHan++; }
    if(t.t.ma==='qua-han') o.qua++; else if(t.t.ma==='hom-nay') o.hom++; else if(t.t.ma==='s1-3') o.s3++;
    if(!t.xong&&t.han&&t.han>=hom&&t.han<=tuanDen) o.tuan++;
    if(!t.xong&&t.han&&t.han>=hom) o.con++;
    if(!t.xong&&t.khan&&t.han) o.khan++; if(!t.xn) o.chuaXN++; if(t.quaNB) o.nbQua++; }
  for(const h of hops||[]){ if(h.ngay<hom) continue; const o=lay(h.ma||'X:chua-phan',h.dv); o.hop++; }
  return Object.values(m).map(o=>{ o.soVB=o.vb.size; delete o.vb; o.tlDung=o.coHan?o.dungHan/o.coHan:null;
    o.muc=o.qua>0?'bad':(o.hom+o.s3+o.nbQua)>0?'warn':o.dang>0?'info':'good'; return o; })
    .sort((a,b)=>(a.ma==='X:chua-phan')-(b.ma==='X:chua-phan')||(b.hom+b.s3)-(a.hom+a.s3)||b.con-a.con||b.dang-a.dang);
}

/* ---------- nhận định nhanh cho lãnh đạo ---------- */
function nhanDinh(DS,tasks,hops,hom){
  hom=hom||homNay(); const out=[]; const mai=congNgay(hom,1);
  const tk=thongKeDV(tasks,hops,hom); const mo=tasks.filter(t=>!t.xong);
  const qua=mo.filter(t=>t.t.ma==='qua-han'), hn=mo.filter(t=>t.t.ma==='hom-nay'), s3=mo.filter(t=>t.t.ma==='s1-3');
  if(qua.length){ const dvq=tk.filter(o=>o.qua).slice(0,4).map(o=>o.ten+' ('+o.qua+')').join(', ');
    out.push({lv:'bad', t:'<b>'+qua.length+' nhiệm vụ đã quá hạn</b>'+(dvq?' – tập trung ở: '+esc(dvq):'')+'. Đề nghị lãnh đạo đôn đốc, yêu cầu báo cáo lý do và thời gian hoàn thành.'}); }
  if(hn.length) out.push({lv:'warn', t:'<b>'+hn.length+' nhiệm vụ đến hạn hôm nay</b> – kiểm tra tiến độ trình ký trước 16h00.'});
  if(s3.length) out.push({lv:'warn', t:'<b>'+s3.length+' nhiệm vụ đến hạn trong 1–3 ngày tới</b> – các đơn vị cần trình lãnh đạo theo hạn nội bộ.'});
  const nbHom=mo.filter(t=>t.nb===hom&&t.t.ma!=='hom-nay'&&t.t.ma!=='qua-han').length; if(nbHom) out.push({lv:'info', t:'<b>'+nbHom+' nhiệm vụ có hạn nội bộ hôm nay</b> – lãnh đạo dự kiến nhận dự thảo để duyệt.'});
  const khan=mo.filter(t=>t.khanCao&&t.han).length; if(khan) out.push({lv:'bad', t:'<b>'+khan+' nhiệm vụ thượng khẩn / hỏa tốc</b> chưa hoàn thành – ưu tiên xử lý ngay.'});
  const hopMai=(hops||[]).filter(h=>h.ngay===hom||h.ngay===mai); if(hopMai.length) out.push({lv:'info', t:'<b>'+hopMai.length+' cuộc họp hôm nay và ngày mai</b> – kiểm tra thành phần dự, tài liệu chuẩn bị.'});
  const chuaPhan=DS.filter(v=>!v.mat&&!v.don_vi_chu_tri&&v.trang_thai!=='Chỉ để biết'&&v.trang_thai!=='Hoàn thành').length; if(chuaPhan) out.push({lv:'warn', t:'<b>'+chuaPhan+' văn bản chưa phân đơn vị chủ trì</b> – Văn phòng trình lãnh đạo phân công trong ngày.'});
  const chuaXN=DS.filter(v=>!v.mat&&v.don_vi_chu_tri&&!v.chu_tri_da_xac_nhan&&v.trang_thai!=='Hoàn thành').length; if(chuaXN) out.push({lv:'info', t:'<b>'+chuaXN+' văn bản có đơn vị chủ trì dự kiến</b>, chưa xác nhận trên Sổ theo dõi.'});
  const nhan=DS.filter(v=>v.ngay_nhan===hom).length; if(nhan) out.push({lv:'info', t:'Hôm nay nhận <b>'+nhan+' văn bản</b>'+(DS.filter(v=>v.ngay_nhan===hom&&v._khan).length?', trong đó '+DS.filter(v=>v.ngay_nhan===hom&&v._khan).length+' văn bản khẩn':'')+'.'});
  // ngày dồn nhiều hạn trong 7 ngày tới
  const dem={}; mo.forEach(t=>{ if(t.han&&t.han>hom&&soNgay(t.han,hom)<=7) dem[t.han]=(dem[t.han]||0)+1; });
  const dinh=Object.entries(dem).sort((a,b)=>b[1]-a[1])[0]; if(dinh&&dinh[1]>=3) out.push({lv:'info', t:'Hạn dồn nhiều vào <b>'+thu(dinh[0])+' '+dmy(dinh[0])+'</b> ('+dinh[1]+' nhiệm vụ) – nên nhắc các đơn vị chủ động hoàn thành sớm.'});
  const tai=tk.filter(o=>o.ma!=='X:chua-phan'&&o.con>0).sort((a,b)=>b.con-a.con)[0]; if(tai&&tai.con>=5) out.push({lv:'info', t:'Đơn vị nhiều việc có hạn nhất: <b>'+esc(tai.ten)+'</b> – '+tai.con+' nhiệm vụ còn hạn phải làm.'});
  if(!out.length) out.push({lv:'good', t:'Không có nhiệm vụ đến hạn gấp. Tiếp tục theo dõi theo kế hoạch.'});
  return out;
}

/* ---------- BÁO CÁO NHANH ---------- */
const MAU_LOP={bad:'#d92d20',cam:'#c2410c',warn:'#b45309',good:'#15803d',xanh:'#0e7490',vien:'#5d6b80',info:'#1d5bd8'};
const tagIn=t=>'<span style="color:'+(MAU_LOP[t.lop]||'#333')+';font-weight:700">'+esc(t.nhan||'')+'</span>';
const LOAI_BC={
  tonghop:'Báo cáo tổng hợp điều hành văn bản đến',
  giaoviec:'Phiếu theo dõi, đôn đốc nhiệm vụ',
  ngay:'Báo cáo công việc trong ngày',
  tuan:'Kế hoạch công việc trong tuần',
  theodv:'Danh sách nhiệm vụ có hạn theo đơn vị chủ trì'
};
/* opts: {loai, ky:{tu,den,ten}, dv:''|khóa đơn vị|'*' (mỗi đơn vị một phiếu), DS, hom, nguoiLap, capNhat} → {html, text, csv:[[...]]} */
function baoCao(opts){
  const hom=opts.hom||homNay(), ky=opts.ky||kyBaoCao('tuan',hom), DS=opts.DS||[], loai=opts.loai||'tonghop';
  const tasks=opts.tasks||dsViec(DS,hom), hops=opts.hops||dsHop(DS);
  const trong=d=>d&&d>=ky.tu&&d<=ky.den;
  const tk=thongKeDV(tasks,hops,hom);
  let dvs=[null];
  if(opts.dv==='*') dvs=tk.filter(o=>o.dang>0||o.hop>0).map(o=>o.ma);
  else if(opts.dv) dvs=[opts.dv];
  const phan=[], text=[], csv=[['Đơn vị chủ trì','Số ký hiệu','Số đến','Nơi gửi','Ngày nhận','Trích yếu','Nhiệm vụ','Hạn nội bộ','Hạn chính thức','Tình trạng','Gợi ý thực hiện']];
  dvs.forEach((dv,ix)=>{ const r=mucBaoCao({loai,ky,dv,DS,tasks,hops,hom,trong,tk,opts}); phan.push((ix?'<div style="page-break-before:always;break-before:page"></div>':'')+r.html); text.push(r.text); r.csv.forEach(x=>csv.push(x)); });
  return {html:phan.join(''), text:text.join('\n\n────────────\n\n'), csv, ten:LOAI_BC[loai]||'Báo cáo'};
}
function dauVanBan(tieu,phu,hom,kinhGui){
  return '<table style="width:100%;border:0;margin-bottom:6px"><tr><td style="border:0;width:45%;text-align:center;vertical-align:top;font-size:12.5pt">CỤC THUẾ<br><b>THUẾ THÀNH PHỐ BẮC NINH</b><div style="width:90px;border-top:1px solid #000;margin:3px auto 0"></div></td>'+
    '<td style="border:0;text-align:center;vertical-align:top;font-size:12.5pt"><b>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</b><br><b>Độc lập – Tự do – Hạnh phúc</b><div style="width:170px;border-top:1px solid #000;margin:3px auto 0"></div><i style="display:block;margin-top:6px">Bắc Ninh, ngày '+hom.slice(8)+' tháng '+hom.slice(5,7)+' năm '+hom.slice(0,4)+'</i></td></tr></table>'+
    '<h1 style="text-align:center;font-size:15pt;margin:14px 0 2px;text-transform:uppercase">'+esc(tieu)+'</h1><p style="text-align:center;margin:0 0 10px;font-style:italic">'+esc(phu)+'</p>'+
    (kinhGui?'<p style="text-align:center;margin:0 0 12px">Kính gửi: <b>'+esc(kinhGui)+'</b></p>':'');
}
const H2=t=>'<h2 style="font-size:13pt;margin:14px 0 6px;text-transform:uppercase">'+t+'</h2>';
const TH='style="border:1px solid #555;padding:4px 6px;background:#e8eef8;font-size:10.5pt"', TD='style="border:1px solid #555;padding:4px 6px;vertical-align:top;font-size:10.5pt"', TDDO='style="border:1px solid #555;padding:4px 6px;vertical-align:top;font-size:10.5pt;color:#d92d20;font-weight:700"';
function bangViec(ds,hom,coDV,coGoiY){
  if(!ds.length) return '<p style="margin:4px 0 8px;font-style:italic">Không có.</p>';
  return '<table style="border-collapse:collapse;width:100%;margin:4px 0 10px"><thead><tr><th '+TH+'>STT</th>'+(coDV?'<th '+TH+'>Đơn vị chủ trì</th>':'')+'<th '+TH+'>Văn bản</th><th '+TH+'>Nội dung nhiệm vụ'+(coGoiY?' và gợi ý thực hiện':'')+'</th><th '+TH+'>Hạn nội bộ</th><th '+TH+'>Hạn chính thức</th><th '+TH+'>Tình trạng</th></tr></thead><tbody>'+
    ds.map((t,i)=>'<tr><td '+TD+' align="center">'+(i+1)+'</td>'+(coDV?'<td '+TD+'>'+esc(tenKhoa(t.ma,t.dv))+(t.xn?'':' <i>(dự kiến)</i>')+'</td>':'')+
      '<td '+TD+'><b>'+esc(soKH(t.v))+'</b><br>'+esc(t.v.noi_gui||'')+'<br><i>'+esc(t.v.trich_yeu||'')+'</i>'+(t.v.do_khan?'<br><b style="color:#7c3aed">'+esc(t.v.do_khan)+'</b>':'')+'</td>'+
      '<td '+TD+'><b>'+esc(t.nd)+'</b>'+(coGoiY?'<div style="margin-top:3px;font-size:10pt">'+goiY(t,hom).map(esc).join('<br>')+'</div>':'')+'</td>'+
      '<td '+TD+' align="center">'+(t.nb?dmy(t.nb)+(t.nbTinh?'<br><i style="font-size:9pt">(tính lùi)</i>':''):'–')+'</td><td '+TD+' align="center"><b>'+(t.han?dmy(t.han):'–')+'</b></td><td '+TD+' align="center">'+tagIn(t.t)+'</td></tr>').join('')+'</tbody></table>';
}
/* Danh sách nhiệm vụ có hạn (còn hạn) nhóm theo đơn vị chủ trì – mỗi đơn vị một bảng, xếp theo hạn gần nhất */
function bangTheoDV(ds,hom,dv,tk){
  const g={}; ds.forEach(t=>{ const k=t.ma||'X:chua-phan'; (g[k]=g[k]||[]).push(t); });
  const thuTu=(tk||[]).map(o=>o.ma); const ks=Object.keys(g).sort((a,b)=>(a==='X:chua-phan')-(b==='X:chua-phan')||(thuTu.indexOf(a)<0?999:thuTu.indexOf(a))-(thuTu.indexOf(b)<0?999:thuTu.indexOf(b)));
  const conNgay=t=>{ const c=soNgay(t.han,hom); return c===0?'Hôm nay':'Còn '+c+' ngày'; };
  let html=H2((dv?'':'Tổng hợp: ')+ds.length+' nhiệm vụ còn hạn phải làm'+(dv?'':' của '+ks.length+' đơn vị'))+(ds.length?'':'<p style="margin:4px 0 8px;font-style:italic">Không có nhiệm vụ còn hạn.</p>');
  const text=['', 'NHIỆM VỤ CÒN HẠN PHẢI LÀM THEO ĐƠN VỊ CHỦ TRÌ ('+ds.length+'):'], csv=[];
  ks.forEach((k,ki)=>{ const a=g[k].slice().sort((x,y)=>x.han<y.han?-1:x.han>y.han?1:y.diem-x.diem); const ten=tenKhoa(k,a[0].dv);
    html+='<h3 style="font-size:12.5pt;margin:12px 0 4px">'+(ki+1)+'. '+esc(ten)+' <span style="font-weight:400">– '+a.length+' nhiệm vụ'+(a.some(t=>!t.xn)?' (đơn vị chủ trì có văn bản là dự kiến)':'')+'</span></h3>'+
      '<table style="border-collapse:collapse;width:100%;margin:2px 0 8px"><thead><tr><th '+TH+'>STT</th><th '+TH+'>Văn bản</th><th '+TH+'>Nhiệm vụ / nội dung phải báo cáo</th><th '+TH+'>Hạn nội bộ</th><th '+TH+'>Hạn chính thức</th><th '+TH+'>Còn lại</th></tr></thead><tbody>'+
      a.map((t,i)=>{ const bc=(t.v.noi_dung_bao_cao||[]).map(b=>'Báo cáo: '+(b.noi_dung||'')+(b.gui_ai?' – gửi '+b.gui_ai:'')+(b.hinh_thuc?' ('+b.hinh_thuc+')':''));
        return '<tr><td '+TD+' align="center">'+(i+1)+'</td><td '+TD+'><b>'+esc(soKH(t.v))+'</b><br>'+esc(t.v.noi_gui||'')+'<br><i>'+esc(t.v.trich_yeu||'')+'</i></td><td '+TD+'><b>'+esc(t.nd)+'</b>'+(bc.length?'<div style="margin-top:3px;font-size:10pt">'+bc.map(esc).join('<br>')+'</div>':'')+'</td>'+
          '<td '+TD+' align="center">'+(t.nb?dmy(t.nb):'–')+'</td><td '+TD+' align="center"><b>'+dmy(t.han)+'</b></td><td '+TD+' align="center">'+tagIn(t.t)+'</td></tr>'; }).join('')+'</tbody></table>';
    text.push(''); text.push((ki+1)+'. '+ten+' ('+a.length+'):'); a.forEach((t,i)=>text.push('  '+(i+1)+') '+soKH(t.v)+' – '+t.nd+' – hạn '+dmy(t.han)+' ('+conNgay(t)+')'));
    a.forEach(t=>csv.push([ten,t.v.so_ky_hieu||'',t.v.so_den||'',t.v.noi_gui||'',dmy(t.v.ngay_nhan),t.v.trich_yeu||'',t.nd,t.nb?dmy(t.nb):'',dmy(t.han),conNgay(t),(t.v.noi_dung_bao_cao||[]).map(b=>b.noi_dung).join(' | ')]));
  });
  return {html,text,csv};
}
function bangHop(ds,coNgay){
  if(!ds.length) return '<p style="margin:4px 0 8px;font-style:italic">Không có cuộc họp.</p>';
  return '<table style="border-collapse:collapse;width:100%;margin:4px 0 10px"><thead><tr><th '+TH+'>Thời gian</th><th '+TH+'>Nội dung</th>'+(coNgay?'<th '+TH+'>Ngày văn bản</th><th '+TH+'>Ngày đến cơ quan thuế</th>':'')+'<th '+TH+'>Địa điểm</th><th '+TH+'>Chủ trì / thành phần</th><th '+TH+'>Đơn vị chuẩn bị</th></tr></thead><tbody>'+
    ds.map(h=>'<tr><td '+TD+' align="center"><b>'+(h.gio||'')+'</b><br>'+thu(h.ngay)+' '+dmy(h.ngay)+'</td><td '+TD+'><b>'+esc(soKH(h.v))+'</b> – '+esc(h.v.trich_yeu||'')+(coNgay?oLap(h.v):'')+'</td>'+(coNgay?'<td '+TD+' align="center">'+oNgay(h.v.ngay_van_ban)+'</td><td '+TD+' align="center">'+oNgay(h.v.ngay_nhan)+'</td>':'')+'<td '+TD+'>'+esc(h.dd||'')+'</td><td '+TD+'>'+esc([h.ct&&'Chủ trì: '+h.ct,h.tp].filter(Boolean).join('; '))+'</td><td '+TD+'>'+esc(tenKhoa(h.ma,h.dv))+'</td></tr>').join('')+'</tbody></table>';
}
function bangLich(lich,hom,coDV){
  return '<table style="border-collapse:collapse;width:100%;margin:4px 0 10px"><thead><tr><th '+TH+' style="width:16%">Ngày</th><th '+TH+'>Việc phải làm</th></tr></thead><tbody>'+
    lich.map(d=>'<tr><td '+TD+'><b>'+thu(d.ngay)+'</b><br>'+dmy(d.ngay)+(d.ngay===hom?'<br><b style="color:#c2410c">HÔM NAY</b>':'')+'</td><td '+TD+'>'+(d.ds.length?d.ds.map(x=>{ const v=x.t?x.t.v:x.h.v;
      return '• <b>'+esc(x.text)+'</b>: '+esc(soKH(v))+' – '+esc(x.t?x.t.nd:(v.trich_yeu||''))+(coDV?' <i>['+esc(tenKhoa(x.t?x.t.ma:x.h.ma,x.t?x.t.dv:x.h.dv))+']</i>':''); }).join('<br>'):'<i>Không có việc theo hạn – tiếp tục các nhiệm vụ đang thực hiện.</i>')+'</td></tr>').join('')+'</tbody></table>';
}
function mucBaoCao(o){
  const {loai,ky,dv,DS,hom,trong,opts}=o; const coDV=!dv;
  const tasks=dv?o.tasks.filter(t=>(t.ma||'X:chua-phan')===dv):o.tasks, hops=dv?o.hops.filter(h=>(h.ma||'X:chua-phan')===dv):o.hops;
  const tenDV=dv?tenKhoa(dv,(tasks[0]||hops[0]||{}).dv):'';
  const mo=tasks.filter(t=>!t.xong).sort((a,b)=>b.diem-a.diem);
  const qua=mo.filter(t=>t.t.ma==='qua-han'), denHan=mo.filter(t=>t.t.ma!=='qua-han'&&(trong(t.han)||trong(t.nb))).sort((a,b)=>(a.nb||a.han||'9')<(b.nb||b.han||'9')?-1:1);
  const khongHan=mo.filter(t=>!t.han&&!t.deBiet), hopKy=hops.filter(h=>trong(h.ngay));
  const vbKy=DS.filter(v=>trong(v.ngay_nhan)&&(!dv||(v._ma||'X:chua-phan')===dv));
  const sau=mo.filter(t=>t.han&&t.han>ky.den&&t.t.ma!=='qua-han');
  let h='', tx=[]; const csv=[];
  const tieu=(LOAI_BC[loai]||'Báo cáo')+(dv?'':'');
  const lichTu=loai==='ngay'?ky.tu:(ky.tu<hom&&ky.den>=hom?hom:ky.tu), lichN=Math.max(1,Math.min(14,soNgay(ky.den,lichTu)+1));
  h+=dauVanBan(tieu, (loai==='theodv'?'Các nhiệm vụ còn hạn tính từ ngày '+dmy(hom):ky.ten)+(opts.capNhat?' · số liệu cập nhật '+opts.capNhat:''), hom, dv?tenDV:(loai==='tonghop'?'Lãnh đạo Thuế thành phố':''));
  tx.push((LOAI_BC[loai]||'Báo cáo').toUpperCase()); tx.push(ky.ten+(dv?' – '+tenDV:'')); tx.push('');
  // I. Tình hình chung
  const conHan=mo.filter(t=>t.han&&t.han>=hom);
  const tom=[ 'Văn bản nhận trong kỳ: <b>'+vbKy.length+'</b>', 'Nhiệm vụ đang xử lý: <b>'+mo.length+'</b>', 'Còn hạn phải làm: <b>'+conHan.length+'</b>',
    'Đến hạn trong kỳ: <b>'+denHan.length+'</b>', 'Cuộc họp trong kỳ: <b>'+hopKy.length+'</b>' ];
  if(loai!=='theodv'){ h+=H2('I. Tình hình chung')+'<p style="margin:0 0 6px">'+tom.join(' · ')+'.</p>';
  tx.push('I. TÌNH HÌNH CHUNG: '+tom.map(s=>s.replace(/<[^>]+>/g,'')).join('; ')+'.'); }
  let so=1; const La=['II','III','IV','V','VI','VII','VIII'];
  const muc=(t)=>H2(La[so++ -1]+'. '+t);
  if(loai==='tonghop'&&!dv){
    const nd=nhanDinh(DS,tasks,hops,hom);
    h+=muc('Nhận định và đề xuất chỉ đạo')+'<ul style="margin:0 0 8px 18px;padding:0">'+nd.map(x=>'<li style="margin:2px 0">'+x.t+'</li>').join('')+'</ul>';
    tx.push(''); tx.push('NHẬN ĐỊNH, ĐỀ XUẤT:'); nd.forEach(x=>tx.push('- '+x.t.replace(/<[^>]+>/g,'')));
    const tk=o.tk.filter(x=>x.tong);
    h+=muc('Tổng hợp theo đơn vị chủ trì')+'<table style="border-collapse:collapse;width:100%;margin:4px 0 10px"><thead><tr><th '+TH+'>Đơn vị chủ trì</th><th '+TH+'>Đang xử lý</th><th '+TH+'>Còn hạn phải làm</th><th '+TH+'>Hạn hôm nay</th><th '+TH+'>Hạn 1–3 ngày</th><th '+TH+'>Hạn trong tuần</th><th '+TH+'>Họp sắp tới</th><th '+TH+'>Đã hoàn thành</th></tr></thead><tbody>'+
      tk.map(x=>'<tr><td '+TD+'><b>'+esc(x.ten)+'</b></td>'+[x.dang,x.con,x.hom,x.s3,x.tuan,x.hop,x.xong].map(n=>'<td '+TD+' align="center">'+(n||'–')+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
    tx.push(''); tx.push('THEO ĐƠN VỊ CHỦ TRÌ:'); tk.forEach(x=>tx.push('- '+x.ten+': đang xử lý '+x.dang+(x.con?', còn hạn '+x.con:'')+(x.hom+x.s3?', hạn ≤3 ngày '+(x.hom+x.s3):'')+(x.hop?', họp '+x.hop:'')));
  }
  if(loai==='theodv'){ const r=bangTheoDV(conHan,hom,dv,o.tk); h+=r.html; tx.push(...r.text); r.csv.forEach(x=>csv.push(x)); }
  if(loai!=='tuan'&&loai!=='theodv'){
    h+=muc('Nhiệm vụ đến hạn trong kỳ')+bangViec(denHan,hom,coDV,loai==='giaoviec'||loai==='ngay');
    tx.push(''); tx.push('ĐẾN HẠN TRONG KỲ ('+denHan.length+'):'); denHan.forEach((t,i)=>tx.push((i+1)+'. '+soKH(t.v)+' – '+t.nd+' – hạn nội bộ '+(t.nb?dmy(t.nb):'–')+', hạn '+(t.han?dmy(t.han):'–')+(coDV?' – '+tenKhoa(t.ma,t.dv):'')));
  }
  if(loai==='giaoviec'||loai==='tuan'||loai==='ngay'){
    const lich=lichViec(tasks,hops,hom,lichTu,lichN);
    h+=muc(loai==='ngay'?'Việc phải làm theo ngày':'Lịch công việc theo ngày (gợi ý)')+bangLich(lich,hom,coDV);
    tx.push(''); tx.push('LỊCH CÔNG VIỆC:'); lich.forEach(d=>{ tx.push(thu(d.ngay)+' '+dmy(d.ngay)+':'); if(!d.ds.length) tx.push('  (không có việc theo hạn)'); d.ds.forEach(x=>{ const v=x.t?x.t.v:x.h.v; tx.push('  - '+x.text+': '+soKH(v)+' – '+(x.t?x.t.nd:(v.trich_yeu||''))+(coDV?' ['+tenKhoa(x.t?x.t.ma:x.h.ma,x.t?x.t.dv:x.h.dv)+']':'')); }); });
  }
  if(loai==='tuan'){ h+=muc('Nhiệm vụ cần thực hiện trong tuần (chi tiết)')+bangViec([...qua,...denHan],hom,coDV,true); }
  if(loai!=='theodv'){ h+=muc('Lịch họp trong kỳ')+bangHop(hopKy);
  tx.push(''); tx.push('LỊCH HỌP ('+hopKy.length+'):'); hopKy.forEach(x=>tx.push('- '+(x.gio||'')+' '+thu(x.ngay)+' '+dmy(x.ngay)+(x.dd?' tại '+x.dd:'')+': '+(x.v.trich_yeu||soKH(x.v)))); }
  if(loai==='giaoviec'&&(sau.length||khongHan.length)){ h+=muc('Nhiệm vụ đang theo dõi (hạn sau kỳ hoặc không nêu hạn)')+bangViec([...sau,...khongHan].slice(0,40),hom,coDV,false); }
  if(loai==='tonghop'||loai==='ngay'){
    h+=muc('Văn bản nhận trong kỳ')+(vbKy.length?'<table style="border-collapse:collapse;width:100%;margin:4px 0 10px"><thead><tr><th '+TH+'>STT</th><th '+TH+'>Ngày nhận</th><th '+TH+'>Số ký hiệu – Nơi gửi</th><th '+TH+'>Trích yếu</th><th '+TH+'>Đơn vị chủ trì</th><th '+TH+'>Hạn</th></tr></thead><tbody>'+
      vbKy.slice().sort((a,b)=>a.ngay_nhan<b.ngay_nhan?1:-1).slice(0,120).map((v,i)=>'<tr><td '+TD+' align="center">'+(i+1)+'</td><td '+TD+' align="center">'+dm(v.ngay_nhan)+'</td><td '+TD+'><b>'+esc(soKH(v))+'</b><br>'+esc(v.noi_gui||'')+'</td><td '+TD+'>'+(v.mat?'<i>'+esc(v.nhan||'Văn bản mật')+'</i>':esc(v.trich_yeu||''))+'</td><td '+TD+'>'+(v.mat?'':esc(v.don_vi_chu_tri||'Chưa phân')+(v.don_vi_chu_tri&&!v.chu_tri_da_xac_nhan?' <i>(dự kiến)</i>':''))+'</td><td '+TD+' align="center">'+(v._han?dmy(v._han):'–')+'</td></tr>').join('')+'</tbody></table>'+(vbKy.length>120?'<p><i>… và '+(vbKy.length-120)+' văn bản khác.</i></p>':''):'<p style="margin:4px 0 8px;font-style:italic">Không có.</p>');
  }
  if(loai==='giaoviec'||loai==='theodv') h+='<p style="margin:12px 0 0">Đề nghị '+(dv?'<b>'+esc(tenDV)+'</b>':'các đơn vị chủ trì')+' chủ động triển khai các nhiệm vụ trên, trình lãnh đạo theo hạn nội bộ và báo cáo kết quả về Văn phòng đúng hạn. Trường hợp không kịp hạn, báo cáo lãnh đạo trước hạn ít nhất 01 ngày làm việc.</p>';
  h+='<table style="width:100%;border:0;margin-top:18px"><tr><td style="border:0;vertical-align:top;font-size:10.5pt;width:50%"><b><i>Nơi nhận:</i></b><br>- '+(dv?esc(tenDV):'Lãnh đạo Thuế thành phố')+';<br>- Lưu: VP.</td><td style="border:0;text-align:center;vertical-align:top"><b>'+(opts.nguoiLap?esc(opts.nguoiLap):'NGƯỜI LẬP')+'</b><br><br><br><br><i style="font-size:10pt">(Lập tự động từ trang Văn bản đến, '+dmy(hom)+')</i></td></tr></table>';
  if(loai!=='theodv') [...qua,...denHan,...(loai==='giaoviec'?[...sau,...khongHan]:[])].forEach(t=>csv.push([tenKhoa(t.ma,t.dv),t.v.so_ky_hieu||'',t.v.so_den||'',t.v.noi_gui||'',dmy(t.v.ngay_nhan),t.v.trich_yeu||'',t.nd,t.nb?dmy(t.nb):'',t.han?dmy(t.han):'',t.t.nhan||'',goiY(t,hom).join(' | ')]));
  return {html:h, text:tx.join('\n'), csv};
}
/* Một văn bản vào sổ nhiều lần (cùng số ký hiệu, nơi gửi, ngày văn bản) → gộp thành một để báo cáo không lặp dòng.
   Giữ bản chưa hoàn thành, đã xác nhận đơn vị, nhiều nhiệm vụ nhất; ngày đến = lần đến đầu tiên; _lap = các số đến. */
function gopTrung(DS){
  const nh={}, out=[]; const chuan=s=>boDau(s).replace(/\s+/g,' ').trim();
  DS.forEach(v=>{ const so=chuan(v.so_ky_hieu); if(v.mat||!/\d/.test(so)){ out.push([v]); return; }
    const k=so+'|'+chuan(v.noi_gui), ds=nh[k]=nh[k]||[]; const g=ds.find(a=>a.every(x=>!x.ngay_van_ban||!v.ngay_van_ban||x.ngay_van_ban===v.ngay_van_ban));
    if(g) g.push(v); else { const m=[v]; ds.push(m); out.push(m); } });
  const diem=v=>(v.trang_thai==='Hoàn thành'?0:100)+(v.chu_tri_da_xac_nhan?20:0)+(v.don_vi_chu_tri?5:0)+Math.min(4,(v.nhiem_vu||[]).length)+(v.ngay_van_ban?1:0);
  return out.map(a=>{ if(a.length===1) return a[0]; const c=a.reduce((x,y)=>diem(y)>diem(x)?y:x); const nhan=a.map(x=>x.ngay_nhan).filter(Boolean).sort();
    return Object.assign({},c,{ngay_van_ban:c.ngay_van_ban||(a.find(x=>x.ngay_van_ban)||{}).ngay_van_ban||null, ngay_nhan:nhan[0]||c.ngay_nhan, _nhanCuoi:nhan[nhan.length-1]||c.ngay_nhan, _b:Math.max(...a.map(x=>x._b||0)), _lap:[...new Set(a.map(x=>x.so_den).filter(Boolean))]}); });
}
const oNgay=d=>d?dmy(d):'–';
const oLap=v=>v._lap&&v._lap.length>1?'<br><i style="font-size:9.5pt">vào sổ '+v._lap.length+' lần: số đến '+esc(v._lap.join(', '))+'</i>':'';
/* ---------- BẢN TIN THEO BUỔI: sáng (đến hết hôm trước) → 11h30 trưa (thêm việc mới buổi sáng) → 16h30 chiều (thêm việc mới buổi chiều) ----------
   Sổ theo dõi chỉ ghi NGÀY đến; giờ lấy ở ve_luc (lượt quét đầu tiên thấy văn bản, do cong-cu/ma-hoa-van-ban-den.mjs ghi). Buổi sáng/chiều tách ở 13h; Sổ được quét lúc 7h40, 10h40, 12h40, 15h40, 17h40 nên kịp cả hai mốc. */
const KY_BT={sang:{ma:'sang',i:0,ten:'Bản tin sáng',bt:'☀',buoi:'',tu:0}, trua:{ma:'trua',i:1,ten:'Bản tin trưa',bt:'🌤',buoi:'buổi sáng',tu:690}, chieu:{ma:'chieu',i:2,ten:'Bản tin chiều',bt:'🌇',buoi:'buổi chiều',tu:990}};
const gioVNcua=x=>{ const d=new Date(new Date(x).getTime()+7*36e5); return isNaN(d)?null:{ngay:d.toISOString().slice(0,10), phut:d.getUTCHours()*60+d.getUTCMinutes()}; };
function kyBanTin(luc){ const p=gioVNcua(luc||Date.now()).phut; return p>=KY_BT.chieu.tu?KY_BT.chieu:p>=KY_BT.trua.tu?KY_BT.trua:KY_BT.sang; }
function buoiVe(v,hom){ const g=v.ve_luc?gioVNcua(v.ve_luc):null, nay=g&&g.ngay===hom;   // 0: trước hôm nay; 1: về trong buổi sáng; 2: về trong buổi chiều
  if(v.ngay_nhan>=hom) return nay&&g.phut>=780?2:1;
  return !nay||g.phut<540?0:g.phut>=780?2:1; }                                          // ghi ngày hôm trước nhưng hôm nay mới vào sổ
/* ---------- BÁO CÁO SÁNG: việc lãnh đạo cần nắm trong ngày (tác vụ 6h sáng và trang Văn bản đến dùng chung) ----------
   DS = chuanBi(data,hom). opts: {capNhat, song, ky:'sang'|'trua'|'chieu' (không ghi: lấy hết), luc: giờ quét Sổ}. → {tieu, html, text, so:{...}, tom:[câu nắm nhanh], cd:[đề xuất chỉ đạo], ds:{hanNay,duyet,hop,sap,moi}} */
function baoCaoSang(DS,hom,opts){
  hom=hom||homNay(); opts=opts||{}; const K=KY_BT[opts.ky]||null;
  if(K) DS=DS.map(v=>Object.assign({},v,{_b:buoiVe(v,hom)}));
  const thay=v=>!K||K.i===2||v.ngay_nhan<hom||!v.ngay_nhan||(K.i===1&&v._b<=1), sau=K?DS.filter(v=>!thay(v)):[]; DS=gopTrung(DS.filter(thay));
  const tasks=dsViec(DS,hom), hops=dsHop(DS), mo=tasks.filter(t=>!t.xong);
  const thuHai=thuSo(hom)===1, mai=congNgay(hom,1);
  const den=thuHai?cuoiTuan(hom):(()=>{ const c=cuoiTuan(hom), b=congNgay(hom,3); return c>b?c:b; })();   // Thứ Hai: cả tuần; ngày khác: 3 ngày tới (ít nhất hết tuần)
  const truoc=ngayLamTruoc(hom);                                   // văn bản mới: từ ngày làm việc trước đến nay
  const xep=(a,b)=>(a.han||'9')<(b.han||'9')?-1:(a.han||'9')>(b.han||'9')?1:b.diem-a.diem;
  const hanNay=mo.filter(t=>t.han===hom).sort((a,b)=>b.diem-a.diem);
  const duyet=mo.filter(t=>t.han!==hom&&t.nb&&t.han&&t.han>hom&&(t.nb===hom||t.quaNB)).sort(xep);
  const sap=mo.filter(t=>t.han&&t.han>hom&&t.han<=den).sort(xep);
  const hopN=hops.filter(h=>h.ngay===hom||h.ngay===mai), hopSau=hops.filter(h=>h.ngay>mai&&h.ngay<=den);
  const moi=DS.filter(v=>v.ngay_nhan&&(v._nhanCuoi||v.ngay_nhan)>=truoc&&v.ngay_nhan<=hom).sort((a,b)=>(b._khan-a._khan)||(a.ngay_nhan<b.ngay_nhan?1:-1));
  const moiBuoi=K&&K.i?moi.filter(v=>v._b===K.i):[];
  const chuaDV=v=>!v.don_vi_chu_tri||/^\s*(chưa xác định|chưa phân|cần thư ký)/i.test(v.don_vi_chu_tri);
  const chuaPhan=DS.filter(v=>!v.mat&&chuaDV(v)&&v.trang_thai!=='Chỉ để biết'&&v.trang_thai!=='Hoàn thành'&&(v.ngay_nhan>=congNgay(hom,-14)||(v._han&&v._han>=hom)));
  const khan=mo.filter(t=>t.khan&&t.han&&t.han>=hom&&t.han<=den);
  const dvTen=t=>tenKhoa(t.ma,t.dv)+(t.xn||!t.ma||/^X:chua/.test(t.ma)?'':' (dự kiến)');
  const gui=v=>{ const b=(v.noi_dung_bao_cao||[])[0]; return b&&(b.gui_ai||b.hinh_thuc)?[b.gui_ai&&'gửi '+b.gui_ai,b.hinh_thuc].filter(Boolean).join(', '):''; };
  const ngan=(s,n)=>{ s=String(s||''); return s.length>n?s.slice(0,n-1)+'…':s; };
  const so={hanNay:hanNay.length, duyet:duyet.length, hop:hopN.length, sap:sap.length, moi:moi.length, chuaPhan:chuaPhan.length, khan:khan.length, moiBuoi:moiBuoi.length};
  // văn bản về sau mốc của bản tin: không tính vào số liệu, chỉ nhắc – nêu rõ số nào phải xử lý ngay hôm nay
  const sauGap=sau.filter(v=>v.trang_thai!=='Hoàn thành'&&(v._khan||v._han===hom||(v._hop&&v._hop.ngay===hom)));
  const cho=sau.length?'Có thêm '+sau.length+' văn bản về sau mốc của bản tin này, sẽ có trong '+(K.i===0?'bản tin trưa (11h30)':'bản tin chiều (16h30)')+(sauGap.length?'. Cần xem ngay: '+sauGap.slice(0,6).map(v=>v.mat?'văn bản mật':soKH(v)).join('; ')+(sauGap.length>6?'…':''):'')+'.':'';
  const g0=opts.luc?gioVNcua(opts.luc):null, chuaQuet=!!(K&&K.i&&g0&&(g0.ngay<hom||g0.phut<(K.i===2?780:540)));   // chưa có lượt quét Sổ trong buổi đó
  const cau=chuaQuet?'Sổ theo dõi chưa có lượt quét trong '+K.buoi+' nên chưa có văn bản mới của '+K.buoi+'.':'';
  const tieu=K?K.ten+': công việc trong ngày':'Báo cáo nhanh công việc trong ngày';
  const phu=thu(hom)+', ngày '+dmy(hom)+' · phục vụ lãnh đạo nắm bắt, chỉ đạo'+(opts.capNhat?' · số liệu Sổ theo dõi cập nhật '+opts.capNhat:'');
  let h=dauVanBan(tieu,phu,hom,'Lãnh đạo Thuế thành phố'); const tx=[tieu.toUpperCase(), thu(hom)+', '+dmy(hom)+(opts.capNhat?' (số liệu cập nhật '+opts.capNhat+')':''), ''];
  const La=['I','II','III','IV','V','VI','VII','VIII']; let m=0; const muc=t=>{ const s=La[m++]+'. '+t; tx.push(''); tx.push(s.toUpperCase()); return H2(s); };
  const bang=(cot,dong)=>dong.length?'<table style="border-collapse:collapse;width:100%;margin:4px 0 10px"><thead><tr>'+cot.map(c=>'<th '+TH+'>'+c+'</th>').join('')+'</tr></thead><tbody>'+dong.map(r=>'<tr>'+r.map((c,i)=>'<td '+TD+(i===0||cot[i]===COT_NG[0]||cot[i]===COT_NG[1]?' align="center"':'')+'>'+c+'</td>').join('')+'</tr>').join('')+'</tbody></table>':'<p style="margin:4px 0 8px;font-style:italic">Không có.</p>';
  const oVB=v=>'<b>'+esc(soKH(v))+'</b><br>'+esc(v.noi_gui||'')+(v.do_khan?'<br><b style="color:#7c3aed">'+esc(v.do_khan)+'</b>':'')+oLap(v);
  const COT_NG=['Ngày văn bản','Ngày đến cơ quan thuế'], haiNgay=v=>[oNgay(v.ngay_van_ban),oNgay(v.ngay_nhan)];
  const ngayTx=v=>' (văn bản ngày '+(v.ngay_van_ban?dmy(v.ngay_van_ban):'chưa rõ')+', đến cơ quan thuế '+oNgay(v.ngay_nhan)+')';
  // I. Nắm nhanh
  const tom=[];
  tom.push(hanNay.length?'<b>'+hanNay.length+' nhiệm vụ đến hạn hôm nay</b> – phải hoàn thành, gửi trong ngày.':'Không có nhiệm vụ đến hạn chính thức hôm nay.');
  if(duyet.length) tom.push('<b>'+duyet.length+' nhiệm vụ cần lãnh đạo duyệt hôm nay</b> (hạn nội bộ hôm nay hoặc đã qua hạn nội bộ).');
  tom.push(hopN.length?'<b>'+hopN.length+' cuộc họp hôm nay và ngày mai</b> – cần cử thành phần, chuẩn bị tài liệu.':'Không có cuộc họp hôm nay và ngày mai theo văn bản đến.');
  if(sap.length) tom.push('<b>'+sap.length+' nhiệm vụ đến hạn '+(thuHai?'trong tuần này':'đến '+thu(den)+' '+dm(den))+'</b>.');
  if(khan.length) tom.push('<b>'+khan.length+' nhiệm vụ khẩn / hỏa tốc</b> còn hạn trong thời gian trên.');
  if(K&&K.i) tom.push('Văn bản mới trong '+K.buoi+': <b>'+moiBuoi.length+'</b>'+(moiBuoi.filter(v=>v._khan).length?' (khẩn: '+moiBuoi.filter(v=>v._khan).length+')':'')+'.'+(cau?' '+cau:''));
  tom.push('Văn bản mới nhận từ '+thu(truoc)+' '+dm(truoc)+': <b>'+moi.length+'</b>'+(moi.filter(v=>v._khan).length?' (khẩn: '+moi.filter(v=>v._khan).length+')':'')+'.');
  if(chuaPhan.length) tom.push('<b>'+chuaPhan.length+' văn bản chưa phân đơn vị chủ trì</b>.');
  if(cho) tom.push(esc(cho));
  h+=muc('Nắm nhanh trong ngày')+'<ul style="margin:0 0 8px 18px;padding:0">'+tom.map(s=>'<li style="margin:2px 0">'+s+'</li>').join('')+'</ul>'; tom.forEach(s=>tx.push('- '+s.replace(/<[^>]+>/g,'')));
  const oDV=v=>v.mat?'':esc(!chuaDV(v)?v.don_vi_chu_tri+(v.chu_tri_da_xac_nhan?'':' (dự kiến)'):(v.trang_thai==='Chỉ để biết'?'Chỉ để biết':'Chưa phân'));
  const viecCua=v=>v.mat?'Văn bản mật – xử lý thủ công':((v.nhiem_vu||[]).map(n=>n.noi_dung||n.viec||'').filter(Boolean).join('; ')||v.viec_phai_lam||v.trich_yeu||'(chưa có trích yếu – xem tệp gốc)');
  // Mới phát sinh trong buổi (bản tin trưa, chiều)
  if(K&&K.i){ h+=muc('Mới phát sinh trong '+K.buoi)+(cau&&!moiBuoi.length?'<p style="margin:4px 0 8px;font-style:italic">'+esc(cau)+'</p>':bang(['STT','Văn bản',...COT_NG,'Việc phải làm / nội dung','Đơn vị chủ trì','Hạn'],moiBuoi.slice(0,40).map((v,i)=>[i+1,oVB(v),...haiNgay(v),esc(ngan(viecCua(v),260)),oDV(v),v._han?'<b>'+dmy(v._han)+'</b>':'–'])));
    moiBuoi.slice(0,40).forEach((v,i)=>tx.push((i+1)+'. '+soKH(v)+(v.do_khan?' ['+v.do_khan+']':'')+ngayTx(v)+' – '+ngan(viecCua(v),160)+(v.mat?'':' – '+(chuaDV(v)?'chưa phân':v.don_vi_chu_tri))+(v._han?' – hạn '+dmy(v._han):''))); if(!moiBuoi.length) tx.push(cau||'Không có.'); }
  // II. Phải xong hôm nay
  h+=muc('Việc phải hoàn thành hôm nay')+bang(['STT','Văn bản',...COT_NG,'Việc phải làm','Đơn vị chủ trì','Gửi / hình thức'],hanNay.map((t,i)=>[i+1,oVB(t.v),...haiNgay(t.v),'<b>'+esc(t.nd)+'</b>',esc(dvTen(t)),esc(gui(t.v)||'–')]));
  hanNay.forEach((t,i)=>tx.push((i+1)+'. '+soKH(t.v)+ngayTx(t.v)+' – '+t.nd+' – '+dvTen(t)+(gui(t.v)?' – '+gui(t.v):''))); if(!hanNay.length) tx.push('Không có.');
  // III. Lãnh đạo cần duyệt
  if(duyet.length){ h+=muc('Dự thảo cần lãnh đạo duyệt hôm nay')+bang(['STT','Văn bản',...COT_NG,'Việc','Đơn vị chủ trì','Hạn nội bộ','Hạn chính thức'],duyet.map((t,i)=>[i+1,oVB(t.v),...haiNgay(t.v),esc(t.nd),esc(dvTen(t)),(t.nb?dmy(t.nb):'–')+(t.nbTinh?'<br><i style="font-size:9pt">(tính lùi)</i>':''),'<b>'+dmy(t.han)+'</b>']));
    duyet.forEach((t,i)=>tx.push((i+1)+'. '+soKH(t.v)+ngayTx(t.v)+' – '+t.nd+' – '+dvTen(t)+' – hạn '+dmy(t.han))); }
  // IV. Họp
  h+=muc('Họp, hội nghị hôm nay và ngày mai')+bangHop(hopN,true); hopN.forEach(x=>tx.push('- '+(x.gio||'')+' '+thu(x.ngay)+' '+dm(x.ngay)+(x.dd?' tại '+x.dd:'')+': '+ngan(x.v.trich_yeu||soKH(x.v),140)+ngayTx(x.v)+' ['+tenKhoa(x.ma,x.dv)+']')); if(!hopN.length) tx.push('Không có.');
  // V. Sắp đến hạn
  h+=muc(thuHai?'Việc đến hạn trong tuần':'Việc đến hạn đến '+thu(den)+' '+dmy(den))+bang(['STT','Hạn','Văn bản',...COT_NG,'Việc phải làm','Đơn vị chủ trì','Còn lại'],sap.map((t,i)=>[i+1,'<b>'+thu(t.han)+'<br>'+dmy(t.han)+'</b>',oVB(t.v),...haiNgay(t.v),esc(t.nd),esc(dvTen(t)),tagIn(t.t)]));
  sap.forEach((t,i)=>tx.push((i+1)+'. '+thu(t.han)+' '+dm(t.han)+': '+soKH(t.v)+ngayTx(t.v)+' – '+t.nd+' – '+dvTen(t))); if(!sap.length) tx.push('Không có.');
  if(hopSau.length){ h+='<p style="margin:2px 0 4px"><b>Họp, hội nghị các ngày tiếp theo:</b></p>'+bangHop(hopSau,true); tx.push('Họp các ngày tiếp theo:'); hopSau.forEach(x=>tx.push('- '+(x.gio||'')+' '+thu(x.ngay)+' '+dm(x.ngay)+': '+ngan(x.v.trich_yeu||soKH(x.v),140))); }
  // VI. Văn bản mới
  h+=muc('Văn bản mới nhận từ '+thu(truoc)+' '+dmy(truoc))+bang(['STT','Văn bản',...COT_NG,'Trích yếu','Đơn vị chủ trì','Hạn'],moi.slice(0,40).map((v,i)=>[i+1,oVB(v),...haiNgay(v),v.mat?'<i>Văn bản mật – xử lý thủ công</i>':(v.trich_yeu?esc(ngan(v.trich_yeu,220)):'<i>(chưa có trích yếu – xem tệp gốc)</i>'),v.mat?'':esc(!chuaDV(v)?v.don_vi_chu_tri+(v.chu_tri_da_xac_nhan?'':' (dự kiến)'):(v.trang_thai==='Chỉ để biết'?'Chỉ để biết':'Chưa phân')),v._han?dmy(v._han):'–']));
  if(moi.length>40) h+='<p style="margin:0 0 8px;font-style:italic">… và '+(moi.length-40)+' văn bản khác (xem trang Văn bản đến).</p>';
  moi.slice(0,40).forEach((v,i)=>tx.push((i+1)+'. '+soKH(v)+(v.do_khan?' ['+v.do_khan+']':'')+ngayTx(v)+' – '+(v.mat?'Văn bản mật':ngan(v.trich_yeu||'(chưa có trích yếu)',160))+(v.mat?'':' – '+(chuaDV(v)?'chưa phân':v.don_vi_chu_tri)))); if(!moi.length) tx.push('Không có.');
  // VII. Theo đơn vị
  const tk=thongKeDV(tasks,hops,hom).filter(o=>o.hom||o.s3||o.tuan||o.hop||o.nbQua);
  if(tk.length){ h+=muc('Theo đơn vị chủ trì')+bang(['Đơn vị chủ trì','Hạn hôm nay','Hạn 1–3 ngày','Hạn trong tuần','Họp sắp tới','Còn hạn phải làm'],tk.map(o=>['<b style="text-align:left">'+esc(o.ten)+'</b>',o.hom||'–',o.s3||'–',o.tuan||'–',o.hop||'–',o.con||'–'])).replace(/<td ([^>]*) align="center"><b style="text-align:left">/g,'<td $1><b>');
    tk.forEach(o=>tx.push('- '+o.ten+': hạn hôm nay '+o.hom+', 1–3 ngày '+o.s3+', trong tuần '+o.tuan+', họp '+o.hop)); }
  // VIII. Đề xuất chỉ đạo
  const cd=[];
  const theoDV=ds=>{ const g={}; ds.forEach(t=>{ const k=dvTen(t); (g[k]=g[k]||[]).push(t); }); return g; };
  Object.entries(theoDV(hanNay)).forEach(([dv,a])=>cd.push('Yêu cầu <b>'+esc(dv)+'</b> hoàn thành, trình ký và gửi trong ngày: '+a.map(t=>esc(soKH(t.v))+' ('+esc(ngan(t.nd,90))+')').join('; ')+'.'));
  if(duyet.length) cd.push('Bố trí thời gian duyệt '+duyet.length+' dự thảo theo hạn nội bộ: '+duyet.slice(0,6).map(t=>esc(soKH(t.v))+' – '+esc(dvTen(t))).join('; ')+(duyet.length>6?'…':'')+'.');
  hopN.forEach(x=>cd.push('Cử thành phần dự họp '+(x.gio?x.gio+' ':'')+thu(x.ngay)+' '+dm(x.ngay)+(x.dd?' tại '+esc(x.dd):'')+' ('+esc(soKH(x.v))+'); giao <b>'+esc(tenKhoa(x.ma,x.dv))+'</b> chuẩn bị nội dung, tài liệu.'));
  khan.filter(t=>t.han!==hom).slice(0,5).forEach(t=>cd.push('Ưu tiên xử lý văn bản '+esc(t.v.do_khan||'khẩn')+' '+esc(soKH(t.v))+' (hạn '+dm(t.han)+') – <b>'+esc(dvTen(t))+'</b>.'));
  if(chuaPhan.length) cd.push('Văn phòng trình phân công đơn vị chủ trì cho '+chuaPhan.length+' văn bản chưa phân: '+chuaPhan.slice(0,6).map(v=>esc(soKH(v))).join('; ')+(chuaPhan.length>6?'…':'')+'.');
  const duKien=moi.filter(v=>!v.mat&&!chuaDV(v)&&!v.chu_tri_da_xac_nhan&&v.trang_thai!=='Chỉ để biết').length; if(duKien) cd.push('Văn phòng xác nhận đơn vị chủ trì cho '+duKien+' văn bản mới (đang là dự kiến) trên Sổ theo dõi.');
  const dem={}; sap.forEach(t=>dem[t.han]=(dem[t.han]||0)+1); const dinh=Object.entries(dem).sort((a,b)=>b[1]-a[1])[0]; if(dinh&&dinh[1]>=3) cd.push('Hạn dồn vào '+thu(dinh[0])+' '+dm(dinh[0])+' ('+dinh[1]+' nhiệm vụ): nhắc các đơn vị chủ động hoàn thành sớm.');
  if(!cd.length) cd.push('Không có việc gấp. Các đơn vị tiếp tục thực hiện nhiệm vụ theo kế hoạch.');
  h+=muc('Đề xuất chỉ đạo trong ngày')+'<ol style="margin:0 0 8px 20px;padding:0">'+cd.map(s=>'<li style="margin:3px 0">'+s+'</li>').join('')+'</ol>'; cd.forEach((s,i)=>tx.push((i+1)+'. '+s.replace(/<[^>]+>/g,'')));
  h+='<p style="margin:12px 0 0;font-size:10pt;font-style:italic">'+(opts.song?(K?K.ten+' tính':'Báo cáo tính')+' tại thời điểm xem':'Báo cáo tự lập đầu ngày')+' từ Sổ theo dõi văn bản đến. Đơn vị chủ trì ghi "(dự kiến)" là chưa được Văn phòng xác nhận. Ngày văn bản ghi "–" là chưa đọc được ngày trên tệp gốc. Văn bản mật không nêu nội dung.</p>';
  const gonT=t=>({so:soKH(t.v), ng:t.v.noi_gui||'', nd:t.nd, dv:dvTen(t), han:t.han, nb:t.nb, khan:t.v.do_khan||'', nvb:t.v.ngay_van_ban||null, nden:t.v.ngay_nhan||null, k:t.v.so_den||''});
  return {tieu, ky:K, cho, chuaQuet:cau, html:h, text:tx.join('\n'), so, tom, cd, denNgay:den, ds:{moiBuoi:moiBuoi.map(v=>({so:soKH(v), nd:viecCua(v), dv:v.mat?'':chuaDV(v)?'Chưa phân':v.don_vi_chu_tri+(v.chu_tri_da_xac_nhan?'':' (dự kiến)'), han:v._han||null, khan:v.mat?'':v.do_khan||'', nvb:v.ngay_van_ban||null, nden:v.ngay_nhan||null, k:v.so_den||''})), hanNay:hanNay.map(gonT), duyet:duyet.map(gonT), sap:sap.map(gonT),
    hop:hopN.map(x=>({so:soKH(x.v), nd:x.v.trich_yeu||'', ngay:x.ngay, gio:x.gio||'', dd:x.dd||'', dv:tenKhoa(x.ma,x.dv), nvb:x.v.ngay_van_ban||null, nden:x.v.ngay_nhan||null, k:x.v.so_den||''})),
    moi:moi.map(v=>({so:soKH(v), ng:v.noi_gui||'', nd:v.mat?'Văn bản mật':(v.trich_yeu||''), dv:v.mat?'':chuaDV(v)?'Chưa phân':v.don_vi_chu_tri, khan:v.mat?'':v.do_khan||'', nvb:v.ngay_van_ban||null, nden:v.ngay_nhan||null, k:v.so_den||''}))}};
}
/* ---------- VĂN PHÒNG: lĩnh vực công tác (QĐ 3736/QĐ-CT và thông báo phân công của Văn phòng) → gợi ý lãnh đạo, cán bộ ----------
   Tên cán bộ KHÔNG nằm ở đây (kho công khai): danh sách cán bộ và bảng lĩnh vực → cán bộ nằm trong phan-cong-vp.mahoa.json (đã khóa).
   pc = {can_bo:[{ma,ten,chuc_vu,lanh_dao}], linh_vuc:{<mã>:{lanh_dao,chu_tri,phoi_hop:[]}}, mac_dinh:{lanh_dao,chu_tri}} */
const LV_VP=[
  ['tong-hop','Tổng hợp, chương trình công tác, báo cáo giao ban, sơ kết, tổng kết',['chương trình công tác','kế hoạch công tác','giao ban','sơ kết','tổng kết','tình hình thực hiện nhiệm vụ','kết quả thực hiện nhiệm vụ','nhiệm vụ trọng tâm','phương hướng nhiệm vụ','tổng hợp báo cáo','đề cương báo cáo','bài phát biểu','tham luận','báo cáo chung']],
  ['hop-hoi-nghi','Hội nghị, cuộc họp, lịch làm việc của lãnh đạo',['hội nghị','cuộc họp','giấy mời','lịch công tác','lịch làm việc','thông báo kết luận','kết luận cuộc họp','dự họp','chuẩn bị hội nghị']],
  ['theo-doi','Theo dõi, đôn đốc nhiệm vụ lãnh đạo giao; đề án, chuyên đề',['ý kiến chỉ đạo','giao nhiệm vụ','đôn đốc','mức độ hoàn thành nhiệm vụ','khảo sát đánh giá','theo dõi tiến độ','đề án','chuyên đề','kết luận của']],
  ['truyen-thong','Báo chí, truyền thông, trang thông tin điện tử',['báo chí','truyền thông','tuyên truyền','trang thông tin điện tử','cổng thông tin điện tử','phóng viên','thông cáo báo chí','đường dây nóng','phát thanh','truyền hình']],
  ['chuyen-doi-so','Chuyển đổi số, cải cách hệ thống thuế đến năm 2030',['chuyển đổi số','đề án 06','cải cách hệ thống thuế','chính phủ số','hiện đại hóa','kinh tế số']],
  ['cntt','Ứng dụng công nghệ thông tin của Văn phòng',['ứng dụng','phần mềm','biên lai điện tử','vé điện tử','văn bản điện tử','chữ ký số','hệ thống thông tin','công nghệ thông tin','tài khoản người dùng','an toàn thông tin','an ninh mạng']],
  ['cchc','Cải cách hành chính, kiểm soát thủ tục hành chính, PCI, DDCI',['cải cách hành chính','thủ tục hành chính','kiểm soát thủ tục','tthc','pci','ddci','năng lực cạnh tranh','môi trường đầu tư kinh doanh','môi trường kinh doanh','par index','sipas']],
  ['pakn','Phản ánh, kiến nghị trên Cổng Dịch vụ công quốc gia',['phản ánh kiến nghị','cổng dịch vụ công quốc gia','dịch vụ công quốc gia','pakn','hỏi đáp chính sách thuế','trả lời chính sách thuế','cổng thông tin điện tử bộ tài chính']],
  ['mot-cua','Bộ phận một cửa, tiếp nhận và trả kết quả hồ sơ',['một cửa','liên thông','tiếp nhận hồ sơ','trả kết quả','sự hài lòng','bộ phận tiếp nhận','dịch vụ công trực tuyến']],
  ['noi-quy','Nội quy, quy chế làm việc, kỷ cương hành chính',['nội quy','quy chế làm việc','quy chế hoạt động','văn hóa công sở','kỷ luật kỷ cương','kỷ cương hành chính','đạo đức công vụ']],
  ['van-thu','Văn thư, lưu trữ, hồ sơ công việc',['văn thư','lưu trữ','hồ sơ công việc','chỉnh lý','con dấu','sổ công văn','danh mục hồ sơ','tài liệu lưu trữ','nộp lưu']],
  ['bao-mat','Bảo vệ bí mật nhà nước',['bí mật nhà nước','bảo vệ bí mật','tài liệu mật','độ mật']],
  ['tai-chinh','Dự toán, quyết toán, kinh phí, chi ngân sách nội bộ',['dự toán chi','dự toán ngân sách','phân bổ dự toán','giao dự toán','kinh phí','quyết toán','chi ngân sách','giải ngân','kiểm soát chi','công khai tài chính','công khai dự toán','chi tiêu nội bộ','kế toán','kho bạc','báo cáo tài chính','tài chính nội bộ','chi thường xuyên','ngân sách nội bộ']],
  ['luong','Tiền lương, thu nhập, phụ cấp của công chức',['tiền lương','bảng lương','nâng lương','phụ cấp','làm thêm giờ','thu nhập tăng thêm','chế độ chính sách','thuế thu nhập cá nhân của công chức']],
  ['bhxh','Bảo hiểm xã hội, bảo hiểm y tế',['bảo hiểm xã hội','bhxh','bảo hiểm y tế','bhyt','bảo hiểm thất nghiệp']],
  ['tiet-kiem','Thực hành tiết kiệm, chống lãng phí',['tiết kiệm','chống lãng phí','thực hành tiết kiệm','thtk','tiết kiệm điện','sử dụng năng lượng']],
  ['tai-san','Tài sản công, công cụ dụng cụ, mua sắm, sửa chữa',['tài sản công','tài sản','công cụ dụng cụ','kiểm kê','thanh lý','điều chuyển tài sản','sắp xếp lại','xử lý tài sản','mua sắm','trang thiết bị','sửa chữa','máy móc thiết bị','nhà đất']],
  ['xdcb','Đầu tư xây dựng cơ bản, đấu thầu, trụ sở',['xây dựng cơ bản','đầu tư xây dựng','dự án đầu tư','công trình','đấu thầu','nhà thầu','lựa chọn nhà thầu','quyết toán vốn đầu tư','vốn đầu tư công','đầu tư công','trụ sở làm việc','cải tạo','xdcb']],
  ['an-chi','Ấn chỉ, tem điện tử rượu, thuốc lá',['ấn chỉ','tem điện tử','tem rượu','tem thuốc lá','biên lai thu','hóa đơn giấy','kho ấn chỉ']],
  ['thi-dua','Thi đua, khen thưởng, kỷ luật',['thi đua','khen thưởng','danh hiệu','bằng khen','giấy khen','chiến sĩ thi đua','kỷ luật','đánh giá xếp loại','xếp loại']],
  ['ke-khai','Kê khai tài sản, thu nhập',['kê khai tài sản','tài sản thu nhập','minh bạch tài sản']],
  ['an-ninh','PCCC, phòng chống thiên tai, an ninh trật tự, quốc phòng',['phòng cháy','chữa cháy','pccc','thiên tai','lụt bão','cứu nạn','an ninh trật tự','an ninh tổ quốc','bảo vệ an ninh','ma túy','mại dâm','an toàn thực phẩm','vệ sinh thực phẩm','tác hại thuốc lá','cơ quan văn hóa','dân quân','tự vệ','quân sự','quốc phòng','nước sạch','bảo vệ môi trường','an toàn giao thông']],
  ['hanh-chinh','Lễ tân, khánh tiết, hậu cần, nghỉ lễ, treo cờ, xe',['lễ tân','khánh tiết','treo cờ','nghỉ lễ','lịch nghỉ','nghỉ tết','trực tết','trực lễ','hiếu hỉ','trang phục','điều động xe','xe ô tô','bếp ăn','vệ sinh môi trường','đón tiếp','phòng họp','hội trường']],
  ['iso','Áp dụng hệ thống quản lý chất lượng ISO 9001',['iso','hệ thống quản lý chất lượng']],
  ['gop-y','Tham gia ý kiến dự thảo văn bản, quy trình, chính sách',['dự thảo','xin ý kiến','góp ý','tham gia ý kiến','lấy ý kiến']],
  ['dang','Công tác Đảng, đoàn thể',['đảng ủy','chi bộ','đảng viên','công tác đảng','nghị quyết đại hội','công đoàn','đoàn thanh niên','đoàn viên','cựu chiến binh','hội phụ nữ','dân vận','học tập và làm theo']],
  ['to-chuc','Tổ chức, đào tạo công chức của Văn phòng',['quy hoạch','bổ nhiệm','luân chuyển','điều động công chức','biên chế','tuyển dụng','đào tạo','bồi dưỡng','tập huấn']],
].map(([ma,ten,tu])=>({ma, ten, tu:tu.map(k=>({k, n:' '+norm(k).replace(/[^a-z0-9]+/g,' ').trim()+' '}))}));
const LV_VP_KHAC={ma:'khac', ten:'Việc khác (Chánh Văn phòng phân công)', tu:[]};
const LV_VP_YEU={'gop-y':0.5,'hop-hoi-nghi':0.6,'tai-san':0.9};   // lĩnh vực chỉ nói “dạng” văn bản: tính nhẹ hơn
const lvVP=ma=>LV_VP.find(x=>x.ma===ma)||LV_VP_KHAC;
const chuVP=s=>' '+norm(s).replace(/[^a-z0-9]+/g,' ').trim()+' ';
/* Văn bản → lĩnh vực Văn phòng: so từ khóa trên lĩnh vực (×3), trích yếu (×2), tóm tắt, việc phải làm, nhiệm vụ (×1).
   Từ khóa nằm trong một từ khóa dài hơn đã khớp (VD “tài sản” trong “kê khai tài sản”) thì bỏ. */
function lvVanBan(v){
  if(!v||v.mat) return {ma:'khac', ten:LV_VP_KHAC.ten, diem:0, khop:[], tin:'thap'};
  const truong=[[v.linh_vuc,3],[v.trich_yeu,2],[v.tom_tat,1],[(v.viec_phai_lam||[]).join(' . '),1],[(v.nhiem_vu||[]).map(n=>n&&n.noi_dung).join(' . '),1],[(v.noi_dung_bao_cao||[]).map(b=>b&&b.noi_dung).join(' . '),1]];
  const diem={}, khop={};
  for(const [s,w] of truong){ if(!s) continue; const t=chuVP(s); const m=[];
    LV_VP.forEach(l=>l.tu.forEach(x=>{ if(t.includes(x.n)) m.push({l:l.ma, x}); }));
    m.filter(a=>!m.some(b=>b!==a&&b.x.n.length>a.x.n.length&&b.x.n.includes(a.x.n))).forEach(a=>{ diem[a.l]=(diem[a.l]||0)+w*(LV_VP_YEU[a.l]||1); (khop[a.l]=khop[a.l]||new Set()).add(a.x.k); }); }
  if(v.cuoc_hop) diem['hop-hoi-nghi']=(diem['hop-hoi-nghi']||0)+2;
  const xep=Object.keys(diem).sort((a,b)=>diem[b]-diem[a]||LV_VP.findIndex(x=>x.ma===a)-LV_VP.findIndex(x=>x.ma===b));
  if(!xep.length) return {ma:'khac', ten:LV_VP_KHAC.ten, diem:0, khop:[], tin:'thap'};
  const a=xep[0], d=diem[a];
  return {ma:a, ten:lvVP(a).ten, diem:Math.round(d*10)/10, khop:[...(khop[a]||[])].slice(0,4), tin:d>=4?'cao':d>=2?'vua':'thap', phu:xep.slice(1,3).map(m=>({ma:m, ten:lvVP(m).ten}))};
}
/* Gợi ý người: theo bảng phân công (pc). Trả về mã cán bộ. */
function goiYVP(v,pc,ma){
  const lv=ma?{ma, ten:lvVP(ma).ten, diem:0, khop:[], tin:'cao'}:lvVanBan(v);
  const p=pc&&pc.linh_vuc||{}, md=pc&&pc.mac_dinh||{}; const r=p[lv.ma]||{};
  return {lv, ld:r.lanh_dao||md.lanh_dao||'', cb:r.chu_tri||md.chu_tri||'', ph:(r.phoi_hop||[]).filter(Boolean)};
}
/* ---------- Lấy một tệp dữ liệu (đã khóa) đặt cùng chỗ với trang ---------- */
const layTep=ten=>fetch(ten+'?t='+Date.now(),{cache:'no-store'});

/* =====================================================================
   BẢO MẬT DÙNG CHUNG CHO 2 TRANG (Quy chế an toàn thông tin 1225/QĐ-CT)
   1. Quy tắc đặt mật khẩu   2. Nhập sai 5 lần → khóa 5 phút   3. Số liệu lưu trên máy luôn khóa   4. Tự khóa khi không dùng
   ===================================================================== */
const doc0=k=>{ try{ return g.localStorage.getItem(k); }catch(e){ return null; } };
const ghi0=(k,v)=>{ try{ g.localStorage.setItem(k,v); return true; }catch(e){ return false; } };
const xoa0=k=>{ try{ g.localStorage.removeItem(k); }catch(e){} };
const TT0='dashboardDieuHanhBacNinh2026_';
if(g.localStorage) xoa0(TT0+'mkxem');            // bản cũ có ô "Nhớ trên máy này": xóa mật khẩu đã nhớ

/* ---------- 1. Mật khẩu: ít nhất 14 ký tự, đủ chữ hoa, chữ thường, số, ký hiệu; không chứa tên tài khoản ---------- */
const MK_DAI=14, MK_CAM=['matkhau','password','bacninh','123456'];
/* Trả về danh sách điều còn thiếu; rỗng = đạt. ten: tên tài khoản không được có trong mật khẩu (mã đơn vị…) */
function kiemMK(mk,ten){
  const s=String(mk||''), t=[]; if([...s].length<MK_DAI) t.push('ít nhất '+MK_DAI+' ký tự');
  if(!/\p{Lu}/u.test(s)) t.push('chữ hoa'); if(!/\p{Ll}/u.test(s)) t.push('chữ thường'); if(!/\d/.test(s)) t.push('chữ số'); if(!/[^\p{L}\p{N}\s]/u.test(s)) t.push('ký hiệu đặc biệt (như - @ # !)');
  if(/^\s|\s$/.test(s)) t.push('không có dấu cách ở đầu, cuối');
  const th=boDau(s).toLowerCase(); const co=[...MK_CAM,...[].concat(ten||[])].find(x=>x&&th.includes(boDau(x).toLowerCase())); if(co) t.push('không chứa “'+co+'”');
  return t; }
const loiMK=(nhan,mk,ten)=>{ const t=kiemMK(mk,ten); return t.length?nhan+' chưa đúng chuẩn, cần: '+t.join(', ')+'.':''; };
/* Mật khẩu ngẫu nhiên đúng chuẩn, bỏ các chữ dễ nhìn nhầm (0/O, 1/l/I) */
function taoMK(ten){ const a='ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789', n=a.length, tran=256-256%n;
  for(;;){ const c=[]; while(c.length<16) for(const x of g.crypto.getRandomValues(new Uint8Array(32))) if(x<tran&&c.length<16) c.push(a[x%n]);
    const s=c.join(''), mk=s.slice(0,4)+'-'+s.slice(4,8)+'@'+s.slice(8,12)+'-'+s.slice(12); if(!kiemMK(mk,ten).length) return mk; } }
/* Hạn đổi: ngày đặt + số tháng */
function hanDoiMK(ngay,thang){ if(!/^\d{4}-\d{2}-\d{2}$/.test(ngay||'')) return ''; const d=new Date(ngay+'T00:00:00Z'), n=d.getUTCDate(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth()+thang);
  const cuoi=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate(); d.setUTCDate(Math.min(n,cuoi)); return d.toISOString().slice(0,10); }

/* ---------- 2. Nhập sai 5 lần liên tiếp → khóa 5 phút (nhớ trên máy, tải lại trang không thoát được) ---------- */
const SAI_KEY=TT0+'khoathu', SAI_LAN=5, SAI_MS=5*60000;
const docSai=()=>{ try{ return JSON.parse(doc0(SAI_KEY)||'{}')||{}; }catch(e){ return {}; } };
const thuSai={
  con(loai){ const o=docSai()[loai]; if(!o||!o.den) return 0; const c=o.den-Date.now(); if(c>0) return Math.min(c,SAI_MS); return 0; },
  sai(loai){ const all=docSai(), o=all[loai]||{n:0}; if(o.den&&o.den<=Date.now()){ o.n=0; o.den=0; } o.n=(o.n||0)+1; if(o.n>=SAI_LAN) o.den=Date.now()+SAI_MS; all[loai]=o; ghi0(SAI_KEY,JSON.stringify(all)); return {n:o.n, khoa:!!o.den}; },
  dung(loai){ const all=docSai(); if(all[loai]){ delete all[loai]; ghi0(SAI_KEY,JSON.stringify(all)); } },
  chu(loai){ const c=Math.ceil(this.con(loai)/1000); return c?'Nhập sai '+SAI_LAN+' lần – tạm khóa, thử lại sau '+Math.floor(c/60)+':'+String(c%60).padStart(2,'0')+'.':''; },
  loi(loai,nhan){ const r=this.sai(loai); return r.khoa?this.chu(loai):(nhan||'Mật khẩu')+' không đúng. Hãy liên hệ quản trị.'; }
};

/* ---------- 3. Kho số liệu trên máy: mọi thứ app lưu lại (số liệu đã nhập, cài đặt, phân công Văn phòng…) đều khóa AES-GCM ----------
   Khóa dữ liệu (ngẫu nhiên) được bọc bằng mật khẩu xem, và mật khẩu quản trị (dự phòng khi mật khẩu xem đổi).
   Đọc, ghi vẫn tức thì vì có bản mở trong bộ nhớ; bản lưu xuống máy luôn là bản khóa. Bản cũ chưa khóa: khóa lại, đọc thử đúng rồi mới xóa. */
const KHO_META=TT0+'kho', DUOI='__khoa';
const KHO_DS=[TT0+'v3','dashboardKhaoSatHaiLong2026_v1',TT0+'baomat',TT0+'nguon',TT0+'dongbo',TT0+'hop_pc',TT0+'chidao',TT0+'tbmau',TT0+'nguoi',TT0+'thuky',TT0+'luongviec','vanBanDen_vanPhong_v1'];
const KHO={tt:'chua', lech:false, dk:null, meta:null, m:new Map(), ban:new Set(), dang:null, hong:[]};
const te=s=>new TextEncoder().encode(s), td=b=>new TextDecoder().decode(b), ngau=n=>g.crypto.getRandomValues(new Uint8Array(n));
async function quaDong(b,D,kieu){ return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new D(kieu))).arrayBuffer()); }
async function khoaChu(k,v){ let b=te(v), nen=0; if(g.CompressionStream&&g.DecompressionStream){ b=await quaDong(b,g.CompressionStream,'gzip'); nen=1; }
  const iv=ngau(12); return JSON.stringify({v:1,nen,iv:b64e(iv),du:b64e(await g.crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:te(k)},KHO.dk,b))}); }
async function moChu(k,s,dk){ const o=JSON.parse(s); let b=new Uint8Array(await g.crypto.subtle.decrypt({name:'AES-GCM',iv:b64d(o.iv),additionalData:te(k)},dk||KHO.dk,b64d(o.du))); if(o.nen) b=await quaDong(b,g.DecompressionStream,'gzip'); return td(b); }
const docMeta=ten=>{ try{ const o=JSON.parse(doc0(ten||KHO_META)||'null'); return o&&o.salt&&Array.isArray(o.boc)&&o.boc.length?o:null; }catch(e){ return null; } };
async function khoaBoc(mk,meta){ const c=g.crypto.subtle; const k0=await c.importKey('raw',te(mk),'PBKDF2',false,['deriveKey']);
  return c.deriveKey({name:'PBKDF2',salt:b64d(meta.salt),iterations:meta.lap,hash:'SHA-256'},k0,{name:'AES-GCM',length:256},false,['encrypt','decrypt']); }
const napDK=raw=>g.crypto.subtle.importKey('raw',raw,'AES-GCM',true,['encrypt','decrypt']);
async function thuBoc(mk,meta){ const k=await khoaBoc(mk,meta); for(const b of meta.boc){ try{ return {dk:await napDK(await g.crypto.subtle.decrypt({name:'AES-GCM',iv:b64d(b.iv)},k,b64d(b.du))), boc:b}; }catch(e){} } return null; }
/* chot = mật khẩu này đúng là mật khẩu đang dùng trên trang web → bỏ các mật khẩu cũ hơn */
async function themBoc(loai,mk,chot){ const meta=KHO.meta, co=await thuBoc(mk,meta);
  if(co&&co.boc.loai===loai){ const x=meta.boc.filter(b=>b.loai===loai); if(chot&&x.length>1&&x[x.length-1]===co.boc){ meta.boc=meta.boc.filter(b=>b.loai!==loai||b===co.boc); ghi0(KHO_META,JSON.stringify(meta)); } return; }
  const iv=ngau(12), k=await khoaBoc(mk,meta), raw=await g.crypto.subtle.exportKey('raw',KHO.dk); const moi={loai, iv:b64e(iv), du:b64e(await g.crypto.subtle.encrypt({name:'AES-GCM',iv},k,raw))};
  const cung=meta.boc.filter(b=>b.loai===loai).slice(-5);     // giữ thêm các mật khẩu trước đó: trang web chưa đổi xong thì vẫn mở được bằng mật khẩu cũ
  meta.boc=[...meta.boc.filter(b=>b.loai!==loai),...cung,moi]; ghi0(KHO_META,JSON.stringify(meta)); }
/* Có dữ liệu không được mất (số liệu đã nhập, mật khẩu, phân công…) → đổi mật khẩu xem thì cất riêng, không tự xóa */
const quanTrong=(k,v)=>k===TT0+'v3'?/"b":\{"/.test(v):k===TT0+'tbmau'||k===TT0+'nguoi'?false:String(v).length>4;
const khoKhac=()=>{ const m=docMeta(); return !!(m&&KHO.meta&&m.salt!==KHO.meta.salt); };     // cửa sổ khác đã lập kho mới bằng mật khẩu khác: cửa sổ này không ghi đè
async function ghiKhoa(k,v){ if(khoKhac()){ kho.khiLoi('Mật khẩu đã đổi ở cửa sổ khác. Hãy tải lại trang này.'); return; } if(quanTrong(k,v)&&!KHO.meta.quan){ KHO.meta.quan=1; ghi0(KHO_META,JSON.stringify(KHO.meta)); } const s=await khoaChu(k,v); g.localStorage.setItem(k+DUOI,s); }
async function chuyenBanCu(k){      // bản chưa khóa của phiên bản trước → khóa lại
  const p=doc0(k); if(p==null) return; const e=KHO.m.has(k)?KHO.m.get(k):null;
  if(e!=null&&p.length<e.length/2){ xoa0(k); return; }          // đã có bản khóa đầy đủ hơn (trang cũ còn mở ghi lại bản trống)
  KHO.m.set(k,p);
  try{ await ghiKhoa(k,p); if(await moChu(k,doc0(k+DUOI))!==p) throw new Error('đọc lại không khớp'); xoa0(k); }catch(er){ kho.khiLoi('Chưa khóa được một phần dữ liệu cũ trên máy ('+er.message+') – dữ liệu vẫn còn nguyên.'); }
}
const motLuot=f=>g.navigator&&navigator.locks?navigator.locks.request(TT0+'kho',f):f();
async function napKho(){ KHO.m.clear(); KHO.hong=[];
  for(const k of KHO_DS){ const s=doc0(k+DUOI); if(s!=null) try{ KHO.m.set(k,await moChu(k,s)); }catch(e){ KHO.hong.push(k); } }
  for(const k of KHO_DS) await chuyenBanCu(k); KHO.tt='mo'; KHO.lech=false;
  if(KHO.hong.length) kho.khiLoi('Có dữ liệu lưu trên máy bị hỏng, không đọc được. Hãy khôi phục từ bản sao lưu hoặc bản trên Google Drive.'); return KHO.tt; }
async function taoKho(mk){ KHO.meta={v:1,lap:250000,salt:b64e(ngau(16)),boc:[]}; KHO.dk=await g.crypto.subtle.generateKey({name:'AES-GCM',length:256},true,['encrypt','decrypt']); await themBoc('xem',mk); }
/* Mật khẩu xem đã đổi, kho của máy còn khóa bằng mật khẩu trước: KHÔNG hỏi người dùng. Cất riêng kho đó (đuôi _cu1…_cu3), lập kho mới.
   Quản trị đăng nhập mà mật khẩu mở được phần cất riêng thì tự gộp lại (layLai); không thì ⚙ Bảo mật có nút Mở lại, Bỏ. */
const NGAN=[1,2,3], metaCu=i=>KHO_META+'_cu'+i, khoaCu=(k,i)=>k+DUOI+'_cu'+i;
const xoaNgan=i=>{ KHO_DS.forEach(k=>xoa0(khoaCu(k,i))); xoa0(metaCu(i)); };
function catRieng(meta){
  let i=NGAN.find(i=>(docMeta(metaCu(i))||{}).salt===meta.salt)||NGAN.find(i=>!docMeta(metaCu(i)));
  if(!i){ i=NGAN.slice().sort((a,b)=>(docMeta(metaCu(a)).cat||0)-(docMeta(metaCu(b)).cat||0))[0]; xoaNgan(i); }
  if(!ghi0(metaCu(i),JSON.stringify(Object.assign({},meta,{cat:Date.now()})))) return false;
  const da=[]; for(const k of KHO_DS){ const s=doc0(k+DUOI); if(s==null) continue; xoa0(k+DUOI); if(ghi0(khoaCu(k,i),s)){ da.push(k); continue; }
    ghi0(k+DUOI,s); da.forEach(x=>{ const v=doc0(khoaCu(x,i)); xoa0(khoaCu(x,i)); ghi0(x+DUOI,v); }); xoa0(metaCu(i)); return false; }     // bộ nhớ đầy: trả về như cũ
  xoa0(KHO_META); return true; }
const kho={
  khiLoi(){},                                 // trang gán: báo lỗi cho người dùng
  get tt(){ return KHO.tt; }, co:()=>!!docMeta(), coCu:()=>KHO.lech||NGAN.some(i=>docMeta(metaCu(i))),
  doc(k){ if(!KHO_DS.includes(k)||KHO.tt==='thuong') return doc0(k); return KHO.m.has(k)?KHO.m.get(k):null; },
  ghi(k,v){ v=String(v); if(!KHO_DS.includes(k)||KHO.tt==='thuong') return ghi0(k,v); KHO.m.set(k,v); if(KHO.tt==='mo'){ KHO.ban.add(k); kho.chay(); } return KHO.tt==='mo'; },
  xoa(k){ if(!KHO_DS.includes(k)||KHO.tt==='thuong') return xoa0(k); KHO.m.delete(k); if(KHO.tt==='mo'){ xoa0(k+DUOI); KHO.ban.add(k); kho.chay(); } },
  chay(){ if(KHO.dang) return KHO.dang; return KHO.dang=(async()=>{ await null;
      while(KHO.ban.size){ const k=KHO.ban.values().next().value; KHO.ban.delete(k); const v=KHO.m.get(k);
        try{ if(v===undefined) xoa0(k+DUOI); else { await ghiKhoa(k,v); if(!KHO.m.has(k)) xoa0(k+DUOI); } }catch(e){ kho.khiLoi('Không lưu được vào trình duyệt (bộ nhớ đầy hoặc bị chặn). Hãy dùng “Sao lưu dữ liệu”.'); } } })().finally(()=>{ KHO.dang=null; }); },
  xong:async()=>{ while(KHO.dang||KHO.ban.size) await kho.chay(); },
  /* Mở kho bằng mật khẩu vừa đăng nhập. 'mo' = đã mở; 'thuong' = không có mật khẩu, lưu như trước; 'dong' = không dùng được kho (bộ nhớ đầy, không cất riêng được) */
  mo:mk=>motLuot(async()=>{ if(KHO.tt==='mo') return 'mo'; const meta=docMeta(), mh=!!(g.crypto&&g.crypto.subtle);
    if(!mk||!mh) return KHO.tt=meta?'dong':'thuong';
    if(meta){ KHO.meta=meta; const r=await thuBoc(mk,meta);
      if(r){ KHO.dk=r.dk; const x=meta.boc.filter(b=>b.loai==='xem'); if(r.boc===x[x.length-1]&&x.length>1){ meta.boc=meta.boc.filter(b=>b.loai!=='xem'||b===r.boc); ghi0(KHO_META,JSON.stringify(meta)); } return napKho(); }
      if(meta.quan){ if(!catRieng(meta)){ KHO.lech=true; return KHO.tt='dong'; } }
      else { KHO_DS.forEach(k=>xoa0(k+DUOI)); xoa0(KHO_META); } }          // không có gì quan trọng (máy chỉ xem): lập kho mới
    await taoKho(mk); return napKho(); }),
  dong(){ KHO.tt='dong'; KHO.m.clear(); },     // mật khẩu đơn vị: không đọc, không ghi dữ liệu của máy
  /* Gộp lại phần đã cất riêng nếu mk mở được. o.web {mkXem, qt, ngay}: mật khẩu trang web đang dùng, thay cho mật khẩu cũ trong phần cất riêng; o.de: thay cả số liệu mới hơn.
     '' = không mở được; 'duoc' = đã gộp hết; 'con' = máy đã có số liệu khác, phần trùng còn cất riêng */
  layLai:(mk,o)=>motLuot(async()=>{ o=o||{}; let ra=''; if(KHO.tt!=='mo'||khoKhac()||!mk) return ra; const doc=t=>{ try{ return JSON.parse(t||'{}')||{}; }catch(e){ return {}; } };
    for(const i of NGAN){ const meta=docMeta(metaCu(i)), r=meta&&await thuBoc(mk,meta); if(!r) continue; let giu=false;
      for(const k of KHO_DS){ const s=doc0(khoaCu(k,i)); if(s==null) continue; let v; try{ v=await moChu(k,s,r.dk); }catch(e){ continue; } const n=KHO.m.has(k)?KHO.m.get(k):null;
        if(k===TT0+'baomat'){ const w=o.web||{}, x=doc(v); if(w.mkXem) x.mkXem=w.mkXem; if(w.qt) x.qt=w.qt; if(w.ngay) x.ngay=w.ngay; v=JSON.stringify(Object.assign(x,doc(n))); }
        else if(n!=null&&n!==v&&quanTrong(k,n)&&!o.de){ giu=true; continue; }
        try{ await ghiKhoa(k,v); KHO.m.set(k,v); }catch(e){ giu=true; } }
      if(!giu) xoaNgan(i); ra=giu||ra==='con'?'con':'duoc'; }
    return ra; }),
  async themMK(loai,mk,chot){ if(!mk) return; if(KHO.tt==='mo') return motLuot(()=>{ if(khoKhac()) return; KHO.meta=docMeta()||KHO.meta; return themBoc(loai,mk,chot); }); if(KHO.tt==='thuong'&&loai==='xem') return kho.mo(mk); },
  thuMK:async mk=>{ const m=docMeta(), x=m&&mk?await thuBoc(mk,m):null; return x?x.boc.loai:''; },     // 'xem' | 'qt' | '' (không mở được)
  boKhoCu(){ NGAN.forEach(xoaNgan); if(KHO.lech){ KHO_DS.forEach(k=>xoa0(k+DUOI)); xoa0(KHO_META); } }
};
if(g.addEventListener&&g.localStorage) g.addEventListener('storage',e=>{ if(KHO.tt!=='mo'||!e.key||!e.key.endsWith(DUOI)) return; const k=e.key.slice(0,-DUOI.length); if(!KHO_DS.includes(k)||KHO.ban.has(k)) return;
  if(e.newValue==null) KHO.m.delete(k); else moChu(k,e.newValue).then(v=>{ if(!KHO.ban.has(k)) KHO.m.set(k,v); }).catch(()=>{}); });     // trang kia vừa ghi

/* ---------- 4. Tự khóa khi không dùng (tính chung cho mọi thẻ đang mở của app) ---------- */
const HD_KEY=TT0+'hoatdong', KHOA_MS=10*60000, NHAC_MS=9*60000;
const docHD=()=>{ let a=+doc0(HD_KEY)||0, b=0; try{ b=+g.sessionStorage.getItem(HD_KEY)||0; }catch(e){} return Math.min(Math.max(a,b),Date.now()); };
const ghiHD=()=>{ const t=String(Date.now()); ghi0(HD_KEY,t); try{ g.sessionStorage.setItem(HD_KEY,t); }catch(e){} };
const TK={bat:false, khoa:false, o:null, luc:0};
const tuKhoa={
  get dangKhoa(){ return TK.khoa; }, ghi:ghiHD, quaLau:()=>Date.now()-docHD()>=KHOA_MS,
  /* o: {ten, kiem(mk)→''|'xem'|'qt', canQT()→bool, mien()→bool, khiKhoa(), khiMo(vai,mk)} */
  batDau(o){ if(TK.bat) return; TK.bat=true; TK.o=o; ghiHD(); TK.luc=Date.now(); const d=g.document;
    const cham=()=>{ if(TK.khoa) return; const n=Date.now(); if(n-TK.luc<3000&&!d.getElementById('tkNhac')) return; if(tuKhoa.quaLau()&&!o.mien()) return khoaManHinh(); TK.luc=n; ghiHD(); boNhac(); };
    ['pointerdown','pointermove','keydown','wheel','touchstart','scroll'].forEach(x=>d.addEventListener(x,cham,{passive:true,capture:true}));
    const xet=()=>{ if(TK.khoa) return; if(o.mien()) return boNhac(); const c=Date.now()-docHD(); if(c>=KHOA_MS) khoaManHinh(); else if(c>=NHAC_MS) nhacKhoa(Math.ceil((KHOA_MS-c)/1000)); else boNhac(); };
    setInterval(xet,5000); d.addEventListener('visibilitychange',xet); g.addEventListener('pageshow',xet); g.addEventListener('focus',xet); }
};
function boNhac(){ const n=g.document.getElementById('tkNhac'); if(n) n.remove(); }
function nhacKhoa(giay){ const d=g.document; let n=d.getElementById('tkNhac'); if(!n){ n=d.createElement('div'); n.id='tkNhac'; n.setAttribute('role','status');
    n.style.cssText='position:fixed;left:50%;transform:translateX(-50%);bottom:14px;z-index:2147483646;max-width:calc(100vw - 24px);box-sizing:border-box;background:#7c2d12;color:#fff;padding:10px 16px;border-radius:12px;font:600 14px/1.45 system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.35)'; d.body.appendChild(n); }
  n.textContent='⏱ App sẽ tự khóa sau khoảng '+giay+' giây vì không có thao tác. Chạm vào màn hình để dùng tiếp.'; }
function khoaManHinh(){ if(TK.khoa) return; TK.khoa=true; boNhac(); const d=g.document, o=TK.o; try{ o.khiKhoa(); }catch(e){}
  try{ if(d.fullscreenElement) d.exitFullscreen().catch(()=>{}); if(d.activeElement) d.activeElement.blur(); }catch(e){}
  if(!d.getElementById('mkhCss')){ const s=d.createElement('style'); s.id='mkhCss'; s.textContent='html.man-khoa body>*:not(#manKhoa){visibility:hidden!important}html.man-khoa body>*:not(#manKhoa) *{visibility:hidden!important}html.man-khoa,html.man-khoa body{overflow:hidden!important}@media print{html.man-khoa body{display:none!important}}'+
    '#manKhoa{position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:16px;overflow:auto;background:radial-gradient(circle at 50% 30%,#0b3a7a,#03122e 75%);font:15px/1.5 system-ui,"Segoe UI",sans-serif;color:#e6f3ff}'+
    '#manKhoa form{width:min(420px,100%);margin:auto;box-sizing:border-box;background:rgba(6,28,66,.9);border:1px solid rgba(125,211,252,.4);border-radius:18px;padding:22px;display:flex;flex-direction:column;gap:10px;text-align:center}#manKhoa h2{margin:0;font-size:19px;color:#fff}#manKhoa p{margin:0;color:#bcd6f2;font-size:13.5px}'+
    '#manKhoa input{width:100%;box-sizing:border-box;border:1px solid rgba(125,211,252,.5);background:rgba(2,11,31,.7);color:#fff;border-radius:12px;padding:12px 14px;font-size:16px}#manKhoa button{border:0;border-radius:12px;padding:12px;font-size:15px;font-weight:700;color:#fff;cursor:pointer;background:linear-gradient(135deg,#0ea5e9,#1d4ed8)}#manKhoa button.phu{background:none;border:1px solid rgba(125,211,252,.4);font-weight:600;padding:9px}#manKhoa button:disabled{opacity:.55}#manKhoa .l{min-height:21px;color:#fca5a5;font-weight:600;font-size:13.5px}'; d.head.appendChild(s); }
  const qt=o.canQT(), h=d.createElement('div'); h.id='manKhoa'; h.setAttribute('role','dialog'); h.setAttribute('aria-modal','true'); h.setAttribute('aria-label','Màn hình khóa');
  h.innerHTML='<form autocomplete="off"><div style="font-size:34px;line-height:1">🔒</div><h2>App đã tự khóa</h2><p>'+(KHOA_MS/60000)+' phút không có thao tác. Nhập lại mật khẩu để dùng tiếp, việc đang làm dở vẫn còn nguyên.'+(qt?'<br><b>Đang mở quyền quản trị:</b> nhập <b>mật khẩu quản trị</b> để làm tiếp; nhập mật khẩu xem thì app mở lại từ đầu, phần đang nhập dở sẽ mất.':'')+'</p>'+
    '<input type="password" autocomplete="off" aria-label="Mật khẩu" placeholder="'+(qt?'Mật khẩu quản trị':'Mật khẩu')+'"><div class="l" role="alert"></div><button type="submit">🔓 Mở khóa</button><button type="button" class="phu">Thoát ra màn hình đăng nhập</button></form>';
  d.body.appendChild(h); d.documentElement.classList.add('man-khoa'); const i=h.querySelector('input'), l=h.querySelector('.l'), b=h.querySelector('button');
  const dem=setInterval(()=>{ const c=thuSai.chu('xem'); if(c){ l.textContent=c; b.disabled=true; } else if(b.disabled&&!h._dang){ b.disabled=false; l.textContent=''; } },1000);
  h.querySelector('.phu').onclick=()=>g.location.reload();
  h.querySelector('form').onsubmit=async e=>{ e.preventDefault(); const mk=i.value; if(h._dang||thuSai.con('xem')) return; if(!mk){ l.textContent='Hãy nhập mật khẩu.'; return; }
    h._dang=true; b.disabled=true; l.textContent='Đang kiểm tra…'; let v=''; try{ v=await o.kiem(mk); }catch(er){} h._dang=false; b.disabled=false; i.value='';
    if(!v){ l.textContent=thuSai.loi('xem'); i.focus(); return; }
    thuSai.dung('xem'); clearInterval(dem); ghiHD(); TK.luc=Date.now(); TK.khoa=false; h.remove(); d.documentElement.classList.remove('man-khoa'); o.khiMo(v,mk); };
  setTimeout(()=>{ try{ i.focus(); }catch(e){} },60); }

/* Bọc thành một trang hoàn chỉnh (in, lưu PDF, mở bằng Word) */
function trangIn(tieu,than,word){
  return '<!DOCTYPE html><html lang="vi"'+(word?' xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"':'')+'><head><meta charset="utf-8"><title>'+esc(tieu)+'</title>'+
    (word?'<!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom></w:WordDocument></xml><![endif]-->':'')+
    '<style>@page{size:A4 '+(word?'portrait':'landscape')+';margin:15mm 14mm}body{font-family:"Times New Roman",Times,serif;font-size:12.5pt;color:#000;line-height:1.35;margin:0;padding:'+(word?'0':'10px')+'}table{page-break-inside:auto}tr{page-break-inside:avoid}h1,h2{font-family:"Times New Roman",Times,serif}@media screen{body{max-width:1100px;margin:0 auto;padding:24px}}</style></head><body>'+than+'</body></html>';
}
function taiTep(ten,noiDung,kieu){ const b=new Blob([noiDung],{type:kieu}); const a=document.createElement('a'); a.href=URL.createObjectURL(b); a.download=ten; document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); },1500); }
function tenTep(s){ return boDau(s).replace(/[^a-z0-9]+/gi,'_').replace(/^_|_$/g,'').slice(0,80)||'Bao_cao'; }
function inTrang(tieu,than){
  const html=trangIn(tieu,than,false);
  let w=null; try{ w=window.open('','_blank'); }catch(e){}
  if(w&&w.document){ w.document.open(); w.document.write(html); w.document.close(); setTimeout(()=>{ try{ w.focus(); w.print(); }catch(e){} },400); return; }
  const f=document.createElement('iframe'); f.style.cssText='position:fixed;right:0;bottom:0;width:0;height:0;border:0'; document.body.appendChild(f);
  f.contentDocument.open(); f.contentDocument.write(html); f.contentDocument.close(); setTimeout(()=>{ try{ f.contentWindow.focus(); f.contentWindow.print(); }catch(e){} setTimeout(()=>f.remove(),2000); },400);
}
function taiWord(tieu,than){ taiTep(tenTep(tieu)+'.doc','\ufeff'+trangIn(tieu,than,true),'application/msword'); }
function taiCSV(tieu,rows){ const o=x=>'"'+String(x==null?'':x).replace(/"/g,'""')+'"'; taiTep(tenTep(tieu)+'.csv','\ufeff'+rows.map(r=>r.map(o).join(',')).join('\r\n'),'text/csv;charset=utf-8'); }
async function saoChep(t){ try{ await navigator.clipboard.writeText(t); return true; }catch(e){ const a=document.createElement('textarea'); a.value=t; a.style.cssText='position:fixed;left:-9999px'; document.body.appendChild(a); a.select(); let ok=false; try{ ok=document.execCommand('copy'); }catch(_){} a.remove(); return ok; } }

/* ---------- che tên doanh nghiệp, mã số thuế; bỏ văn bản có độ mật (làm ngay khi nhận dữ liệu, trước khi khóa, chia cho đơn vị, gửi email) ----------
   Che bằng "•••". Chạy lại nhiều lần không đổi kết quả. Nhận theo cách viết (Công ty, Hợp tác xã, Tập đoàn, Ngân hàng TM, Hộ kinh doanh… + tên riêng);
   tên riêng tìm được thì che cả chỗ viết tắt, viết không dấu trong cùng văn bản (kể cả tên tệp). */
const CHE='•••';
const gap=s=>[...String(s||'')].map(c=>{ const b=boDau(c); return b.length===c.length?b:c.toLowerCase().slice(0,c.length); }).join('');   // bỏ dấu, giữ nguyên độ dài
const CUM_NGANH=('trach nhiem huu han|mot thanh vien|hai thanh vien|hai thanh vien tro len|thanh vien|co phan|hop danh|tnhh|ctcp|cp|mtv|tmcp|tm|sx|dv|xd|dt|xnk|xdtm|dtxd|bds|vlxd|gt|kd|bt|'+
  'dau tu|phat trien|xay dung|thuong mai|dich vu|san xuat|kinh doanh|cong nghiep|cong nghe|ky thuat|ky thuong|co khi|co dien|dien tu|dien luc|dien|khoang san|khai thac|che bien|nong san|nong nghiep|nong thon|lam san|thuc pham|do uong|'+
  'van tai|vat tai|vat lieu|vat lieu moi|bat dong san|dia oc|nha|do thi|ha tang|giao thong|thuy loi|moi truong|nuoc sach|cap nuoc|thoat nuoc|hang khong|xuat nhap khau|xuat khau|nhap khau|tu van|thiet ke|kien truc|noi that|quan ly|'+
  'giao duc|dao tao|y te|duoc pham|benh vien|may|may mac|det may|giay|nhua|bao bi|in|tai chinh|bao hiem|chung khoan|chung|quoc te|quoc gia|toan cau|tap doan|tong hop|khoa hoc|chinh xac|hoa chat|nang luong|moi|xang dau|dau khi|thuoc la|'+
  'truyen tai|vien thong|phan mem|du lich|khach san|cang|tuyen than|than|thep|go|gach|gom|su|xe|o to|xe may|co gioi|duong bo|dang kiem|phu lieu|thiet bi|linh kien|logistics|nha dat|nha o|va|&').split('|').map(x=>x.split(' ')).sort((a,b)=>b.length-a.length);
// chữ thường gặp ngay sau tên (động từ, từ nối) – gặp là hết tên
const HET_TEN=new Set(('da dang se phai duoc bi co khong chua tai ve theo de do cho cua voi tu den trong tren duoi ngoai sau truoc khi neu thi la lam bang nhu nhung cac moi tung ke nop gui nhan lap xin tra tiep thuc hoan bao yeu kien huong don ra kiem thanh '+
  'quyet trinh cung giai trung thue mua ban giao thu chuyen dung dieu chinh sap tam ngung chap gia han mien giam dia tru ma mst msdn msdn: so ngay nam thang quy lien phuc tham ky ung chiu vi con het nay do nhom du an hoac hay thong ty dong').split(' '));
const CHU_TEN=new Set('gia thanh nam trung lien dung giao an thu minh sau con do hoan dong quy phuc tam trinh huong don bao la ky thang ban hay duoi hoac sap'.split(' '));   // viết HOA cả câu: các chữ này hay nằm trong tên riêng, không coi là hết tên
const VIET_HOA_KHAC=new Set('ubnd hđnd kbnn kcn ccn gpmb gtgt tndn tncn ttđb mst msdn abtc usd vnd vnđ qlda thuế sở bộ cục phòng ban kho dự gcn gcnđkđt'.split(' '));
const DIA_DANH=/^(lang giang|luc nam|luc ngan|yen the|yen dung|viet yen|hiep hoa|tan yen|son dong|tu son|que vo|thuan thanh|gia binh|luong tai|yen phong|tien du|viet nam|vn|bac ninh|bac giang|ha noi|hai phong|hai duong|hung yen|bac kinh|quoc te|tp|vina|group|corp|jsc|ltd|co|mien bac|mien trung|mien nam)$/;
const LOAI_DN=/(?<![\p{L}\p{N}])(tổng\s+công\s+ty|công\s+ty|cty|c\.ty|ctcp|dntn|doanh\s+nghiệp\s+tư\s+nhân|tập\s+đoàn|hợp\s+tác\s+xã|htx|quỹ\s+tín\s+dụng(?:\s+nhân\s+dân)?|ngân\s+hàng\s+(?:tmcp|tnhh|thương\s+mại|tm)|văn\s+phòng\s+đại\s+diện|hộ\s+kinh\s+doanh|hkd)(?![\p{L}\p{N}])/giu;
const TACH_TU=/&amp;|&|[\p{L}\p{N}]+(?:[.'’]?[\p{L}\p{N}]+)*/gu;
/* Đọc tên đứng sau chữ "Công ty…": trả về {het: vị trí hết tên, rieng:[các từ tên riêng]} hoặc null nếu chỉ nói chung ("công ty phải nộp…") */
function docTen(s,tu,loai){
  const hoa=/^[^\p{Ll}]+$/u.test(loai)&&loai.length>3, ds=[]; TACH_TU.lastIndex=tu; let m, truoc=tu;
  while((m=TACH_TU.exec(s))&&ds.length<26){ const giua=s.slice(truoc,m.index); if(!/^[ \t\u00a0]*(?:[-–—/“"‘']?[ \t\u00a0]*)$/.test(giua)) break;
    ds.push({t:m[0], g:gap(m[0]), i:m.index, k:m.index+m[0].length}); truoc=m.index+m[0].length; }
  const cum=i=>{ for(const c of CUM_NGANH) if(c.every((x,j)=>ds[i+j]&&(ds[i+j].g===x||(x==='&'&&ds[i+j].t==='&amp;')))) return c.length; return 0; };
  const laHoa=x=>/^[\p{Lu}\p{N}]/u.test(x.t);
  const dung=x=>hoa||!laHoa(x)?HET_TEN.has(x.g)&&(!hoa||x.t.length>1&&!CHU_TEN.has(x.g)):VIET_HOA_KHAC.has(x.t.toLowerCase());
  let i=0, het=-1, manh=false, nganh=-1; const rieng=[];
  while(i<ds.length){ const n=cum(i);
    if(n){ const chu=laHoa(ds[i]); if(ds[i].g==='tnhh'||ds[i].g==='cp'||ds[i].g==='mtv'||n>1&&/^(co phan|trach nhiem)/.test(ds.slice(i,i+2).map(x=>x.g).join(' '))) manh=true;
      if(chu&&!/^(tnhh|ctcp|cp|mtv|tmcp|co|trach|mot|hai|thanh|hop|va|&)$/.test(ds[i].g)) nganh=ds[i+n-1].k;
      if(rieng.length||het>=0){ // sau tên riêng: cụm ngành nghề viết thường chỉ tính khi còn tên riêng ngay sau đó
        let j=i; while(j<ds.length&&cum(j)) j+=cum(j);
        if(chu||(ds[j]&&/^\p{Lu}/u.test(ds[j].t)&&!dung(ds[j]))) { i+=n; if(rieng.length) het=ds[i-1].k; continue; }
        break; }
      i+=n; continue; }
    const x=ds[i]; if(dung(x)||(x.g==='cong'&&ds[i+1]&&ds[i+1].g==='ty')) break;
    if(laHoa(x)){ rieng.push(x); het=x.k; i++; continue; }
    // chữ thường lạ: chỉ đi tiếp khi đã có "TNHH", "cổ phần"… và còn tên riêng trong 5 từ tới
    if(!manh) break; let j=i; while(j<ds.length&&j-i<5&&!laHoa(ds[j])&&!dung(ds[j])) j++; if(!(ds[j]&&laHoa(ds[j])&&!dung(ds[j]))) break; i=j; }
  if(!rieng.length){ if(nganh<0) return null; het=nganh; }   // tên chỉ gồm chữ ngành nghề viết hoa (Tổng công ty Truyền tải điện Quốc gia)
  const duoi=/^\s*[-–]?\s*\(\s*(?:TNHH|Việt Nam)\s*\)/iu.exec(s.slice(het)); if(duoi) het+=duoi[0].length;
  return {het, rieng};
}
const tenRieng=r=>{ let a=r.map(x=>x.g); for(let doi=true;doi;){ doi=false; for(const n of [2,1]) if(a.length>=n){ if(DIA_DANH.test(a.slice(-n).join(' '))){ a=a.slice(0,-n); doi=true; break; } if(DIA_DANH.test(a.slice(0,n).join(' '))){ a=a.slice(n); doi=true; break; } } } return a; };
function timTen(s,ra){ s=String(s||'').normalize('NFC'); let m; LOAI_DN.lastIndex=0; const cho=[];
  while((m=LOAI_DN.exec(s))){ const loai=m[1], hkd=/^(hộ|hkd)/i.test(loai); let r=docTen(s,LOAI_DN.lastIndex,loai); if(r&&hkd&&r.rieng.length<2) r=null; if(!r) continue;
    cho.push([LOAI_DN.lastIndex,r.het]);
    if(ra){ const a=tenRieng(r.rieng), goc=r.rieng.find(x=>x.g===a[0]); const mot=a.length===1&&goc?goc.t:'';
      if(a.length>1||(mot&&(/^(?=.*\p{Lu})[\p{Lu}\p{N}]{3,}$/u.test(mot)||(mot.length>=5&&gap(mot)===mot.toLowerCase())))) ra.set(a.join(' '),mot&&mot.length<5?mot:'');
      if(a.length>2) for(const c of [a.slice(0,2),a.slice(-2)]){ const t=c.join(' '); if(c.join('').length>5&&!DIA_DANH.test(t)&&!CUM_NGANH.some(y=>y.join(' ')===t)) ra.set(t,''); } }   // tên dài hay được gọi tắt bằng 2 chữ đầu hoặc cuối
    LOAI_DN.lastIndex=r.het; }
  return {s,cho}; }
const MA_THUE=/(?<![\p{L}\p{N}/.,_-])(\d{10}(?:\s?-\s?\d{3})?|\d{12,13})(?![\p{N}/_]|[.,]\d)/gu;
const NHAN_MST=/((?:mã\s+số\s+(?:thuế|doanh\s+nghiệp)|mst|msdn|mã\s+số)\s*(?:là|số|:)?\s*)(\d[\d .]{8,14}\d(?:\s?-\s?\d{3})?)(?![\d/])/giu;
/* Che một chuỗi. dsTen: tên riêng đã tìm thấy trong cả văn bản (Map tên không dấu → chữ gốc nếu là tên viết tắt) */
function cheChuoi(s,dsTen,laTep){
  if(typeof s!=='string'||!s) return s; const t=timTen(s,null); let r=t.s, x='', k=0;
  t.cho.forEach(([a,b])=>{ x+=r.slice(k,a)+' '+CHE; k=b; }); r=x+r.slice(k);
  if(dsTen) for(const [ten,goc] of [...dsTen].sort((a,b)=>b[0].length-a[0].length)){ const g=gap(r), re=new RegExp('(?<![\\p{L}\\p{N}])'+ten.split(' ').map(y=>y.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('[\\s_.-]+')+'(?![\\p{L}\\p{N}])','gu'); let m, o='', c=0;
    while((m=re.exec(laTep?g.replace(/_/g,' '):g))){ const q=r.slice(m.index,m.index+m[0].length); if(goc?q!==goc:!laTep&&(!/^[\p{Lu}\p{N}]/u.test(q)||/(?:xã|phường|huyện|thị xã|thị trấn|thôn|tổ dân phố|tdp|khu phố|sông|núi|cầu|đường|chợ)\s+$/iu.test(r.slice(Math.max(0,m.index-14),m.index)))) continue; o+=r.slice(c,m.index)+CHE; c=m.index+m[0].length; } r=o+r.slice(c); }
  if(laTep) r=r.replace(/(?<![\p{L}\p{N}])((?:công|cong)[ _-]?ty|cty|htx)([ _-]+)(?![•_ -])[^().]*?(?=__|\.|\(|\)|$)/giu,'$1$2'+CHE);
  else r=r.replace(NHAN_MST,'$1'+CHE).replace(MA_THUE,(q,_a,i,ca)=>/(điện\s+thoại|đt|sđt|hotline|liên\s+hệ|zalo|số\s+máy)\D{0,40}$/iu.test(ca.slice(Math.max(0,i-60),i))?q:CHE);
  return r.replace(/•••(?:\s*[-–]?\s*•••)+/g,CHE);
}
/* Văn bản có độ mật: theo cờ của Sổ theo dõi, theo ô độ mật, theo số ký hiệu, tên tệp hoặc trích yếu mở đầu bằng dấu mật */
const CHU_MAT=/^\W*(?:độ\s+)?(?:tuyệt\s+mật|tối\s+mật|mật)\W*$/iu;
function laMat(v){ if(!v) return false; if(v.mat===true||(typeof v.mat==='string'&&/mật|^true$|^x$/i.test(v.mat))) return true;
  if([v.do_mat,v.do_khan,v.nhan,v.loai,v.phan_loai].some(x=>x&&(CHU_MAT.test(String(x))||/^văn bản (?:tuyệt |tối )?mật/i.test(String(x))))) return true;
  if(/[/\-\s(](?:tuyệt\s*mật|tối\s*mật|mật)\)?\s*$/iu.test(String(v.so_ky_hieu||'').normalize('NFC'))) return true;
  if(/^\s*[[(]\s*(?:tuyệt mật|tối mật|mật)\s*[\])]/iu.test(String(v.trich_yeu||'').normalize('NFC'))) return true;
  return (v.tep||[]).some(f=>/[[(]\s*(?:tuyệt mật|tối mật|mật)\s*[\])]|(?:^|[ _-])(?:tuyệt mật|tối mật)(?=[ _.-]|$)/iu.test(String(f&&f.ten||'').normalize('NFC'))); }
const O_GIU=new Set(['id','so_den','so_ky_hieu','don_vi_chu_tri','phoi_hop','loai','phan_loai','trang_thai','tinh_trang_han','thu_muc_url','url','han','han_noi_bo','ngay_van_ban','ngay_nhan','ve_luc']);
function cheVanBan(v){ const ten=new Map(); const duyet=(o,f,khoa)=>typeof o==='string'?f(o,khoa):Array.isArray(o)?o.map(x=>duyet(x,f,khoa)):o&&typeof o==='object'?Object.fromEntries(Object.entries(o).map(([k,x])=>[k,O_GIU.has(k)?x:duyet(x,f,k)])):o;
  duyet(v,(s,k)=>{ if(k!=='ten') timTen(s,ten); return s; }); let doi=!!v.da_che;
  const r=duyet(v,(s,k)=>{ const y=cheChuoi(s,ten,k==='ten'); if(y!==s.normalize('NFC')) doi=true; return y; }); if(doi) r.da_che=true; return r; }
/* Lọc cả gói văn bản đến: bỏ văn bản mật, che tên và mã số thuế, đếm lại */
function locVanBan(d){ if(!d||!Array.isArray(d.van_ban)||d.da_loc) return d; const ds=d.van_ban.filter(v=>!laMat(v)).map(cheVanBan), bo=d.van_ban.length-ds.length;
  const r=Object.assign({},d,{van_ban:ds, da_loc:1}); if(bo){ r.bo_mat=(d.bo_mat||0)+bo; r.tong_so=ds.length; const c={}; ds.forEach(v=>{ if(v.ngay_nhan) c[v.ngay_nhan]=(c[v.ngay_nhan]||0)+1; });
    r.theo_ngay=Object.entries(c).sort((a,b)=>a[0]<b[0]?1:-1).map(([ngay,so_luong])=>({ngay,so_luong})); }
  return r; }

g.VBDC={phienBan:1, locVanBan, cheChuoi, laMat, esc, boDau, norm, homNay, dmy, dm, soNgay, congNgay, thu, THU, THU_N, ngayLam, luiNgayLam, dauTuan, cuoiTuan, kyBaoCao,
  maDV, khoaDV, tenKhoa, TEN_DV, DS_PHONG, DS_DON_VI, dvLienQuan, moKhoaDonVi, coTepKhoaDV, giaiMaKhoa, maHoaKhoa, khoaTuGoc, b64e, b64d, chuanBi, dsViec, dsHop, ttHan, goiY, ngayBatDau, lichViec, thongKeDV, nhanDinh, soKH, laKhanCao,
  LV_VP, LV_VP_KHAC, lvVP, lvVanBan, goiYVP, layTep, kiemMK, loiMK, taoMK, hanDoiMK, thuSai, kho, tuKhoa, ngayKhoaDV, LOAI_BC, baoCao, baoCaoSang, gopTrung, KY_BT, kyBanTin, buoiVe, dauVanBan, trangIn, inTrang, taiWord, taiCSV, taiTep, tenTep, saoChep};
})(window);