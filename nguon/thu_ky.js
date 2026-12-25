/* =====================================================================
   PHẦN 10. PHÒNG THƯ KÝ – chỉ hiện khi đã đăng nhập quản trị
   Nhiều thư ký phối hợp: thư ký chuyên môn → Thư ký phản biện → Thư ký chính → lãnh đạo.
   Mỗi thư ký đọc cùng một bộ số liệu mới nhất (tkyNguCanh) và tự trả về:
     so (số liệu chính) · cau (báo cáo nhanh) · viec (việc phải làm) · dx (đề xuất) · quyet (cần lãnh đạo quyết)
     · pb (phản biện) · nong (điểm nóng) · db (dự báo)
   CHẠY HOÀN TOÀN TRÊN MÁY NGƯỜI DÙNG bằng quy tắc tính toán: KHÔNG gọi AI, KHÔNG gửi số liệu ra ngoài
   (Quy chế ATTT 1225/QĐ-CT; muốn thêm AI phải có phê duyệt và hỏi người dùng trước).
   ===================================================================== */
PHAN.tk={so:10, ten:'Phòng Thư ký', mau:'--p1'};
const TKY_KEY='dashboardDieuHanhBacNinh2026_thuky';      // sổ yêu cầu đột xuất (khóa trên máy, có trong KHO_DS)
const TKY_LUONG_KEY='dashboardDieuHanhBacNinh2026_luongviec';      // bước xử lý, chuyển thư ký, ghi chú từng việc (khóa trên máy, có trong KHO_DS)
const TKY={r:null, tab:'A', kieu:'mh', buoc:'tat', loctk:'', sel:null, lui:[], loc:'hom', het:false, mo:null, cho:false, gon:true, bc:null, daThay:null, bn:null, layLuc:{},
  f:{yc:'', ld:'', han:'', gap:false, dv:'', xa:[], muc:new Set(), tay:new Map(), bang:true, dx:true, pb:true}};
const laThuKy=()=>!laDV()&&!CHIA_SE&&!!qtHash()&&daMoQT();
const TKY_LA=['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII','XIV','XV','XVI','XVII','XVIII','XIX','XX','XXI','XXII','XXIII','XXIV'];

/* ---------- Tiện ích ---------- */
const tkyNgan=(s,n)=>{ s=String(s||'').replace(/\s+/g,' ').trim(); return s.length>n?s.slice(0,n-1).trimEnd()+'…':s; };
const tkyDon3=o=>Math.max(o.tuan,o.hom+o.s3);      // số việc đến hạn mấy ngày tới của một đơn vị
const tkyLiet=(ds,f,n=5,ten='đơn vị')=>ds.slice(0,n).map(f).join(', ')+(ds.length>n?` và ${ds.length-n} ${ten} khác`:'');
const tkyChu=h=>{ const d=document.createElement('div'); d.innerHTML=String(h).replace(/<br\s*\/?>/gi,' · '); return d.textContent.replace(/\s+/g,' ').trim(); };
const tkyTach=s=>String(s||'').split(/\s*[;,\n]\s*/).map(x=>x.trim()).filter(Boolean);
const tkyTenDV=id=>TEN_NGAN_DV[id]||TEN_DAY[id]||VBDC.tenKhoa(id,''), tkyDV=id=>esc(tkyTenDV(id));     // tên ngắn cho dễ đọc
const tkyMoi=ma=>({ma, tt:'na', ngay:null, trong:'', chot:'', nhan:'', so:[], cau:[], viec:[], dx:[], quyet:[], pb:[], nong:[], db:[]});
const tkyThemViec=(r,o)=>r.viec.push(Object.assign({tk:r.ma, khi:'dd', gap:false, khan:'', nd:'', lam:'', dv:'', mas:[], han:null, gio:'', goc:'', k:'', diem:0, b0:'nhan', moc:[], nk:[]},o));
const tkyTe=(...m)=>{ const T=['na','done','good','warn','bad']; return m.filter(Boolean).reduce((a,b)=>T.indexOf(b)>T.indexOf(a)?b:a,'na'); };
const TKY_TT={bad:'Chậm nhiều',warn:'Cần chú ý',good:'Đúng tiến độ',done:'Đạt',na:'Chưa có số liệu'};

/* Dự báo cả năm của số lũy kế (triệu đồng): nhịp từ kỳ so sánh đến nay, kéo tới 31/12 */
function tkyDuBao(ten,x,ngayB,n0){
  if(!x||x.lk==null||!x.dt) return null; const con=x.dt-x.lk, conNgay=diffDays(n0,n0.slice(0,4)+'-12-31'); const o={ten, lk:x.lk, dt:x.dt, p:x.pDT, con:Math.max(0,con), conNgay};
  if(con<=0){ o.m='done'; o.t=`<b>${ten}</b>: đã đạt dự toán (${fmtPct(x.pDT)}).`; return o; }
  if(conNgay<=0){ o.m='bad'; o.t=`<b>${ten}</b>: hết năm còn thiếu ${tyDong(con)} tỷ so dự toán.`; return o; }
  o.can=con/conNgay; const n=ngayB&&ngayB.slice(0,4)===n0.slice(0,4)?diffDays(ngayB,n0):0;
  if(x.dB!=null&&x.dB>=0&&n>=5){ o.nhip=x.dB/n; o.cuoi=(x.lk+o.nhip*conNgay)/x.dt; }
  o.m=o.cuoi==null?null:o.cuoi>=1?'good':o.cuoi>=0.95?'warn':'bad';
  o.t=`<b>${ten}</b>: còn phải thu ${tyDong(con)} tỷ trong ${conNgay} ngày (${fmtDM(n0)} đến 31/12), bình quân <b>${tyDong(o.can)}</b> tỷ/ngày`+(o.nhip!=null?`; nhịp thu từ ${fmtDM(ngayB)} là ${tyDong(o.nhip)} tỷ/ngày → ước cả năm đạt <b>${fmtPct(o.cuoi)}</b> dự toán`:'')+'.';
  return o;
}

/* ---------- Bộ số liệu dùng chung: luôn lấy kỳ mới nhất, không phụ thuộc ngày đang chọn ở các phần ---------- */
function tkyNguCanh(){
  const hom=homNayVN(), an=(ten,f,mac=null)=>{ try{ return f(); }catch(e){ console.warn('Thư ký –',ten,e); return mac; } };
  const C=tamUI({ky:{},ss:{},ktLoai:{},mauB:'ALL',xaCT:'T',xaTCS:''},()=>({ns:an('ns',moHinhNS), xa:an('xa',moHinhXa), cd:an('cd',moHinhCD), hlA:an('hlA',moHinhA), hlB:an('hlB',moHinhB),
    ktn:an('ktn',()=>moHinhKT('ktn')), ktc:an('ktc',()=>moHinhKT('ktc')), no:an('no',moHinhNo), T:an('dv',tongHopDV)}));
  const c=VBDC.cuoiTuan(hom), b=addDays(hom,3);
  Object.assign(C,{hom, mai:addDays(hom,1), den:c>b?c:b, cai:D().caiDat, vb:null});     // “trong tuần”: đến Chủ nhật, ít nhất 3 ngày tới
  if(VBD.full) C.vb=an('vb',()=>{ const G=VBDC.chuanBi(VBD.full,hom), DS=VBDC.gopTrung(G), viec=VBDC.dsViec(DS,hom), hop=VBDC.dsHop(DS); return {DS, viec, tk:VBDC.thongKeDV(viec,hop,hom), bt:VBDC.baoCaoSang(G,hom,{}), luc:VBD.full.cap_nhat_luc||null}; });
  C.hop=an('hop',dsHop,[]); C.chidao=an('cdao',dsChiDao,[]); C.tin=an('tin',dsTin,[]); C.so=docJSON(TKY_KEY,[]); C.luong=docJSON(TKY_LUONG_KEY,{});
  return C;
}

/* =====================================================================
   CÁC THƯ KÝ CHUYÊN MÔN
   ===================================================================== */
/* ---------- Văn bản, nhiệm vụ ---------- */
function tkyVanBan(C){
  const r=tkyMoi('vb'), K=C.vb, hom=C.hom; if(!K){ r.trong=!CO_VBD?'Chỉ có khi mở app qua trang web.':esc(VBD.loi||'Đang tải văn bản đến…'); return r; }
  const chuaDV=v=>!v.don_vi_chu_tri||/^\s*(chưa xác định|chưa phân|cần thư ký)/i.test(v.don_vi_chu_tri), dvTen=t=>(!/^KT/.test(t.ma||'')&&TEN_NGAN_DV[t.ma]||VBDC.tenKhoa(t.ma,t.dv))+(t.xn||!t.ma||/^X:chua/.test(t.ma)?'':' (dự kiến)');
  const coHop=t=>t.v._hop&&t.v._hop.ngay>=hom&&(t.chung||/(dự|tham gia) (cuộc |buổi )?(họp|hội nghị)|tham dự|cử .{0,30}(dự|họp)/i.test(t.nd));     // việc dự họp: Thư ký Lịch họp lo
  const chua=K.DS.filter(v=>!v.mat&&chuaDV(v)&&v.trang_thai!=='Chỉ để biết'&&v.trang_thai!=='Hoàn thành'&&((v.ngay_nhan||'')>=addDays(hom,-14)||(v._han&&v._han>=hom)));
  const mo=K.viec.filter(t=>!t.xong&&!coHop(t)); let nay=0, duyet=0, tuan=0, khan=0;
  for(const t of mo){ const v=t.v; let khi='', lam='';
    if(t.han===hom){ khi='hom'; lam='Hoàn thành, trình ký và gửi trong ngày'; nay++; }
    else if(t.han&&t.nb&&(t.nb===hom||t.quaNB)){ khi='hom'; lam=t.quaNB?`Đã qua hạn nội bộ ${VBDC.dm(t.nb)}: trình lãnh đạo duyệt ngay`:'Hạn nội bộ hôm nay: trình lãnh đạo duyệt'; duyet++; }
    else if(t.han&&t.han<=C.den){ khi='tuan'; lam='Đôn đốc đơn vị'+(t.nb&&t.nb>hom?`, trình duyệt trước ${VBDC.dm(t.nb)}`:' hoàn thành trước hạn'); tuan++; }
    else if(t.khan&&!chua.includes(v)&&(t.han||(v.ngay_nhan||'')>=addDays(hom,-7))){ khi='sau'; lam=t.han?'Văn bản khẩn: ưu tiên xử lý sớm':'Văn bản khẩn, không nêu hạn: xin ý kiến lãnh đạo về hạn'; }
    else continue;
    if(t.khan) khan++;
    tkyThemViec(r,{khi, gap:!!t.khan, khan:v.do_khan||'', nd:esc(t.nd), lam, dv:esc(dvTen(t)), mas:[t.ma], han:t.han, k:v.so_den||'', lvr:tkyLvVP(v), diem:t.diem, b0:khi==='hom'&&t.han!==hom?'duyet':t.xn?'lam':'nhan', ty:esc(v.trich_yeu||''),
      moc:[['Ngày văn bản',v.ngay_van_ban],['Đến cơ quan thuế',v.ngay_nhan],['Hạn nội bộ, trình duyệt',t.nb],['Hạn hoàn thành',t.han]],
      goc:`${esc(VBDC.soKH(v))}${v.noi_gui?' – '+esc(v.noi_gui):''}`, ngayVB:v.ngay_van_ban||null, ngayDen:v.ngay_nhan||null}); }
  if(chua.length){ const kh=chua.some(v=>v._khan); tkyThemViec(r,{khi:'hom', gap:kh, khan:kh?'Có văn bản khẩn':'', nd:`Trình phân công <b>${chua.length}</b> văn bản chưa có đơn vị chủ trì: ${tkyLiet(chua,v=>esc(VBDC.soKH(v)),6,'văn bản')}`, lam:'Trình lãnh đạo phân công trong ngày', dv:'Văn phòng', diem:70});
    r.quyet.push(`Phân công đơn vị chủ trì cho <b>${chua.length} văn bản</b>: ${tkyLiet(chua,v=>`${esc(VBDC.soKH(v))} (${esc(tkyNgan(v.trich_yeu||'chưa có trích yếu',70))})`,4,'văn bản')}.`); }
  const moiHom=K.DS.filter(v=>v.ngay_nhan===hom).length, B=K.bt;
  r.ngay=K.luc?String(K.luc).slice(0,10):null; r.luc=K.luc; r.tt=khan||nay?'bad':duyet||chua.length||tuan?'warn':'good'; r.nhan=khan||nay?'Có việc gấp':duyet||chua.length||tuan?'Có việc phải làm':'Không có việc gấp';
  r.so=[{ten:'Phải xong hôm nay',v:nay,m:nay?'bad':''},{ten:'Dự thảo cần duyệt',v:duyet,m:duyet?'warn':''},{ten:'Khẩn, hỏa tốc còn việc',v:khan,m:khan?'bad':''},{ten:`Đến hạn đến ${VBDC.dm(C.den)}`,v:tuan},{ten:'Văn bản nhận hôm nay',v:moiHom},{ten:'Chưa phân đơn vị',v:chua.length,m:chua.length?'warn':''}];
  r.chot=`${nay} việc phải xong hôm nay, ${duyet} dự thảo cần duyệt; ${tuan} việc khác đến hạn đến ${VBDC.dm(C.den)}.`;
  r.cau.push(`Văn bản đến: <b>${nay}</b> nhiệm vụ phải hoàn thành hôm nay, <b>${duyet}</b> dự thảo cần lãnh đạo duyệt, <b>${tuan}</b> nhiệm vụ khác đến hạn đến ${fmtDate(C.den)}${khan?`, trong đó <b>${khan}</b> nhiệm vụ khẩn, hỏa tốc`:''}. Hôm nay nhận ${moiHom} văn bản; ${chua.length} văn bản chưa phân đơn vị chủ trì.`);
  const nayDV={}; r.viec.filter(x=>x.khi==='hom'&&x.han===hom).forEach(x=>{ (nayDV[x.dv]=nayDV[x.dv]||[]).push(`${x.goc.split(' – ')[0]} (${esc(tkyNgan(tkyChu(x.nd),90))})`); });
  Object.entries(nayDV).forEach(([dv,a])=>r.dx.push(`Yêu cầu <b>${dv}</b> hoàn thành, trình ký và gửi trong ngày: ${a.join('; ')}.`));
  (B&&B.cd||[]).filter(s=>!/^(Cử thành phần|Không có việc gấp|Bố trí thời gian duyệt|Yêu cầu <b>|Văn phòng trình phân công)/.test(s)).forEach(s=>r.dx.push(s.replace(/(Thuế cơ sở \d+) thành phố Bắc Ninh/g,'$1')));
  if(duyet) r.quyet.push(`Duyệt <b>${duyet} dự thảo</b> theo hạn nội bộ: ${tkyLiet(r.viec.filter(x=>x.khi==='hom'&&x.han&&x.han!==hom),x=>`${x.goc.split(' – ')[0]} – ${x.dv}`,5,'dự thảo').replace(/<\/?b>/g,'')}.`);
  const dkGap=mo.filter(t=>t.han&&diffDays(hom,t.han)<=3&&!t.xn&&t.ma&&!/^X:chua/.test(t.ma)); if(dkGap.length) r.pb.push({lv:'warn',t:`${dkGap.length} việc còn không quá 3 ngày nhưng đơn vị chủ trì mới là <b>dự kiến</b>: chưa ai chịu trách nhiệm chính thức, cần xác nhận trên Sổ theo dõi trước khi đôn đốc.`});
  const tai=K.tk.filter(o=>o.ma!=='X:chua-phan'&&tkyDon3(o)>=5).sort((a,b)=>tkyDon3(b)-tkyDon3(a))[0]; if(tai) r.pb.push({lv:'warn',t:`<b>${esc(TEN_NGAN_DV[tai.ma]||tai.ten)}</b> dồn nhiều việc nhất mấy ngày tới (${tkyDon3(tai)} việc đến hạn): nên hỏi đơn vị việc nào có nguy cơ trễ, san bớt hoặc xin gia hạn sớm.`});
  const khHan=mo.filter(t=>t.khan&&!t.han&&(t.v.ngay_nhan||'')>=addDays(hom,-7)); if(khHan.length) r.pb.push({lv:'warn',t:`${khHan.length} nhiệm vụ khẩn không nêu hạn: ${tkyLiet(khHan,t=>esc(VBDC.soKH(t.v)),4,'văn bản')}. Cần chốt hạn để không bị bỏ sót.`});
  const soat=K.DS.filter(v=>v.can_ra_soat&&v._han&&v._han>=hom).length; if(soat) r.pb.push({lv:'info',t:`${soat} văn bản còn hạn được đánh dấu “cần rà soát”: đối chiếu tệp gốc trước khi báo cáo.`});
  const cs=r.viec.filter(v=>v.k&&(C.luong[tkyMaViec(v)]||{}).b==='xong'); if(cs.length) r.pb.push({lv:'warn',t:`${cs.length} việc đã ghi xong ở Phòng Thư ký nhưng Sổ theo dõi chưa ghi hoàn thành: ${tkyLiet(cs,v=>v.goc.split(' – ')[0],4,'văn bản')}. Cần cập nhật Sổ.`});
  const cu=K.luc?(Date.now()-new Date(K.luc))/36e5:0; if(cu>30) r.pb.push({lv:'warn',t:`Sổ theo dõi cập nhật đã hơn ${Math.floor(cu)} giờ: có thể thiếu văn bản mới.`});
  return r;
}
/* ---------- Lịch họp ---------- */
function tkyHop(C){
  const r=tkyMoi('hop'), ds=C.hop.filter(h=>h.sap&&h.ngay<=(C.den>addDays(C.hom,7)?C.den:addDays(C.hom,7))&&!(h.ngay===C.hom&&phutToi(h)!=null&&phutToi(h)<-180)); if(!C.hop.length&&!VBD.full&&!TIN.full){ r.trong=CO_VBD?'Đang tải lịch họp…':'Chỉ có khi mở app qua trang web.'; return r; }
  r.ngay=C.hom; const hom=ds.filter(h=>h.c===0), mai=ds.filter(h=>h.c===1), chua=ds.filter(h=>!h.daPC); const nh=h=>`${h.gio?h.gio+' ':''}${VBDC.thu(h.ngay)} ${VBDC.dm(h.ngay)}`;
  for(const h of ds){ const gan=h.c<=1, khi=h.c===0||(!h.daPC&&h.c<=2)?'hom':h.ngay<=C.den?'tuan':'sau'; const dv=h.pc.dv?tenDVChon(maDVChung(h.pc.dv)||h.pc.dv):(h.dvDuKien?h.dvDuKien+' (dự kiến)':'');
    tkyThemViec(r,{khi, gap:gan&&!h.daPC, khan:gan&&!h.daPC?'Chưa phân công':'', nd:`Họp ${esc(nh(h))}${h.dd?(/^theo /i.test(h.dd)?', địa điểm ':' tại ')+esc(tkyNgan(/^theo /i.test(h.dd)?h.dd.charAt(0).toLowerCase()+h.dd.slice(1):h.dd,80)):''}: ${esc(tkyNgan(h.noiDung||h.so,160))}`, lam:!h.daPC?'Trình phân công lãnh đạo dự, đơn vị chuẩn bị':gan?`Kiểm tra tài liệu, nhắc thành phần dự${(h.pc.ld||[]).length?' ('+esc(h.pc.ld.join(', '))+')':''}`:'Theo dõi đơn vị chuẩn bị nội dung',
      dv:esc(dv||'Văn phòng'), mas:[maDVChung(h.pc.dv||h.dvDuKien||'')], han:h.ngay, gio:h.gio||'', goc:esc([h.so,h.noiMoi].filter(Boolean).join(' – ')), hop:h.id, ld:(h.pc.ld||[]).join('; '), k:h.soDen||'', ngayVB:h.ngayVB||null, diem:95-h.c*5, b0:h.daPC?'lam':'nhan', moc:[['Ngày văn bản',h.ngayVB],['Ngày họp',h.ngay]]}); }
  if(chua.length) r.quyet.push(`Phân công lãnh đạo dự, đơn vị chuẩn bị cho <b>${chua.length} cuộc họp</b>: ${tkyLiet(chua,h=>`${esc(nh(h))} (${esc(tkyNgan(h.noiDung||h.so,60))})`,4,'cuộc họp')}.`);
  if(hom.length||mai.length) r.dx.push(`Trước giờ họp: chốt thành phần dự, tài liệu, ý kiến phát biểu cho ${hom.length+mai.length} cuộc họp hôm nay và ngày mai.`);
  r.tt=chua.some(h=>h.c<=1)?'bad':ds.length?'warn':'good'; r.nhan=chua.some(h=>h.c<=1)?'Chưa phân công':ds.length?'Có lịch họp':'Không có họp';
  r.so=[{ten:'Họp hôm nay',v:hom.length,m:hom.length?'warn':''},{ten:'Họp ngày mai',v:mai.length},{ten:'Trong 7 ngày tới',v:ds.length},{ten:'Chưa phân công',v:chua.length,m:chua.length?'bad':''}];
  r.chot=ds.length?`${hom.length} cuộc họp hôm nay, ${mai.length} ngày mai; ${chua.length} cuộc chưa phân công.`:'Không có cuộc họp trong 7 ngày tới.';
  r.cau.push(ds.length?`Lịch họp: <b>${hom.length}</b> cuộc hôm nay, <b>${mai.length}</b> cuộc ngày mai, ${ds.length} cuộc trong 7 ngày tới; <b>${chua.length}</b> cuộc chưa phân công lãnh đạo dự, đơn vị chuẩn bị.`:'Không có cuộc họp trong 7 ngày tới.');
  const phut=h=>{ const m=/^(\d{1,2}):(\d{2})/.exec(h.gio||''); return m?+m[1]*60+ +m[2]:null; };
  for(let i=0;i<ds.length;i++) for(let j=i+1;j<ds.length;j++){ const a=ds[i], b=ds[j], x=phut(a), y=phut(b); if(a.ngay!==b.ngay||x==null||y==null||Math.abs(x-y)>=120) continue;
    const chung=(a.pc.ld||[]).filter(t=>(b.pc.ld||[]).some(s=>norm(s)===norm(t))); r.pb.push(chung.length?{lv:'bad',t:`<b>${esc(chung.join(', '))}</b> bị trùng lịch: ${esc(nh(a))} (${esc(a.so)}) và ${esc(nh(b))} (${esc(b.so)}). Cần đổi người dự.`}:{lv:'warn',t:`Hai cuộc họp sát giờ nhau: ${esc(nh(a))} (${esc(a.so)}) và ${esc(nh(b))} (${esc(b.so)}). Không phân công cùng một lãnh đạo.`}); }
  const thieu=ds.filter(h=>h.c<=2&&(!h.gio||!h.dd)); if(thieu.length) r.pb.push({lv:'warn',t:`${thieu.length} cuộc họp gần chưa đủ giờ hoặc địa điểm: ${tkyLiet(thieu,h=>esc(h.so),4,'cuộc')}. Kiểm tra lại giấy mời.`});
  return r;
}
/* ---------- Chỉ đạo của lãnh đạo ---------- */
function tkyChiDao(C){
  const r=tkyMoi('cdao'), hom=C.hom; if(!C.chidao.length){ if(!TIN.full&&!DB.du){ r.trong=CO_VBD?'Đang tải chỉ đạo…':'Chỉ có khi mở app qua trang web.'; return r; } r.tt='good'; r.nhan='Không có việc'; r.ngay=hom; r.chot='Chưa có chỉ đạo nào đang theo dõi.'; r.cau.push(r.chot); return r; }
  const ds=C.chidao.map(c=>{ const ct=tkyTach(c.ct), ht=tkyTach(c.ht); return Object.assign({},c,{_ct:ct, _han:ganNgay(c.han), _giao:ganNgay(String(c.luc||'').slice(0,10))||ganNgay(c.luc), _xong:ht.length>0&&ht.length>=ct.length, _ht:ht.length}); });
  const mo=ds.filter(c=>!c._xong&&!(c._han&&c._han<addDays(hom,-30))&&!(!c._han&&c._giao&&c._giao<addDays(hom,-60))), chuaNhan=mo.filter(c=>!c.tn&&!c.ht), qua=mo.filter(c=>c._han&&c._han<hom), nay=mo.filter(c=>c._han===hom);
  for(const c of mo){ const tre=c._han&&c._han<hom, cham=!c.tn&&!c.ht&&c._giao&&c._giao<VBDC.luiNgayLam(hom,1); const khi=tre||c._han===hom||cham?'hom':c._han&&c._han<=C.den?'tuan':'sau';
    tkyThemViec(r,{khi, gap:!!(tre||c._han===hom), khan:tre?'Qua hạn':'', nd:`Chỉ đạo${c.ld?' của '+esc(String(c.ld).replace(/^đ\/c:?\s*/i,'').replace(/\s*-.*$/,'')):''}: ${esc(tkyNgan(c.nd||c.goc,170))}`, lam:tre?'Chưa thấy báo hoàn thành trên Sheet: xác minh, yêu cầu báo cáo':cham?'Đơn vị chưa tiếp nhận: nhắc tiếp nhận':c._han===hom?'Đến hạn hôm nay: yêu cầu báo cáo kết quả':'Theo dõi tiến độ', dv:esc(c.ct||''), mas:c._ct.map(maDVChung), han:c._han, ld:tachLD(c.ld).join('; '), goc:esc(tkyNgan(c.goc,90)), diem:tre?90:c._han===hom?88:40, b0:c.tn||c.ht?'lam':'nhan', moc:[['Ngày chỉ đạo',c._giao],['Hạn',c._han]]}); }
  r.ngay=hom; r.tt=qua.length||nay.length?'bad':mo.length?'warn':'good'; r.nhan=qua.length||nay.length?'Có việc đến hạn':mo.length?'Đang theo dõi':'Đã xong hết';
  r.so=[{ten:'Đang theo dõi',v:mo.length},{ten:'Đến hạn hôm nay',v:nay.length,m:nay.length?'warn':''},{ten:'Qua hạn, chưa báo xong',v:qua.length,m:qua.length?'bad':''},{ten:'Chưa tiếp nhận',v:chuaNhan.length,m:chuaNhan.length?'warn':''},{ten:'Đã hoàn thành',v:ds.filter(c=>c._xong).length,m:'good'}];
  r.chot=`${mo.length} chỉ đạo đang theo dõi; ${qua.length} qua hạn chưa báo xong, ${chuaNhan.length} chưa tiếp nhận.`; r.cau.push(`Chỉ đạo của lãnh đạo: đang theo dõi <b>${mo.length}</b>, trong đó ${nay.length} đến hạn hôm nay, <b>${qua.length}</b> qua hạn chưa báo hoàn thành, ${chuaNhan.length} chưa có đơn vị tiếp nhận.`);
  if(qua.length) r.dx.push(`Yêu cầu các đơn vị báo cáo kết quả ${qua.length} chỉ đạo đã qua hạn: ${tkyLiet(qua,c=>`${esc(tkyNgan(c.nd||c.goc,60))} (${esc(c.ct||'chưa rõ đơn vị')})`,3,'chỉ đạo')}.`);
  if(chuaNhan.length) r.dx.push(`Nhắc đơn vị xác nhận tiếp nhận ${chuaNhan.length} chỉ đạo trên trang Chidao.`);
  if(qua.length) r.pb.push({lv:'info',t:'Trạng thái hoàn thành do đơn vị tự ghi trên Sheet, dễ quên cập nhật: hỏi lại đơn vị trước khi kết luận là chậm.'});
  const khongHan=mo.filter(c=>!c._han).length; if(khongHan) r.pb.push({lv:'warn',t:`${khongHan} chỉ đạo không có hạn: khó đôn đốc, nên xin lãnh đạo chốt thời hạn.`});
  return r;
}
/* ---------- Truyền thông ---------- */
function tkyTin(C){
  const r=tkyMoi('tt'), hom=C.hom; if(!C.tin.length){ r.trong=TIN.loi?esc(TIN.loi):CO_VBD?'Chưa có bản tin.':'Chỉ có khi mở app qua trang web.'; return r; }
  const ds=C.tin.map(t=>({t, p:phanLoaiTin(t), ngay:t.ngay||''})).filter(x=>x.ngay>=addDays(hom,-6)&&x.ngay<=hom), qt=ds.filter(x=>x.p.muc==='Rất quan trọng').sort((a,b)=>a.ngay<b.ngay?1:-1), chua=qt.filter(x=>!cdCuaTin(x.t).length);
  chua.slice(0,5).forEach(x=>tkyThemViec(r,{khi:x.ngay>=addDays(hom,-1)?'hom':'tuan', nd:`Tin ${esc(x.p.loai.toLowerCase())}: ${esc(tkyNgan(x.t.tieu_de,150))}`, lam:'Trình lãnh đạo xem có cần chỉ đạo không. '+esc(tkyNgan(x.p.viec,120)), dv:esc(tkyNgan(x.p.dx,90))+(x.p.dxTu?' (gợi ý)':''), goc:`${esc(x.p.host||'')} ${VBDC.dm(x.ngay)}`, diem:45}));
  const moi=[...C.tin].map(t=>t.ngay||'').sort().pop(); r.ngay=moi||null; r.tt=chua.length?'warn':'good'; r.nhan=chua.length?'Có tin cần xem':'Không có tin nóng';
  r.so=[{ten:'Tin trong 7 ngày',v:ds.length},{ten:'Rất quan trọng',v:qt.length},{ten:'Chưa có chỉ đạo',v:chua.length,m:chua.length?'warn':''}]; r.chot=`${qt.length} tin rất quan trọng trong 7 ngày, ${chua.length} tin chưa có chỉ đạo.`;
  r.cau.push(`Truyền thông 7 ngày qua: ${ds.length} tin, <b>${qt.length}</b> tin rất quan trọng${qt.length?`: ${tkyLiet(qt,x=>esc(tkyNgan(x.t.tieu_de,90)),3,'tin')}`:''}.`);
  if(chua.length) r.dx.push(`Xem xét giao đơn vị nghiên cứu, triển khai ${chua.length} tin rất quan trọng chưa có chỉ đạo.`);
  const ko=qt.filter(x=>!x.p.ct); if(ko.length) r.pb.push({lv:'warn',t:`${ko.length} tin rất quan trọng không đến từ trang chính thống: đối chiếu văn bản gốc trước khi chỉ đạo.`});
  if(moi&&diffDays(moi,hom)>2) r.pb.push({lv:'info',t:`Tin mới nhất ngày ${fmtDate(moi)}: bản tin có thể chưa cập nhật.`});
  return r;
}
/* ---------- Thu ngân sách ---------- */
function tkyNS(C){
  const r=tkyMoi('ns'), M=C.ns, st=M&&M.st, dv=M&&M.dv; if(!st&&!dv){ r.trong='Chưa có biểu thu NSNN.'; return r; }
  r.ngay=(st||dv).ngay; const ch=C.cai.nsCham;
  if(st){ const T=st.tong, N=st.noiDia, SD=st.sdd, TP=st.thuePhi, G=N||T||TP;
    [['Tổng thu NSNN',T],['Thu nội địa',N],['Tiền sử dụng đất',SD],['Thuế, phí',TP]].forEach(([ten,x])=>x&&r.so.push({ten, v:tyDong(x.lk)+' tỷ', phu:`${fmtPct(x.pDT)} dự toán${x.pCK!=null?` · ${fmtPct(x.pCK)} cùng kỳ`:''}`, m:x.mau}));
    r.tt=G?G.mau:'na'; if(['done','good'].includes(r.tt)&&(TP&&['warn','bad'].includes(TP.mau)||SD&&SD.mau==='bad')) r.tt='warn';
    r.chot=[N&&`Thu nội địa ${tyDong(N.lk)} tỷ, ${fmtPct(N.pDT)} dự toán`,TP&&`thuế, phí ${fmtPct(TP.pDT)}`,SD&&`tiền sử dụng đất ${fmtPct(SD.pDT)}`].filter(Boolean).join('; ')+'.';
    r.cau.push(`Đến ngày <b>${fmtDate(st.ngay)}</b>: `+[T&&`tổng thu NSNN trên địa bàn <b>${tyDong(T.lk)}</b> tỷ đồng (${fmtPct(T.pDT)} dự toán${T.pCK!=null?`, ${fmtPct(T.pCK)} cùng kỳ`:''})`,N&&`thu nội địa <b>${tyDong(N.lk)}</b> tỷ đồng (${fmtPct(N.pDT)} dự toán${N.pCK!=null?`, ${fmtPct(N.pCK)} cùng kỳ`:''})`,SD&&`tiền sử dụng đất <b>${tyDong(SD.lk)}</b> tỷ (${fmtPct(SD.pDT)})`,TP&&`thuế, phí <b>${tyDong(TP.lk)}</b> tỷ (${fmtPct(TP.pDT)})`].filter(Boolean).join('; ')+`; tiến độ thời gian ${fmtPct(st.tg)}.`);
    if(N&&N.dB!=null&&st.ngayB) r.cau.push(`So với ${fmtDate(st.ngayB)}, thu nội địa ${N.dB>=0?'tăng thêm':'giảm'} <b>${tyDong(Math.abs(N.dB))}</b> tỷ đồng.`);
    [['Thu nội địa',N],['Thuế, phí',TP],['Tiền sử dụng đất',SD]].forEach(([ten,x])=>{ const o=tkyDuBao(ten,x,st.ngayB,st.ngay); if(o) r.db.push(o); });
    const kh=st.items.filter(x=>x.loai==='khoan'&&x.dt), xau=kh.filter(x=>x.mau==='bad').sort((a,b)=>(b.conDT||0)-(a.conDT||0));
    if(xau.length){ tkyThemViec(r,{nd:`Đôn đốc ${xau.length} khoản thu chậm nhiều: ${tkyLiet(xau,x=>`<b>${esc(x.ten)}</b> ${fmtPct(x.pDT)} (còn ${tyDong(x.conDT)} tỷ)`,4,'khoản')}`, lam:'Rà soát nguồn thu, giao mốc thu theo tuần', dv:'Các đơn vị quản lý thu', goc:`Biểu theo khoản thu ${VBDC.dm(st.ngay)}`, diem:30});
      r.nong.push({uu:60+xau.length,t:`${xau.length} khoản thu chậm quá ${fmtNum(ch*100)} điểm % so tiến độ thời gian; còn phải thu nhiều nhất: ${esc(xau[0].ten)} (${tyDong(xau[0].conDT)} tỷ).`});
      r.dx.push(`Tập trung các khoản còn phải thu lớn: ${tkyLiet(xau,x=>`${esc(x.ten)} (${tyDong(x.conDT)} tỷ)`,3,'khoản')}; yêu cầu đơn vị quản lý thu báo cáo nguyên nhân và nguồn thu còn lại đến 31/12.`); }
    if(SD&&TP&&SD.pDT!=null&&TP.pDT!=null&&Math.abs(SD.pDT-TP.pDT)>0.1) r.pb.push({lv:'warn',t:SD.pDT>TP.pDT?`Kết quả chung được kéo lên nhờ tiền sử dụng đất (${fmtPct(SD.pDT)}); thuế, phí mới ${fmtPct(TP.pDT)}. Báo cáo nên tách hai phần để không đánh giá quá lạc quan.`:`Thuế, phí đạt ${fmtPct(TP.pDT)} nhưng tiền sử dụng đất chỉ ${fmtPct(SD.pDT)}: hụt thu chủ yếu do đất, cần nêu rõ nguyên nhân khách quan.`});
    const giam=[N,TP,SD].filter(x=>x&&x.pCK!=null&&x.pCK<1&&x.pDT>=st.tg); if(giam.length) r.pb.push({lv:'warn',t:`${giam.map(x=>x===N?'Thu nội địa':x===TP?'Thuế, phí':'Tiền sử dụng đất').join('; ')} đạt tiến độ dự toán nhưng thấp hơn cùng kỳ (${giam.map(x=>fmtPct(x.pCK)).join('; ')}): lãnh đạo có thể hỏi vì sao thu giảm.`});
    const vot=kh.filter(x=>x.pDT>1.3).sort((a,b)=>b.pDT-a.pDT); if(vot.length) r.pb.push({lv:'info',t:`${vot.length} khoản vượt trên 130% dự toán (${tkyLiet(vot,x=>`${esc(x.ten)} ${fmtPct(x.pDT,0)}`,3,'khoản')}): do dự toán giao thấp hay có khoản đột biến? Cần giải thích khi báo cáo.`});
    const lui=r.db.filter(x=>x.cuoi!=null&&x.cuoi<1); if(lui.length){ r.nong.push({uu:75,t:`Theo nhịp thu hiện nay, ${lui.map(x=>`${x.ten.toLowerCase()} ước cả năm đạt ${fmtPct(x.cuoi)}`).join('; ')} dự toán.`}); r.dx.push(`Để kịp dự toán, mỗi ngày phải thu thêm: ${lui.map(x=>`${x.ten.toLowerCase()} ${tyDong(x.can)} tỷ (nhịp hiện nay ${tyDong(x.nhip)} tỷ)`).join('; ')}.`); }
  }
  if(dv){ const xau=dv.rows.filter(x=>!x.na&&x.mauP==='bad').sort((a,b)=>a.pP-b.pP), T=dv.TONG;
    if(!st){ r.tt=T.mau||'na'; r.chot=`Toàn Thuế TP thu ${tyDong(T.thT)} tỷ, ${fmtPct(T.pT)} dự toán.`; r.so.push({ten:'Tổng thu theo đơn vị',v:tyDong(T.thT)+' tỷ',phu:fmtPct(T.pT)+' dự toán',m:T.mau}); }
    if(T) r.cau.push(`Theo đơn vị (đến ${fmtDate(dv.ngay)}): đạt ${fmtPct(T.pT)} dự toán, riêng thuế, phí ${fmtPct(T.pP)}${xau.length?`; <b>${xau.length}</b> đơn vị chậm nhiều về thuế, phí: ${tkyLiet(xau,x=>`${tkyDV(x.id)} ${fmtPct(x.pP)}`,5)}`:''}.`);
    if(xau.length){ tkyThemViec(r,{nd:`Đôn đốc thu thuế, phí: ${tkyLiet(xau,x=>`<b>${tkyDV(x.id)}</b> ${fmtPct(x.pP)}`,6)}`, lam:`Tiến độ thời gian ${fmtPct(dv.tg)}: yêu cầu giải trình và cam kết mốc thu`, dv:tkyLiet(xau,x=>tkyDV(x.id),4), mas:xau.map(x=>x.id), goc:`Biểu theo đơn vị ${VBDC.dm(dv.ngay)}`, diem:32}); r.nong.push({uu:55+xau.length,t:`${xau.length} đơn vị chậm nhiều về thu thuế, phí, thấp nhất ${tkyDV(xau[0].id)} (${fmtPct(xau[0].pP)}).`}); }
    if(st&&st.ngay!==dv.ngay) r.pb.push({lv:'warn',t:`Biểu theo khoản thu đến ${fmtDate(st.ngay)}, biểu theo đơn vị đến ${fmtDate(dv.ngay)}: không ghép hai số này trong cùng một câu báo cáo.`}); }
  return r;
}
/* ---------- 99 xã, phường ---------- */
function tkyXa(C){
  const r=tkyMoi('xa'), X=C.xa; if(!X||X.khong){ r.trong='Chưa có biểu dự toán 99 xã, phường.'; return r; }
  r.ngay=X.n0; const T=X.T, co=X.rows.filter(x=>x.pT!=null), cham=co.filter(x=>x.mT==='bad').sort((a,b)=>(b.conT||0)-(a.conT||0)), dat=co.filter(x=>x.mT==='done').length, dung=co.filter(x=>x.mT==='good').length; r.tt=danhGiaTD(T.pT,X.tg);
  r.so=[{ten:'Thực hiện dự toán',v:fmtPct(T.pT),phu:`${tyDong(T.thT)}/${tyDong(T.dtT)} tỷ`,m:r.tt},{ten:'Riêng thuế, phí',v:fmtPct(T.pP),m:danhGiaTD(T.pP,X.tg)},{ten:'Đạt/vượt dự toán',v:dat+' xã',m:'done'},{ten:'Đúng tiến độ',v:dung+' xã',m:'good'},{ten:'Chậm nhiều',v:cham.length+' xã',m:cham.length?'bad':''}];
  r.chot=`${fmtPct(T.pT)} dự toán; ${cham.length} xã, phường chậm nhiều.`;
  r.cau.push(`Thu trên địa bàn ${X.rows.length} xã, phường đến <b>${fmtDate(X.n0)}</b>: <b>${tyDong(T.thT)}</b>/${tyDong(T.dtT)} tỷ đồng, đạt <b>${fmtPct(T.pT)}</b> dự toán (thuế, phí ${fmtPct(T.pP)}, tiền sử dụng đất ${fmtPct(T.pS)}); ${dat} xã, phường đạt/vượt dự toán, <b>${cham.length}</b> xã, phường chậm nhiều.`);
  if(cham.length){ const theo={}; cham.forEach(x=>{ const k=x.tcs||''; (theo[k]=theo[k]||[]).push(x); }); const nh=Object.entries(theo).sort((a,b)=>b[1].length-a[1].length);
    r.cau.push(`Chậm, còn phải thu nhiều nhất: ${tkyLiet(cham,x=>`${esc(x.ten)} ${fmtPct(x.pT)} (còn ${tyDong(x.conT)} tỷ)`,5,'xã, phường')}.`);
    tkyThemViec(r,{nd:`Đôn đốc ${cham.length} xã, phường chậm nhiều; còn phải thu lớn nhất: ${tkyLiet(cham,x=>`<b>${esc(x.ten)}</b> (${tyDong(x.conT)} tỷ)`,4,'xã, phường')}`, lam:'Thuế cơ sở làm việc với UBND xã, phường về nguồn thu còn lại', dv:tkyLiet(nh.filter(x=>x[0]),x=>`${tkyDV(x[0])} (${x[1].length})`,5), mas:nh.map(x=>x[0]), goc:`Biểu 99 xã ${VBDC.dm(X.n0)}`, diem:28});
    r.nong.push({uu:50+Math.min(20,cham.length/3),t:`${cham.length} xã, phường chậm nhiều; riêng ${Math.min(5,cham.length)} nơi lớn nhất còn phải thu ${tyDong(sum(cham.slice(0,5).map(x=>x.conT)))} tỷ.`});
    r.dx.push(`Ưu tiên ${Math.min(5,cham.length)} xã, phường còn phải thu lớn nhất (chiếm ${fmtPct(chia(sum(cham.slice(0,5).map(x=>x.conT)),T.conT),0)} số còn phải thu) thay vì đôn đốc dàn đều.`); }
  const nho=co.filter(x=>x.mT!=='bad'&&x.mT!=='warn'&&x.mP==='bad'); if(nho.length) r.pb.push({lv:'warn',t:`${nho.length} xã, phường đạt tiến độ chung nhưng thuế, phí chậm nhiều (${tkyLiet(nho,x=>esc(x.ten),4,'nơi')}): kết quả nhờ tiền đất, chưa bền vững.`});
  const lon=[...co].sort((a,b)=>(b.dtT||0)-(a.dtT||0)).slice(0,5), tl=chia(sum(lon.map(x=>x.thT)),T.thT); if(tl>0.4) r.pb.push({lv:'info',t:`5 xã, phường lớn nhất chiếm ${fmtPct(tl,0)} tổng thu: tỷ lệ chung không phản ánh tình hình của đa số xã nhỏ.`});
  return r;
}
/* ---------- Chiến dịch 03, 06 ---------- */
function tkyCD(C){
  const r=tkyMoi('cd'), M=C.cd; if(!M||(!M.ds&&!M.kt)){ r.trong='Chưa có biểu Chiến dịch 03, 06.'; return r; }
  r.ngay=(M.ds||M.kt).ngay; const xau=new Map(), dung=new Set(); let ty=null;
  if(M.ds){ const n=M.ds.ngayB?diffDays(M.ds.ngayB,M.ds.ngay):0;
    for(const k of ['DS1','DS2','DS3']){ const d=M.ds.ds[k]; if(!d) continue; const T=d.T; if(ty==null) ty=T.ty; r.so.push({ten:'Danh sách '+k.slice(2),v:fmtPct(T.ty),phu:`hoàn thành ${fmtNum(T.ht)}/${fmtNum(T.phai)} · tồn ${fmtNum(T.ton)}`,m:T.ty>=1?'done':T.ty>=0.8?'good':T.ty>=0.5?'warn':'bad'});
      r.cau.push(`${k.replace('DS','Danh sách ')}: tỷ lệ quy đổi <b>${fmtPct(T.ty)}</b>, hoàn thành ${fmtNum(T.ht)}/${fmtNum(T.phai)}, còn tồn <b>${fmtNum(T.ton)}</b>${T.dTy!=null?` (${fmtDiem(T.dTy)} so ${fmtDM(M.ds.ngayB)})`:''}.`);
      d.rows.forEach(x=>{ if(x.na) return; if(x.mau==='bad') xau.set(x.id,[...(xau.get(x.id)||[]),`${k} ${fmtPct(x.ty)}`]); if(n&&x.dDiem!=null&&Math.abs(x.dDiem)<1e-9&&(x.ton||0)>0) dung.add(x.id); });
      if(n>=5&&T.dHT>0&&T.ton>0){ const ngay=Math.ceil(T.ton/(T.dHT/n)), xong=addDays(M.ds.ngay,ngay); r.db.push({ten:k,m:xong>M.ds.ngay.slice(0,4)+'-12-31'?'bad':'good',t:`<b>${k.replace('DS','Danh sách ')}</b>: xử lý bình quân ${fmtNum(T.dHT/n,1)} trường hợp/ngày; còn ${fmtNum(T.ton)} trường hợp → ước xong ngày <b>${fmtDate(xong)}</b>.`}); }
      if(T.ty!=null&&T.tyHT!=null&&T.ty-T.tyHT>0.08) r.pb.push({lv:'warn',t:`${k.replace('DS','Danh sách ')}: tỷ lệ quy đổi ${fmtPct(T.ty)} nhưng hoàn thành thực tế chỉ ${fmtPct(T.tyHT)}. Khi báo cáo cần nói rõ là tỷ lệ quy đổi.`}); } }
  if(M.kt){ const T=M.kt.T; r.so.push({ten:'Kiểm tra DN, tổ chức 03',v:fmtPct(T.ty),phu:`${fmtNum(T.ht)}/${fmtNum(T.phai)} · tồn ${fmtNum(T.ton)}`,m:T.ty>=1?'done':T.ty>=0.8?'good':T.ty>=0.5?'warn':'bad'}); r.cau.push(`Kiểm tra DN, tổ chức 03: hoàn thành <b>${fmtPct(T.ty)}</b> (${fmtNum(T.ht)}/${fmtNum(T.phai)}), còn tồn ${fmtNum(T.ton)}.`);
    M.kt.rows.forEach(x=>{ if(!x.na&&x.mau==='bad') xau.set(x.id,[...(xau.get(x.id)||[]),`kiểm tra 03 ${fmtPct(x.ty)}`]); }); const qd=sum(M.kt.rows.map(x=>x.chuaQD)); if(qd>0) r.pb.push({lv:'warn',t:`Còn ${fmtNum(qd)} DN, tổ chức tồn chưa có quyết định kiểm tra: nếu không ban hành sớm sẽ không kịp hoàn thành.`}); }
  const ds=[...xau.entries()].sort((a,b)=>b[1].length-a[1].length); r.tt=r.so.reduce((a,x)=>tkyTe(a,x.m),'na'); if(r.tt==='bad'&&ty>=0.8) r.tt='warn'; r.chot=r.so.map(x=>`${x.ten.replace('Danh sách ','DS').replace('Kiểm tra DN, tổ chức 03','KT 03')} ${x.v}`).join(' · ')+'.';
  if(ds.length){ tkyThemViec(r,{nd:`Đôn đốc Chiến dịch 03, 06: ${tkyLiet(ds,([id,x])=>`<b>${tkyDV(id)}</b> (${x.join(', ')})`,5)}`, lam:'Thấp nhiều so bình quân thành phố: yêu cầu kế hoạch xử lý theo ngày', dv:tkyLiet(ds,x=>tkyDV(x[0]),4), mas:ds.map(x=>x[0]), goc:`Biểu Chiến dịch ${VBDC.dm(r.ngay)}`, diem:30}); r.nong.push({uu:48+ds.length,t:`Chiến dịch 03, 06: ${ds.length} đơn vị thấp nhiều so bình quân, nhiều nhất ${tkyDV(ds[0][0])} (${ds[0][1].join(', ')}).`}); r.dx.push(`Bố trí nhân lực hỗ trợ ${tkyLiet(ds,x=>tkyDV(x[0]),3)}; giao chỉ tiêu xử lý theo ngày cho phần còn tồn.`); }
  if(dung.size) r.pb.push({lv:'bad',t:`${dung.size} đơn vị không tăng điểm so với ${fmtDM(M.ds.ngayB)}: ${tkyLiet([...dung],tkyDV,5)}. Do không làm hay chưa cập nhật số liệu?`});
  const tre=r.db.filter(x=>x.m==='bad'); if(tre.length) r.nong.push({uu:62,t:`Với tốc độ hiện nay, ${tre.map(x=>x.ten.replace('DS','Danh sách ')).join(', ')} không xong trước 31/12.`});
  return r;
}
/* ---------- Hài lòng NNT ---------- */
function tkyHL(C){
  const r=tkyMoi('hl'), A=C.hlA, B=C.hlB, cai=C.cai, coA=A&&A.T&&A.T.pct!=null, coB=B&&B.coDuLieu&&B.BN; if(!coA&&!coB){ r.trong='Chưa có biểu khảo sát hài lòng.'; return r; }
  r.ngay=(A||B).ngay;
  if(coA){ const T=A.T, st=T.status==='overdue'?'bad':T.status, xau=A.rows.filter(x=>['bad','overdue'].includes(x.status)).sort((a,b)=>a.pct-b.pct); r.tt=st; r.so.push({ten:'Cỡ mẫu khảo sát',v:fmtPct(T.pct),phu:`${fmtNum(T.t)}/${fmtNum(T.plan)} NNT · lộ trình ${fmtPct(A.exp)}`,m:st},{ten:'Còn thiếu',v:fmtNum(T.thieu)+' NNT'});
    r.cau.push(`Cỡ mẫu khảo sát đến <b>${fmtDate(A.ngay)}</b>: <b>${fmtNum(T.t)}</b>/${fmtNum(T.plan)} NNT, đạt <b>${fmtPct(T.pct)}</b> (lộ trình ${fmtPct(A.exp)})${T.dT!=null?`, tăng ${fmtNum(T.dT)} so với ${fmtDM(A.nT)}`:''}.`);
    if(xau.length){ tkyThemViec(r,{nd:`Đôn đốc cỡ mẫu khảo sát: ${tkyLiet(xau,x=>`<b>${tkyDV(x.id)}</b> ${fmtPct(x.pct)} (thiếu ${fmtNum(x.thieu)})`,5)}`, lam:'Giao chỉ tiêu phiếu theo ngày cho từng công chức', dv:tkyLiet(xau,x=>tkyDV(x.id),4), mas:xau.map(x=>x.id), goc:`Mẫu 01 ngày ${VBDC.dm(A.ngay)}`, diem:26}); r.nong.push({uu:45+xau.length,t:`Khảo sát hài lòng: ${xau.length} đơn vị chậm nghiêm trọng, thấp nhất ${tkyDV(xau[0].id)} (${fmtPct(xau[0].pct)}).`}); r.dx.push(`Còn thiếu ${fmtNum(T.thieu)} phiếu: ưu tiên thu tại bộ phận một cửa và qua eTax cho ${tkyLiet(xau,x=>tkyDV(x.id),3)}.`); }
    const n=A.nT?diffDays(A.nT,A.ngay):0; if(n>=5&&T.dT>0&&T.thieu>0){ const xong=addDays(A.ngay,Math.ceil(T.thieu/(T.dT/n))); r.db.push({ten:'Cỡ mẫu',m:xong>cai.moc100?'bad':'good',t:`<b>Cỡ mẫu khảo sát</b>: tăng bình quân ${fmtNum(T.dT/n,0)} phiếu/ngày; còn thiếu ${fmtNum(T.thieu)} → ước đủ ngày <b>${fmtDate(xong)}</b> (mốc giao ${fmtDate(cai.moc100)}).`}); }
    const giam=A.rows.filter(x=>x.dT!=null&&x.dT<0); if(giam.length) r.pb.push({lv:'bad',t:`Số phiếu của ${tkyLiet(giam,x=>tkyDV(x.id),4)} giảm so kỳ trước: số lũy kế không thể giảm, cần rà soát biểu.`}); }
  if(coB){ const N=B.BN, xau=B.rows.filter(x=>x.dg.muc==='bad'); const m=N.chiSo<cai.nguongChiSo?'bad':B.csQG!=null&&N.chiSo<B.csQG?'warn':'good'; r.tt=tkyTe(r.tt,m); r.so.push({ten:'Chỉ số hài lòng',v:fmtPct(N.chiSo),phu:B.csQG!=null?`toàn quốc ${fmtPct(B.csQG)}`:'',m},{ten:'Không hài lòng',v:fmtPct(N.khl,2),m:N.khl>=cai.nguongKhl?'warn':'good'});
    r.cau.push(`Chỉ số hài lòng chung (Mẫu 02–05) <b>${fmtPct(N.chiSo)}</b>${B.csQG!=null?` (toàn quốc ${fmtPct(B.csQG)})`:''}; tỷ lệ không hài lòng ${fmtPct(N.khl,2)}${xau.length?`; cần chấn chỉnh: ${tkyLiet(xau,x=>tkyDV(x.id),4)}`:''}.`);
    if(xau.length) r.dx.push(`Yêu cầu ${tkyLiet(xau,x=>tkyDV(x.id),4)} rà soát phiếu “không hài lòng”, liên hệ lại NNT, báo cáo biện pháp khắc phục.`);
    const it=B.rows.filter(x=>x.dg.muc==='it'); if(it.length) r.pb.push({lv:'info',t:`${it.length} đơn vị có quá ít lượt đánh giá: chưa đủ cơ sở để khen, chê.`});
    const tron=B.rows.filter(x=>x.c&&x.c.so>=20&&x.c.chiSo>=0.995); if(tron.length) r.pb.push({lv:'warn',t:`${tkyLiet(tron,x=>tkyDV(x.id),4)} có chỉ số gần 100%: nên gọi kiểm tra ngẫu nhiên vài phiếu để bảo đảm khách quan.`}); }
  r.chot=[coA&&`Cỡ mẫu ${fmtPct(A.T.pct)}`,coB&&`chỉ số hài lòng ${fmtPct(B.BN.chiSo)}`].filter(Boolean).join('; ')+'.'; return r;
}
/* ---------- Kiểm tra (trụ sở NNT, trụ sở CQT) ---------- */
function tkyKT(C,p){
  const r=tkyMoi(p), M=C[p]; if(!M||M.khong||!M.T||M.T.na){ r.trong='Chưa có biểu kiểm tra.'; return r; } const T=M.T, n=p==='ktn', thang=12-(+M.n0.slice(5,7)), xau=M.rows.filter(x=>!x.na&&x.m==='bad').sort((a,b)=>(a.p||0)-(b.p||0));
  r.ngay=M.n0; r.tt=T.m; const phai=n?T.chiTieu:T.dnPhai, da=n?T.daTH:T.dnDa, dvt=n?'cuộc':'DN';
  if(n){ r.so=[{ten:'Thực hiện nhiệm vụ',v:fmtPct(T.p),phu:`${fmtNum(da)}/${fmtNum(phai)} cuộc`,m:T.m},{ten:'Kế hoạch phê duyệt',v:fmtPct(T.pKH),phu:`${fmtNum(T.khTH)}/${fmtNum(T.khPD)} cuộc`,m:T.mKH},{ten:'Số tiền xử lý',v:tyDong(T.tongTien)+' tỷ'},{ten:'Đã nộp NSNN',v:fmtPct(T.pNop),phu:tyDong(T.daNop)+' tỷ',m:muc3(T.pNop,.8,.5)}];
    r.cau.push(`Kiểm tra tại trụ sở NNT lũy kế đến tháng <b>${thangNam(M.n0)}</b>: <b>${fmtNum(da)}</b>/${fmtNum(phai)} cuộc, đạt <b>${fmtPct(T.p)}</b> nhiệm vụ; kế hoạch phê duyệt ${fmtPct(T.pKH)}; xử lý <b>${tyDong(T.tongTien)}</b> tỷ đồng, đã nộp NSNN ${tyDong(T.daNop)} tỷ (${fmtPct(T.pNop)}).`);
    r.chot=`${fmtPct(T.p)} nhiệm vụ, xử lý ${tyDong(T.tongTien)} tỷ, đã nộp ${fmtPct(T.pNop)}.`;
    if(T.pNop!=null&&T.pNop<0.8) r.pb.push({lv:'warn',t:`Số cuộc đạt ${fmtPct(T.p)} nhưng tiền mới vào NSNN ${fmtPct(T.pNop)}: hiệu quả thực là số đã nộp, còn ${tyDong(T.tongTien-T.daNop)} tỷ phải đôn đốc.`});
    if(T.p!=null&&T.pKH!=null&&T.p-T.pKH>0.1) r.pb.push({lv:'warn',t:`Nhiệm vụ đạt ${fmtPct(T.p)} nhưng kế hoạch phê duyệt chỉ ${fmtPct(T.pKH)}: đang làm nhiều cuộc đột xuất, dễ hụt kế hoạch được giao.`});
    const nop=M.rows.filter(x=>!x.na&&x.tongTien>0&&x.pNop!=null&&x.pNop<0.5).sort((a,b)=>(b.tongTien-b.daNop)-(a.tongTien-a.daNop)); if(nop.length) r.dx.push(`Đôn đốc nộp NSNN sau kiểm tra: ${tkyLiet(nop,x=>`${tkyDV(x.id)} còn ${tyDong(x.tongTien-x.daNop)} tỷ`,4)}.`); }
  else { r.so=[{ten:'DN đã kiểm tra',v:fmtPct(T.p),phu:`${fmtNum(da)}/${fmtNum(phai)} DN`,m:T.m},{ten:'Hồ sơ kiểm tra',v:fmtNum(T.hs)},{ten:'Thuế tăng thêm',v:tyDong(T.tienTang)+' tỷ'},{ten:'Hồ sơ chờ giải trình',v:fmtNum(T.choGT),m:T.choGT>0?'warn':''}];
    r.cau.push(`Kiểm tra tại trụ sở CQT lũy kế đến tháng <b>${thangNam(M.n0)}</b>: <b>${fmtNum(da)}</b>/${fmtNum(phai)} DN theo kế hoạch (<b>${fmtPct(T.p)}</b>), ${fmtNum(T.hs)} hồ sơ, tăng thêm ${tyDong(T.tienTang)} tỷ đồng (thuế, chậm nộp, phạt).`); r.chot=`${fmtPct(T.p)} DN theo kế hoạch, ${fmtNum(T.hs)} hồ sơ.`;
    if(T.pCN!=null&&T.pCN>0.9) r.pb.push({lv:'info',t:`${fmtPct(T.pCN,0)} hồ sơ được chấp nhận: xem lại việc chọn hồ sơ rủi ro, tránh kiểm tra dàn trải.`});
    const cho=M.rows.filter(x=>!x.na&&x.choGT>=5).sort((a,b)=>b.choGT-a.choGT); if(cho.length) r.dx.push(`Xử lý dứt điểm hồ sơ chờ giải trình: ${tkyLiet(cho,x=>`${tkyDV(x.id)} (${fmtNum(x.choGT)} hồ sơ)`,4)}.`); }
  const con=Math.max(0,(phai||0)-(da||0)); if(con>0&&thang>0){ const nhip=da/(12-thang), can=con/thang; r.db.push({ten:n?'Kiểm tra trụ sở NNT':'Kiểm tra trụ sở CQT',m:can>nhip*1.15?'bad':can>nhip?'warn':'good',t:`<b>${n?'Kiểm tra trụ sở NNT':'Kiểm tra trụ sở CQT'}</b>: còn ${fmtNum(con)} ${dvt} trong ${thang} tháng, cần ${fmtNum(can,0)} ${dvt}/tháng (bình quân đã làm ${fmtNum(nhip,0)}).`}); }
  if(xau.length){ tkyThemViec(r,{nd:`Đôn đốc ${n?'kiểm tra tại trụ sở NNT':'kiểm tra tại trụ sở CQT'}: ${tkyLiet(xau,x=>`<b>${tkyDV(x.id)}</b> ${fmtPct(x.p)}`,6)}`, lam:`Tiến độ thời gian ${fmtPct(M.tg)}: yêu cầu kế hoạch hoàn thành từng tháng`, dv:tkyLiet(xau,x=>tkyDV(x.id),4), mas:xau.map(x=>x.id), goc:`Biểu kiểm tra tháng ${thangNam(M.n0)}`, diem:26}); r.nong.push({uu:44+xau.length,t:`${n?'Kiểm tra trụ sở NNT':'Kiểm tra trụ sở CQT'}: ${xau.length} đơn vị chậm nhiều, thấp nhất ${tkyDV(xau[0].id)} (${fmtPct(xau[0].p)}).`}); r.dx.push(`Điều phối đoàn kiểm tra, hỗ trợ ${tkyLiet(xau,x=>tkyDV(x.id),3)} để kịp kế hoạch năm.`); }
  return r;
}
/* ---------- Nợ thuế ---------- */
function tkyNo(C){
  const r=tkyMoi('no'), M=C.no, cai=C.cai; if(!M||M.khong||!M.T||M.T.na){ r.trong='Chưa có biểu nợ thuế.'; return r; } const T=M.T; r.ngay=M.n0;
  const vuot=M.rows.filter(x=>!x.na&&x.mCucTT==='bad').map(x=>Object.assign({},x,{du:x.tongNo-cai.cucNoTT*x.tongThu})).sort((a,b)=>b.du-a.du), thu=M.rows.filter(x=>!x.na&&x.mThuHoi==='bad').sort((a,b)=>a.pThuHoi-b.pThuHoi); r.tt=T.mCucTT==='bad'?'bad':tkyTe(T.mCucTP==='bad'?'warn':'good',T.mThuHoi==='bad'?'warn':'good');
  r.so=[{ten:'Tổng nợ',v:tyDong(T.tongNo)+' tỷ',phu:T.dNo!=null?`${T.dNo>0?'tăng':'giảm'} ${tyDong(Math.abs(T.dNo))} tỷ so ${fmtDM(M.ngayB)}`:''},{ten:'Nợ / tổng thu',v:fmtPct(T.noTT,2),phu:`mục tiêu Cục ≤ ${fmtPct(cai.cucNoTT,0)}`,m:T.mCucTT},{ten:'Nợ thuế, phí / tổng thu',v:fmtPct(T.tpTT,2),phu:`mục tiêu Cục ≤ ${fmtPct(cai.cucNoTP,0)}`,m:T.mCucTP},{ten:'Thu hồi nợ năm trước',v:fmtPct(T.pThuHoi),phu:`${tyDong(T.daThuHoi)}/${tyDong(T.khThuHoi)} tỷ`,m:T.mThuHoi}];
  r.chot=`Nợ/tổng thu ${fmtPct(T.noTT,2)} (${T.mCucTT==='bad'?'chưa đạt':'đạt'} mục tiêu ≤ ${fmtPct(cai.cucNoTT,0)}); thu hồi ${fmtPct(T.pThuHoi)} kế hoạch.`;
  r.cau.push(`Nợ thuế đến tháng <b>${thangNam(M.n0)}</b>: tổng nợ <b>${tyDong(T.tongNo)}</b> tỷ đồng, bằng <b>${fmtPct(T.noTT,2)}</b> tổng thu (mục tiêu Cục Thuế ≤ ${fmtPct(cai.cucNoTT,0)}); nợ thuế, phí ${fmtPct(T.tpTT,2)} (≤ ${fmtPct(cai.cucNoTP,0)}); thu hồi nợ năm trước ${fmtPct(T.pThuHoi)} kế hoạch${vuot.length?`; <b>${vuot.length}</b> đơn vị vượt mục tiêu nợ/tổng thu`:''}.`);
  const du=T.tongNo-cai.cucNoTT*T.tongThu; if(du>0){ r.db.push({ten:'Nợ thuế',m:'bad',t:`<b>Nợ thuế</b>: phải giảm thêm <b>${tyDong(du)}</b> tỷ đồng nợ (với số thu hiện tại) mới đạt mục tiêu ≤ ${fmtPct(cai.cucNoTT,0)}.`}); r.nong.push({uu:72,t:`Nợ/tổng thu ${fmtPct(T.noTT,2)}, vượt mục tiêu Cục: phải giảm thêm ${tyDong(du)} tỷ đồng nợ.`}); }
  else if(T.tongThu) r.db.push({ten:'Nợ thuế',m:'good',t:`<b>Nợ thuế</b>: đang thấp hơn mức trần ${fmtPct(cai.cucNoTT,0)} là ${tyDong(-du)} tỷ đồng.`});
  if(vuot.length){ const tyT=chia(sum(vuot.slice(0,3).map(x=>x.du)),sum(vuot.map(x=>x.du))); tkyThemViec(r,{nd:`Đôn đốc thu nợ: ${tkyLiet(vuot,x=>`<b>${tkyDV(x.id)}</b> ${fmtPct(x.noTT,1)} (vượt ${tyDong(x.du)} tỷ)`,5)}`, lam:`Nợ/tổng thu vượt mục tiêu ≤ ${fmtPct(cai.cucNoTT,0)}: giao số nợ phải giảm từng đơn vị`, dv:tkyLiet(vuot,x=>tkyDV(x.id),4), mas:vuot.map(x=>x.id), goc:`Biểu nợ tháng ${thangNam(M.n0)}`, diem:31}); r.dx.push(`Tập trung ${tkyLiet(vuot,x=>tkyDV(x.id),3)}: ${vuot.length>3?`chiếm ${fmtPct(tyT,0)} số nợ vượt mức; `:''}áp dụng đủ biện pháp đôn đốc, cưỡng chế theo quy định.`); if(T.mCucTT!=='bad') r.nong.push({uu:46+vuot.length,t:`${vuot.length} đơn vị vượt mục tiêu nợ/tổng thu, nhiều nhất ${tkyDV(vuot[0].id)} (${fmtPct(vuot[0].noTT,1)}).`}); }
  if(thu.length){ tkyThemViec(r,{nd:`Đôn đốc thu hồi nợ năm trước: ${tkyLiet(thu,x=>`<b>${tkyDV(x.id)}</b> ${fmtPct(x.pThuHoi)}`,6)}`, lam:'Chậm nhiều so kế hoạch thu hồi nợ', dv:tkyLiet(thu,x=>tkyDV(x.id),4), mas:thu.map(x=>x.id), goc:`Biểu nợ tháng ${thangNam(M.n0)}`, diem:25}); }
  if(T.dNo>0&&T.mCucTT==='good') r.pb.push({lv:'warn',t:`Tỷ lệ nợ đạt mục tiêu nhưng số nợ tuyệt đối tăng ${tyDong(T.dNo)} tỷ so với ${fmtDM(M.ngayB)}: tỷ lệ đẹp nhờ tổng thu tăng, không phải nhờ thu được nợ.`});
  if(T.mCucTT==='good'&&vuot.length>=M.rows.filter(x=>!x.na).length/3) r.pb.push({lv:'warn',t:`Toàn thành phố đạt mục tiêu nhưng ${vuot.length} đơn vị vượt: kết quả chung do vài đơn vị có số thu lớn gánh.`});
  if(T.rNo>1) r.pb.push({lv:'warn',t:`Tổng nợ bằng ${fmtPct(T.rNo)} chỉ tiêu giao: nêu cả hai thước đo (so chỉ tiêu và so tổng thu) khi báo cáo.`});
  return r;
}
/* ---------- Thi đua đơn vị ---------- */
function tkyNghen(C){ const T=C.T; if(!T) return []; return Object.values(T.dv).map(o=>{ const x=[]; T.nguon.forEach(n=>{ const m=o.mod[n.ma]; if(m) m.ct.forEach(c=>{ if(c.gt[o.id].m==='bad') x.push({n,c,g:c.gt[o.id]}); }); }); return {id:o.id, x, mang:[...new Set(x.map(z=>z.n.ten))]}; }).filter(o=>o.mang.length>=2).sort((a,b)=>b.mang.length-a.mang.length||b.x.length-a.x.length); }
function tkyThiDua(C){
  const r=tkyMoi('dv'), T=C.T, ds=T?Object.values(T.dv).filter(o=>o.diem!=null).sort((a,b)=>a.hang-b.hang):[]; if(!ds.length){ r.trong='Chưa có số liệu để xếp hạng.'; return r; }
  const ng=tkyNghen(C), dau=ds.slice(0,3), cuoi=ds.slice(-3).reverse(); r.ngay=T.nguon.map(n=>n.ngay).filter(Boolean).sort().pop()||null; r.tt=ng.some(o=>o.mang.length>=3)?'bad':ng.length?'warn':'good'; r.nhan=ng.length?`${ng.length} đơn vị chậm`:'Không có điểm nghẽn';
  r.so=[{ten:'Dẫn đầu',v:tkyDV(dau[0].id),phu:`${fmtNum(dau[0].diem,1)} điểm`,m:'done'},{ten:'Cuối bảng',v:tkyDV(cuoi[0].id),phu:`${fmtNum(cuoi[0].diem,1)} điểm`,m:'bad'},{ten:'Đơn vị xếp hạng',v:ds.length},{ten:'Chậm từ 2 mảng',v:ng.length,m:ng.length?'bad':''}];
  r.chot=`Dẫn đầu ${tkyDV(dau[0].id)}; ${ng.length} đơn vị chậm nhiều từ 2 mảng trở lên.`; r.cau.push(`Tổng hợp thi đua ${ds.length} đơn vị: dẫn đầu ${dau.map(o=>`<b>${tkyDV(o.id)}</b> (${fmtNum(o.diem,1)})`).join(', ')}; cuối bảng ${cuoi.map(o=>`${tkyDV(o.id)} (${fmtNum(o.diem,1)})`).join(', ')}.`);
  if(ng.length){ r.cau.push(`Điểm nghẽn: ${tkyLiet(ng,o=>`<b>${tkyDV(o.id)}</b> chậm nhiều ở ${o.mang.length} mảng (${esc(o.mang.join('; '))})`,4)}.`); const n3=ng.filter(o=>o.mang.length>=3); (n3.length?n3:ng.slice(0,2)).slice(0,3).forEach(o=>tkyThemViec(r,{khi:'dd', nd:`Làm việc trực tiếp với <b>${tkyDV(o.id)}</b>: chậm nhiều ở ${o.mang.length} mảng (${esc(o.mang.join('; '))})`, lam:'Đề xuất lãnh đạo phụ trách họp đơn vị, chốt mốc khắc phục', dv:tkyDV(o.id), mas:[o.id], goc:'Tổng hợp đơn vị', diem:36}));
    r.nong.push({uu:58+ng[0].mang.length*3,t:`${tkyDV(ng[0].id)} chậm nhiều cùng lúc ${ng[0].mang.length} mảng: ${esc(ng[0].mang.join('; '))}.`}); r.quyet.push(`Bố trí buổi làm việc với ${tkyLiet(n3.length?n3:ng,o=>`<b>${tkyDV(o.id)}</b>`,3)} để tháo gỡ, vì chậm đồng thời nhiều mảng.`); }
  const it=ds.filter(o=>o.soMod<=2); if(it.length) r.pb.push({lv:'info',t:`${it.length} đơn vị chỉ có số liệu ở 1–2 mảng (${tkyLiet(it,o=>tkyDV(o.id),4)}): không nên so ngang hạng với đơn vị làm đủ các mảng.`});
  return r;
}
/* Quá số ngày này thì coi là số liệu cũ */
const TKY_CU={ns:5,xa:10,cd:9,hl:9,ktn:45,ktc:45,no:45};
/* ---------- Phản biện: soi chéo giữa các mảng ---------- */
function tkyPhanBien(C,R){
  const r=tkyMoi('pb'), hom=C.hom, NV=Object.entries(TKY_CU), them=(lv,t)=>r.pb.push({lv,t}); r.ngay=hom;
  const ten=ma=>TKY_DS.find(x=>x.ma===ma).ten; const thieu=NV.filter(([m])=>R[m].trong), cu=NV.filter(([m,n])=>R[m].ngay&&diffDays(R[m].ngay,hom)>n);
  if(thieu.length) them('warn',`Chưa có số liệu mảng ${thieu.map(([m])=>`<b>${ten(m)}</b>`).join('; ')}: báo cáo chung chưa đủ, cần nói rõ khi trình.`);
  if(cu.length){ them('warn',`Số liệu đã cũ: ${cu.map(([m])=>`<b>${ten(m)}</b> (đến ${VBDC.dm(R[m].ngay)}, ${diffDays(R[m].ngay,hom)} ngày trước)`).join('; ')}. Cần xin số mới trước khi báo cáo lãnh đạo.`); tkyThemViec(r,{khi:'tuan', nd:`Xin và nhập số liệu mới: ${cu.map(([m])=>`<b>${ten(m)}</b>`).join('; ')}`, lam:'Liên hệ đơn vị đầu mối, nhập vào app', dv:'Văn phòng', goc:'Kiểm tra độ mới của số liệu', diem:42}); }
  const ngay=['ns','cd','hl'].map(m=>R[m].ngay).filter(Boolean).sort(); if(ngay.length>1&&diffDays(ngay[0],ngay[ngay.length-1])>10) them('info',`Các mảng không cùng mốc số liệu (từ ${VBDC.dm(ngay[0])} đến ${VBDC.dm(ngay[ngay.length-1])}): ghi rõ ngày của từng số.`);
  const lui=[]; const st=C.ns&&C.ns.st, dv=C.ns&&C.ns.dv; if(st) st.items.forEach(x=>{ if(x.dB!=null&&x.dB<-0.5) lui.push(`${esc(x.ten)} (giảm ${tyDong(-x.dB)} tỷ)`); }); if(dv) dv.rows.forEach(x=>{ if(!x.na&&x.dB!=null&&x.dB<-0.5) lui.push(`thu của ${tkyDV(x.id)} (giảm ${tyDong(-x.dB)} tỷ)`); });
  if(C.ktn&&C.ktn.rows) C.ktn.rows.forEach(x=>{ if(!x.na&&x.dTH<0) lui.push(`số cuộc kiểm tra của ${tkyDV(x.id)}`); }); if(C.cd&&C.cd.ds) for(const k in C.cd.ds.ds) C.cd.ds.ds[k].rows.forEach(x=>{ if(!x.na&&x.dHT<0) lui.push(`${k} hoàn thành của ${tkyDV(x.id)}`); });
  if(lui.length) them('bad',`Số lũy kế lại giảm so kỳ trước: ${tkyLiet(lui,x=>x,4,'chỗ')}. Có thể do hoàn thuế, điều chỉnh hoặc nhập nhầm: phải đối chiếu biểu gốc trước khi dùng.`);
  const T=C.T; if(T){ const g=(ma,id)=>{ for(const n of T.nguon) for(const c of n.ct) if(c.ma===ma) return c.gt[id]; return null; };
    const a=Object.keys(T.dv).filter(id=>{ const x=g('ns.P',id), y=g('no.TT',id); return x&&y&&['done','good'].includes(x.m)&&y.m==='bad'; }), b=Object.keys(T.dv).filter(id=>{ const x=g('ns.P',id), y=g('no.TT',id); return x&&y&&x.m==='bad'&&y.m==='bad'; });
    if(b.length) them('bad',`${tkyLiet(b,tkyDV,4)} vừa chậm thu vừa nợ cao: thu nợ chính là nguồn bù hụt thu, nên giao chung một đầu mối chỉ đạo.`); if(a.length) them('warn',`${tkyLiet(a,tkyDV,4)} thu đạt tiến độ nhưng nợ vượt mục tiêu: đừng chỉ khen kết quả thu.`);
    const tk=C.vb?C.vb.tk:[], tai=tkyNghen(C).filter(o=>{ const k=tk.find(x=>x.ma===o.id); return k&&tkyDon3(k)>=3; }); if(tai.length) them('warn',`${tkyLiet(tai,o=>tkyDV(o.id),3)} vừa chậm chỉ tiêu vừa có nhiều văn bản đến hạn trong tuần: cần chọn việc ưu tiên, tránh giao thêm.`);
    const trong=T.nguon.map(n=>{ const c=n.ct[0], du={ns:DV_NS,hl:DV_A,cd:DV_DS,ktn:DV_KTN,ktc:DV_KTC,no:DV_NO}[n.ma]||[]; const x=du.filter(id=>!n.ct.some(k=>k.gt[id])); return x.length&&c?`${esc(n.ten)}: ${tkyLiet(x,tkyDV,3)}`:''; }).filter(Boolean); if(trong.length) them('warn',`Đơn vị thiếu số liệu – ${trong.join('; ')}.`); }
  const gop=TKY_DS.filter(x=>x.ma!=='pb').reduce((n,x)=>n+R[x.ma].pb.length,0); r.tt=r.pb.some(x=>x.lv==='bad')?'bad':r.pb.length?'warn':'good'; r.nhan=r.pb.length?'Có ý kiến':'Không có ý kiến'; r.chot=`${r.pb.length} ý kiến soi chéo giữa các mảng; ${gop} ý kiến từ các thư ký khác.`; r.so=[{ten:'Ý kiến soi chéo',v:r.pb.length,m:r.pb.length?'warn':''},{ten:'Ý kiến của các mảng',v:gop},{ten:'Mảng số liệu cũ',v:cu.length,m:cu.length?'warn':''},{ten:'Mảng chưa có số liệu',v:thieu.length,m:thieu.length?'warn':''}]; r.cau.push(r.chot);
  return r;
}

/* ---------- Danh sách thư ký (thêm mảng mới: thêm 1 dòng ở đây) ---------- */
const TKY_DS=[
  {ma:'rieng',ten:'Thư ký riêng', gon:'Thư ký riêng', icon:'👔', mau:'#a21caf', khoi:'rg', lam:()=>tkyMoi('rieng')},      // số liệu do tkyRiengNap gom sau khi các thư ký khác xong
  {ma:'vb',  ten:'Văn bản, nhiệm vụ', gon:'Văn bản', icon:'📥', mau:'#475569', khoi:'dh', href:'van-ban-den.html', lam:tkyVanBan},
  {ma:'hop', ten:'Lịch họp', gon:'Lịch họp', icon:'🗓', mau:'#0284c7', khoi:'dh', hop:true, lam:tkyHop},
  {ma:'cdao',ten:'Chỉ đạo của lãnh đạo', gon:'Chỉ đạo', icon:'✍', mau:'#7c3aed', khoi:'dh', go:'tt', lam:tkyChiDao},
  {ma:'tt',  ten:'Truyền thông', gon:'Truyền thông', icon:'📰', mau:'#0e7490', khoi:'dh', go:'tt', lam:tkyTin},
  {ma:'ns',  ten:'Thu ngân sách', gon:'Thu NSNN', icon:'💰', mau:'#16a34a', khoi:'nv', go:'ns', lam:tkyNS},
  {ma:'xa',  ten:'99 xã, phường', gon:'99 xã', icon:'🗺', mau:'#0d9488', khoi:'nv', go:'ns', tabns:'X', lam:tkyXa},
  {ma:'cd',  ten:'Chiến dịch 03, 06', gon:'Chiến dịch', icon:'🧹', mau:'#8b5cf6', khoi:'nv', go:'cd', lam:tkyCD},
  {ma:'hl',  ten:'Hài lòng NNT', gon:'Hài lòng', icon:'😊', mau:'#2563eb', khoi:'nv', go:'hl', lam:tkyHL},
  {ma:'ktn', ten:'Kiểm tra trụ sở NNT', gon:'KT trụ sở NNT', icon:'🔎', mau:'#0891b2', khoi:'nv', go:'ktn', lam:C=>tkyKT(C,'ktn')},
  {ma:'ktc', ten:'Kiểm tra trụ sở CQT', gon:'KT trụ sở CQT', icon:'🗂', mau:'#d97706', khoi:'nv', go:'ktc', lam:C=>tkyKT(C,'ktc')},
  {ma:'no',  ten:'Nợ thuế', gon:'Nợ thuế', icon:'📉', mau:'#e11d48', khoi:'nv', go:'no', lam:tkyNo},
  {ma:'dv',  ten:'Thi đua đơn vị', gon:'Thi đua', icon:'🏛', mau:'#4f46e5', khoi:'nv', go:'dv', lam:tkyThiDua},
  {ma:'pb',  ten:'Phản biện', gon:'Phản biện', icon:'⚖', mau:'#b45309', khoi:'pb', lam:tkyPhanBien},
];
const tkyTenTK=ma=>['chinh','rieng'].includes(ma)?tkyTen(ma):'Thư ký '+tkyTen(ma), tkyDS=ma=>TKY_DS.find(x=>x.ma===ma)||{icon:'👤',mau:'#1d4ed8'};
const tkyTen=ma=>ma==='chinh'?'Thư ký chính':(TKY_DS.find(x=>x.ma===ma)||{}).ten||'';

/* =====================================================================
   LUỒNG CÔNG VIỆC: mỗi việc đi qua 4 bước; chuyển bước, chuyển thư ký, ghi chú lưu trên máy (đã khóa).
   Bước ban đầu suy từ nguồn (đã phân công chưa, đến hạn trình duyệt chưa). Không thay cho Sổ theo dõi:
   việc ghi “đã xong” ở đây mà sau 7 ngày nguồn vẫn còn thì hiện lại.
   ===================================================================== */
const TKY_BUOC=[{ma:'nhan',ten:'Mới, chờ phân công',gon:'Mới'},{ma:'lam',ten:'Đang xử lý',gon:'Đang xử lý'},{ma:'duyet',ten:'Chờ lãnh đạo duyệt',gon:'Chờ duyệt'},{ma:'xong',ten:'Đã xong',gon:'Đã xong'}];
const tkyThu=b=>Math.max(0,TKY_BUOC.findIndex(x=>x.ma===b));
const tkyBam32=s=>{ let h=5381; for(let i=0;i<s.length;i++) h=((h*33)^s.charCodeAt(i))>>>0; return h.toString(36); };
/* Mã cố định của một việc, để nhớ bước xử lý qua các lần tổng hợp. Việc đôn đốc: kỳ số liệu mới là việc mới. */
function tkyMaViec(v){ const g=v.goc_tk||v.tk; if(v.yc) return 'yc-'+v.yc; if(v.hop) return 'hop-'+tkyBam32(String(v.hop)); const t=norm(tkyChu(v.nd)); return g+'-'+(['vb','cdao','tt'].includes(g)?tkyBam32((v.k||'')+'|'+t):tkyBam32(t.split(':')[0].replace(/\d+/g,'')+'|'+(v.mas.length===1?v.mas[0]:'')+'|'+norm(tkyChu(v.goc)))); }
function tkyApLuong(C,R,so){
  const kho=C.luong, dem={}, moc=addDays(C.hom,-7), tat=[...so.viec,...TKY_DS.flatMap(x=>R[x.ma].viec)];
  for(const v of tat){ v.goc_tk=v.tk; let id=tkyMaViec(v); dem[id]=(dem[id]||0)+1; if(dem[id]>1) id+='-'+dem[id]; v.id=id; v.b=v.b0; const s=kho[id]; if(!s) continue;
    v.nk=s.nk||[]; if(s.tk&&(s.tk==='chinh'||R[s.tk])) v.tk=s.tk;
    if(s.b&&!(s.b==='xong'&&(s.ngay||'')<moc)&&!(s.b!=='xong'&&s.b0!==v.b0&&tkyThu(v.b0)>tkyThu(s.b))) v.b=s.b; }
  const co=new Set(tat.map(v=>v.id)); so.viec=tat.filter(v=>v.tk==='chinh'&&v.b!=='xong'); for(const x of TKY_DS) R[x.ma].viec=tat.filter(v=>v.tk===x.ma&&v.b!=='xong');
  return [...tat.filter(v=>v.b==='xong').map(v=>Object.assign(v,{ngayXong:(kho[v.id]||{}).ngay||C.hom})),
    ...Object.entries(kho).filter(([id,s])=>!co.has(id)&&s.b==='xong'&&(s.ngay||'')>=moc&&s.anh).map(([id,s])=>Object.assign({mas:[],moc:[]},s.anh,{id,b:'xong',nk:s.nk||[],tk:s.tk||s.anh.tk,het:true,ngayXong:s.ngay}))].sort((a,b)=>a.ngayXong<b.ngayXong?1:-1);
}
const tkyTim=id=>TKY.r&&([...TKY.r.viec,...TKY.r.xong].find(v=>v.id===id)||null);
/* Báo đã làm: chỉ giữ một dòng, không chắn nút bên dưới */
const tkyBao=t=>{ $$('#toasts [data-tkb]').forEach(x=>x.remove()); toast(t,'ok'); const c=$('#toasts').lastElementChild; if(c) c.dataset.tkb=1; };
/* Đổi bước (b), đổi thư ký (tk) hoặc thêm ghi chú (gc) cho một việc */
function tkyDoi(id,o){
  const v=tkyTim(id); if(!v) return false; const kho=docJSON(TKY_LUONG_KEY,{}), s=kho[id]||{}, nk=[], cu={b:v.b,tk:v.tk};
  if(o.b&&o.b!==v.b){ nk.push(`${TKY_BUOC[tkyThu(v.b)].ten} → ${TKY_BUOC[tkyThu(o.b)].ten}`); Object.assign(s,{b:o.b,b0:v.b0||'nhan',ngay:homNayVN()}); }
  if(o.tk&&o.tk!==v.tk){ nk.push(`Chuyển từ ${tkyTenTK(v.tk)} sang ${tkyTenTK(o.tk)}`); s.tk=o.tk; }
  if(o.gc) nk.push('Ghi chú: '+tkyNgan(o.gc,500)); if(!nk.length) return false;
  s.nk=[...nk.map(t=>({l:new Date().toISOString(),t})),...(s.nk||[])].slice(0,40); s.cap=homNayVN();
  s.anh=Object.fromEntries(['nd','lam','dv','han','gio','goc','k','khan','gap','tk','goc_tk','ngayVB','ngayDen','moc','ty','yc','b0','lvr'].map(k=>[k,v[k]])); kho[id]=s;
  const cat=addDays(homNayVN(),-60), giu=Object.entries(kho).filter(x=>(x[1].cap||'')>=cat).sort((a,b)=>a[1].cap<b[1].cap?1:-1).slice(0,400);
  if(ghiJSON(TKY_LUONG_KEY,Object.fromEntries(giu))===false){ toast('Không lưu được trên máy này.','err'); return false; }
  if(v.yc&&o.b){ const ds=docJSON(TKY_KEY,[]), y=ds.find(z=>z.id===v.yc); if(y){ y.xong=o.b==='xong'; if(y.xong) y.xongLuc=homNayVN(); tkyLuuSo(ds); } }
  tkyCapNhat(); tkyVe(); if(o.b==='xong'&&v.k&&!v.het) tkyBao('✔ Đã xong. Nhớ ghi hoàn thành trên Sổ theo dõi.');
  else if(o.b) tkyBao(`✔ Đã chuyển sang “${TKY_BUOC[tkyThu(o.b)].ten}”.`); else if(o.tk) tkyBao(`✔ Đã chuyển sang ${esc(tkyTenTK(o.tk))}.`);
  tkyBay(cu.tk, o.tk||(o.b==='duyet'?'chinh':o.b==='xong'?'nhan':cu.tk)); return true;
}
function tkyQuenLuong(id){ const kho=docJSON(TKY_LUONG_KEY,{}); if(kho[id]){ delete kho[id]; ghiJSON(TKY_LUONG_KEY,kho); } }

/* =====================================================================
   THƯ KÝ CHÍNH: gom kết quả của các thư ký, xếp ưu tiên, chọn điều lãnh đạo cần biết
   ===================================================================== */
/* Xen kẽ các mảng: mỗi mảng một ý trước, rồi đến ý thứ hai… để bản gọn không dồn vào một mảng */
function tkyXen(ds){ const d={}; return ds.map((x,i)=>{ d[x.tk]=(d[x.tk]||0)+1; return {x,i,v:d[x.tk]}; }).sort((a,b)=>a.v-b.v||a.i-b.i).map(o=>o.x); }
function tkyTongHop(){
  const C=tkyNguCanh(), R={}; for(const x of TKY_DS){ try{ R[x.ma]=x.lam(C,R); }catch(e){ console.error('Thư ký',x.ma,e); R[x.ma]=Object.assign(tkyMoi(x.ma),{trong:'Lỗi khi tổng hợp mảng này.'}); } }
  const so=tkyMoi('chinh'); C.so.filter(y=>!y.xong).forEach(y=>tkyThemViec(so,{khi:!y.han||y.han<=C.hom?'hom':y.han<=C.den?'tuan':'sau', gap:!!y.gap||(!!y.han&&y.han<=C.hom), khan:y.gap?'Yêu cầu gấp':'', nd:`Yêu cầu đột xuất${y.ld?' của '+esc(y.ld):''}: ${esc(tkyNgan(y.nd,200))}`, lam:y.han&&y.han<C.hom?'Đã qua hạn: báo cáo ngay':'Lập báo cáo nhanh, trình lãnh đạo', dv:'Thư ký', han:y.han||null, goc:'Sổ yêu cầu', yc:y.id, ld:y.ld||'', diem:99, moc:[['Ngày ghi sổ',String(y.luc||'').slice(0,10)],['Hạn báo cáo',y.han]]}));
  const xong=tkyApLuong(C,R,so);
  const uu=v=>({hom:300,tuan:200,sau:100,dd:50}[v.khi])+(v.gap?150:0)+(v.diem||0)/2, viec=[...so.viec,...TKY_DS.flatMap(x=>R[x.ma].viec)].map(v=>Object.assign(v,{uu:uu(v)})).sort((a,b)=>b.uu-a.uu||((a.han||'9')<(b.han||'9')?-1:1));
  const L={gap:viec.filter(v=>v.gap), hom:viec.filter(v=>v.khi==='hom'), tuan:viec.filter(v=>v.khi==='tuan'), dd:viec.filter(v=>v.khi==='dd'), sau:viec.filter(v=>v.khi==='sau'), tat:viec};
  const lay=(k,ds=TKY_DS)=>ds.flatMap(x=>R[x.ma][k].map(t=>({tk:x.ma,t:typeof t==='string'?t:t.t,lv:t.lv,uu:t.uu||0}))), muc={bad:0,warn:1,info:2};
  const nong=lay('nong').sort((a,b)=>b.uu-a.uu), quyet=lay('quyet'), dx=tkyXen(lay('dx')), pb=lay('pb').sort((a,b)=>muc[a.lv]-muc[b.lv]||(b.tk==='pb')-(a.tk==='pb')), db=TKY_DS.flatMap(x=>R[x.ma].db);
  const nv=TKY_DS.filter(x=>x.khoi==='nv'&&x.ma!=='dv'), nh=(...m)=>nv.filter(x=>!R[x.ma].trong&&m.includes(R[x.ma].tt)).map(x=>x.ten), tot=nh('done','good'), can=nh('warn'), cham=nh('bad'), chua=nv.filter(x=>R[x.ma].trong).map(x=>x.ten);
  const hh=C.hop.filter(h=>h.sap&&h.c<=1).length, nam=[];
  nam.push(L.hom.length||L.gap.length?`Hôm nay có <b>${L.hom.length} việc phải làm</b>${L.gap.length?`, <b>${L.gap.length} việc hỏa tốc, gấp</b>`:''}${hh?`; ${hh} cuộc họp hôm nay và ngày mai`:''}.${L.tuan.length?` Đến ${VBDC.dm(C.den)} còn ${L.tuan.length} việc khác.`:''}`:`Không có việc gấp hôm nay. Đến ${VBDC.dm(C.den)} còn ${L.tuan.length} việc đến hạn.`);
  const kq=[['Đúng tiến độ, đạt',tot],['Cần chú ý',can],['Chậm nhiều',cham],['Chưa có số liệu',chua]].filter(x=>x[1].length).map(([t,x])=>`<b>${t}:</b> ${x.join('; ')}`); if(kq.length) nam.push(kq.join('. ')+'.');
  if(nong.length) nam.push('<b>Điểm nóng:</b> '+nong.slice(0,3).map(x=>x.t.replace(/\.$/,'')).join('; ')+'.');
  if(quyet.length) nam.push(`Cần lãnh đạo quyết <b>${quyet.length}</b> nội dung.`);
  const kq0={C, R, so, viec, xong, L, nong, quyet, dx, pb, db, nam, tot, can, cham, chua, luc:Date.now(), vbd:VBD.full, gia:!!(SAMPLE&&SAMPLE!==TT.st)};
  try{ tkyRiengNap(kq0); }catch(e){ console.error('Thư ký riêng',e); R.rieng.trong='Lỗi khi tổng hợp.'; } return kq0;
}
function tkyCapNhat(){ TKY.r=tkyTongHop(); const k=v=>v.id, g=TKY.r.L.gap.filter(v=>!v.yc), moi=TKY.daThay?g.filter(v=>!TKY.daThay.has(k(v))):[];
  if(VBD.full){ TKY.daThay=new Set([...(TKY.daThay||[]),...g.map(k)]); if(moi.length) toast(`🔥 Có <b>${moi.length} việc hỏa tốc, gấp mới</b>: ${moi.slice(0,2).map(v=>tkyNgan(tkyChu(v.nd),90)).map(esc).join('; ')}`,'warn',9000); }
  const b=$('#tkyDem'); if(b){ const n=TKY.r.L.gap.length; b.textContent=n||''; b.classList.toggle('hidden',!n); } return TKY.r; }

/* =====================================================================
   LẬP BÁO CÁO: khối → giấy (HTML, Word, in) và chữ (Zalo, email)
   ===================================================================== */
const TKY_TH='style="border:1px solid #555;padding:4px 6px;background:#e8eef8;font-size:10.5pt"', TKY_TD='style="border:1px solid #555;padding:4px 6px;vertical-align:top;font-size:10.5pt"';
const TKY_MAU={bad:'#b42318',warn:'#b45309',good:'#15803d',done:'#0f766e'}, tkyTo=(m,t)=>TKY_MAU[m]?`<span style="color:${TKY_MAU[m]};font-weight:700">${t}</span>`:`<b>${t}</b>`;
function tkyGiay(tieu,phu,khoi,r){
  let h=VBDC.dauVanBan(tieu,phu,r.C.hom,'Lãnh đạo Thuế thành phố'); const tx=[tieu.toUpperCase(),phu]; const li=ds=>ds.map(t=>`<li style="margin:3px 0">${t}</li>`).join('');
  if(r.gia){ h+='<p style="text-align:center;color:#b42318"><b>DỮ LIỆU GIẢ LẬP – không phải số liệu thật</b></p>'; tx.push('(DỮ LIỆU GIẢ LẬP)'); }
  for(const k of khoi){
    if(k.h){ h+=`<h2 style="font-size:13pt;margin:14px 0 6px;text-transform:uppercase">${k.h}</h2>`; tx.push('',tkyChu(k.h).toUpperCase()); }
    else if(k.b){ h+=`<p style="margin:8px 0 4px"><b>${k.b}</b></p>`; tx.push(tkyChu(k.b)); }
    else if(k.p){ h+=`<p style="margin:4px 0 6px;text-align:justify">${k.p}</p>`; tx.push(tkyChu(k.p)); }
    else if(k.ul){ h+=`<ul style="margin:0 0 8px 18px;padding:0">${li(k.ul)}</ul>`; k.ul.forEach(t=>tx.push('- '+tkyChu(t))); }
    else if(k.ol){ h+=`<ol style="margin:0 0 8px 20px;padding:0">${li(k.ol)}</ol>`; k.ol.forEach((t,i)=>tx.push(`${i+1}. ${tkyChu(t)}`)); }
    else if(k.cot){ if(!k.dong.length){ h+='<p style="margin:4px 0 8px;font-style:italic">Không có.</p>'; tx.push('Không có.'); continue; }
      h+=`<table width="100%" style="border-collapse:collapse;width:100%;margin:4px 0 10px"><thead><tr>${k.cot.map(c=>`<th ${TKY_TH}${c.length<5?' nowrap':''}>${c}</th>`).join('')}</tr></thead><tbody>${k.dong.map(d=>`<tr>${d.map((c,i)=>`<td ${TKY_TD}${(k.giua||[0]).includes(i)?' align="center"':''}${tkyChu(c).length<9?' nowrap':''}>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
      k.dong.forEach(d=>{ if(k.chu){ tx.push(k.chu(d)); return; } const x=d.map(tkyChu); tx.push(`- ${x[1]}: `+x.map((v,i)=>i<2||!v||v==='–'?'':`${tkyChu(k.cot[i])} ${v}`).filter(Boolean).join('; ')); }); } }
  h+=`<p style="margin:12px 0 0;font-size:10pt;font-style:italic">Lập lúc ${new Date(r.luc).toLocaleString('vi-VN',{hour:'2-digit',minute:'2-digit',day:'2-digit',month:'2-digit',year:'numeric'})} từ số liệu mới nhất trên app. Đơn vị chủ trì ghi “(dự kiến)” là chưa được xác nhận trên Sổ theo dõi. Dự báo tính theo nhịp thực hiện gần nhất, chỉ để tham khảo.</p>`;
  return {tieu, html:h, text:tx.join('\n').trim()};
}
/* Bảng việc: có ngày văn bản, ngày đến cơ quan thuế */
const tkyBangViec=(ds,n=60)=>({cot:['STT','Việc phải làm','Văn bản, nguồn','Đơn vị chủ trì','Hạn'], giua:[0,4], chu:d=>`${d[0]}. ${d.slice(1).map(tkyChu).filter(x=>x&&x!=='–').join(' – ')}`,
  dong:ds.slice(0,n).map((v,i)=>[i+1,`${v.khan?tkyTo('bad','['+esc(v.khan)+']')+' ':''}${v.nd}${v.lam?`<br><i>${v.lam}</i>`:''}`,(v.goc||'–')+(v.ngayVB||v.ngayDen?`<br>Ngày văn bản: ${v.ngayVB?fmtDate(v.ngayVB):'–'}${v.ngayDen?`; đến cơ quan thuế: ${fmtDate(v.ngayDen)}`:''}`:''),v.dv||'–',v.han?`<b>${v.gio?v.gio+' ':''}${fmtDate(v.han)}</b>`:'–'])});
const tkyBangKQ=(r,ds)=>({cot:['STT','Mảng công việc','Số liệu đến','Kết quả chính','Đánh giá'], giua:[0,2,4], dong:ds.map((x,i)=>{ const o=r.R[x.ma]; return [i+1,`<b>${x.ten}</b>`,o.ngay?fmtDate(o.ngay):'–',String(o.trong||o.chot||'').replace(/\.$/,''),o.trong?'–':tkyTo(o.tt,TKY_TT[o.tt])]; })});
/* Bảng đơn vị × chỉ tiêu; dv = mã đơn vị: chỉ của đơn vị đó */
const tkyCT=(C,ds)=>C.T?C.T.nguon.flatMap(n=>n.ct).filter(c=>ds.some(k=>k.endsWith('.')?c.ma.startsWith(k):c.ma===k)):[];
function tkyBangCT(ds,dv){
  if(dv){ const co=ds.filter(c=>c.gt[dv]); return co.length?{cot:['STT','Chỉ tiêu','Kết quả','Chi tiết','Toàn thành phố','Thứ hạng'], giua:[0,2,4,5], dong:co.map((c,i)=>{ const x=c.gt[dv]; return [i+1,esc(c.ten),tkyTo(x.m,fmtKQ(c.dd,x.v)),x.phu||'–',c.tp!=null?fmtKQ(c.dd,c.tp):'–',`${x.hang}/${c.n}`]; })}:{p:'<i>Đơn vị không có chỉ tiêu này trong biểu.</i>'}; }
  const ids=[...new Set(ds.flatMap(c=>c.thuTu))]; return {cot:['STT','Đơn vị',...ds.map(c=>esc(c.ten))], giua:[0,...ds.map((_,i)=>i+2)], dong:[...ids.map((id,i)=>[i+1,`<b>${tkyDV(id)}</b>`,...ds.map(c=>{ const x=c.gt[id]; return x?tkyTo(x.m,fmtKQ(c.dd,x.v))+(x.phu?`<br><small>${x.phu}</small>`:''):'–'; })]),['','<b>Toàn thành phố</b>',...ds.map(c=>c.tp!=null?`<b>${fmtKQ(c.dd,c.tp)}</b>`:'–')]]};
}
/* Báo cáo của Thư ký chính trình lãnh đạo */
function tkyBaoCao(gon){
  const r=TKY.r, {L,C}=r, K=[]; let i=0; const h=t=>K.push({h:TKY_LA[i++]+'. '+t}), cat=(ds,n)=>gon?ds.slice(0,n):ds, them=(n,d)=>{ if(gon&&n>d) K.push({p:`<i>… và ${n-d} nội dung khác (xem bản đầy đủ).</i>`}); };
  h('Nắm nhanh'); K.push({ul:r.nam});
  if(r.quyet.length){ h('Nội dung cần lãnh đạo quyết'); K.push({ol:cat(r.quyet,5).map(x=>x.t)}); them(r.quyet.length,5); }
  if(L.gap.length){ h('Việc hỏa tốc, gấp'); K.push(tkyBangViec(cat(L.gap,8))); them(L.gap.length,8); }
  const hn=L.hom.filter(v=>!v.gap); h(L.gap.length?'Việc khác phải làm hôm nay':'Việc phải làm hôm nay'); K.push(tkyBangViec(cat(hn,8))); them(hn.length,8);
  if(!gon){ const t=L.tuan.filter(v=>!v.gap); h(`Việc đến hạn đến ${fmtDate(C.den)}`); K.push(tkyBangViec(t)); }
  h('Kết quả các mảng công việc'); K.push(tkyBangKQ(r,TKY_DS.filter(x=>x.khoi==='nv')));
  if(!gon) TKY_DS.filter(x=>x.khoi==='nv'&&!r.R[x.ma].trong).forEach(x=>{ K.push({b:x.ten},...r.R[x.ma].cau.map(p=>({p}))); });
  if(r.db.length){ h('Dự báo'); K.push({ul:cat(r.db,5).map(x=>x.t)}); }
  if(L.dd.length&&!gon){ h('Đôn đốc chỉ tiêu'); K.push(tkyBangViec(L.dd)); }
  if(r.dx.length){ h('Đề xuất, tham mưu'); K.push({ol:cat(r.dx,6).map(x=>x.t)}); them(r.dx.length,6); }
  if(r.pb.length){ h('Ý kiến phản biện, lưu ý'); K.push({ol:cat(r.pb,5).map(x=>x.t)}); them(r.pb.length,5); }
  return tkyGiay('Báo cáo tổng hợp phục vụ lãnh đạo',`${VBDC.thu(C.hom)}, ngày ${fmtDate(C.hom)}`,K,r);
}

/* =====================================================================
   YÊU CẦU ĐỘT XUẤT: chọn 1 đến nhiều mục → 1 báo cáo nhanh
   re: tìm trên câu đã bỏ dấu; co: tìm trên câu có dấu. kdv: khi chọn một đơn vị, các mục cùng kdv chỉ in một lần
   ===================================================================== */
const tkyTrong=(R,ma,f)=>R[ma].trong?[{p:`<i>${R[ma].trong}</i>`}]:f(), tkyLoc=(ds,dv)=>dv?ds.filter(v=>v.mas.includes(dv)):ds;
const tkyMucViec=(r,ds,dv)=>[tkyBangViec(tkyLoc(ds,dv))];
const tkyMucNV=(ma,ct)=>(r,dv)=>tkyTrong(r.R,ma,()=>{ const ds=tkyCT(r.C,ct), K=dv?[]:r.R[ma].cau.map(p=>({p})); if(ds.length&&(dv||TKY.f.bang)) K.push(tkyBangCT(ds,dv)); return K; });
function tkyMucNS(kieu){ return (r,dv)=>tkyTrong(r.R,'ns',()=>{ const M=r.C.ns, st=M.st;
  if(dv){ const K=[tkyBangCT(tkyCT(r.C,['ns.']),dv)], x=M.dv&&M.dv.rows.find(y=>y.id===dv&&!y.na); if(x) K.push({p:`Đến ${fmtDate(M.dv.ngay)}: thuế, phí ${tyDong(x.thP)}/${tyDong(x.dtP)} tỷ (${fmtPct(x.pP)}); tiền sử dụng đất ${x.dtS?`${tyDong(x.thS)}/${tyDong(x.dtS)} tỷ (${fmtPct(x.pS)})`:'không giao'}; ${x.conDT>0?`còn phải thu ${tyDong(x.conDT)} tỷ`:'đã đạt dự toán'}.`}); return K; }
  if(kieu==='dv') return [M.dv?tkyBangCT(tkyCT(r.C,['ns.T','ns.P'])):{p:'<i>Chưa có biểu thu theo đơn vị.</i>'}]; if(!st) return [{p:'<i>Chưa có biểu theo khoản thu.</i>'}];
  const dong=(ds)=>({cot:['STT','Khoản thu','Dự toán (tỷ)','Lũy kế (tỷ)','% dự toán','% cùng kỳ','Còn phải thu (tỷ)'], giua:[0,2,3,4,5,6], dong:ds.map((x,i)=>[i+1,esc(x.ten),tyDong(x.dt),`<b>${tyDong(x.lk)}</b>`,tkyTo(x.mau,fmtPct(x.pDT)),fmtPct(x.pCK),tyDong(x.conDT)])}), dau={p:`Số liệu đến <b>${fmtDate(st.ngay)}</b>; tiến độ thời gian ${fmtPct(st.tg)}.`};
  if(kieu==='khoan') return [dau,dong(st.items.filter(x=>x.loai==='khoan'))]; const ds=(kieu==='sdd'?[st.sdd,st.thuePhi]:[st.tong,st.haiQuan,st.noiDia]).filter(Boolean); return [dau,...(ds.length?[dong(ds)]:[{p:'<i>Biểu không có dòng này.</i>'}]),...r.R.ns.db.filter(x=>kieu==='sdd'?x.ten!=='Thu nội địa':x.ten==='Thu nội địa').map(x=>({p:'Dự báo – '+x.t}))]; }); }
function tkyMucXa(cham){ return (r,dv)=>tkyTrong(r.R,'xa',()=>{ const X=r.C.xa, B=(ds)=>({cot:['STT','Xã, phường','Thuế cơ sở','Dự toán (tỷ)','Thực hiện (tỷ)','% dự toán','% thuế, phí','Còn phải thu (tỷ)'], giua:[0,2,3,4,5,6,7], dong:ds.map((x,i)=>[i+1,esc(x.ten),x.tcs?tkyDV(x.tcs):'–',tyDong(x.dtT),tyDong(x.thT),tkyTo(x.mT,fmtPct(x.pT)),fmtPct(x.pP),tyDong(x.conT)])});
  const chon=TKY.f.xa.length?X.rows.filter(x=>TKY.f.xa.includes(x.ten)):[], K=[]; if(chon.length) return [{p:`Số liệu đến <b>${fmtDate(X.n0)}</b>.`},B(chon)];
  let ds=dv?X.rows.filter(x=>x.tcs===dv):X.rows; if(dv&&!ds.length) return [{p:'<i>Đơn vị không quản lý xã, phường nào trong biểu.</i>'}];
  if(cham){ ds=ds.filter(x=>x.mT==='bad').sort((a,b)=>(b.conT||0)-(a.conT||0)); return [{p:`Số liệu đến <b>${fmtDate(X.n0)}</b>: ${ds.length} xã, phường chậm nhiều, xếp theo số còn phải thu.`},B(ds.slice(0,dv?99:30))]; }
  if(dv) return [{p:`Số liệu đến <b>${fmtDate(X.n0)}</b>.`},B([...ds].sort((a,b)=>(b.pT||0)-(a.pT||0)))]; r.R.xa.cau.forEach(p=>K.push({p}));
  if(TKY.f.bang&&X.tcs.length) K.push({cot:['STT','Thuế cơ sở','Số xã, phường','Dự toán (tỷ)','Thực hiện (tỷ)','% dự toán','Còn phải thu (tỷ)','Xã chậm nhiều'], giua:[0,2,3,4,5,6,7], dong:[...X.tcs].sort((a,b)=>(b.pT||0)-(a.pT||0)).map((x,i)=>[i+1,`<b>${tkyDV(x.id)}</b>`,x.so,tyDong(x.dtT),tyDong(x.thT),tkyTo(x.m,fmtPct(x.pT)),tyDong(x.conT),x.cham])}); return K; }); }
const TKY_MUC=[
  {id:'vb.gap', nh:'Việc, chỉ đạo', tk:'vb', ten:'Việc hỏa tốc, gấp', re:/hoa toc|khan cap|viec (gap|khan)|van ban (gap|khan)|nhiem vu (gap|khan)/, lay:(r,dv)=>tkyMucViec(r,r.L.gap,dv)},
  {id:'vb.hom', nh:'Việc, chỉ đạo', tk:'vb', ten:'Việc hôm nay', re:/(viec|nhiem vu)[^.]{0,20}(hom nay|trong ngay)|den han hom nay/, lay:(r,dv)=>tkyMucViec(r,r.L.hom,dv)},
  {id:'vb.tuan', nh:'Việc, chỉ đạo', tk:'vb', ten:'Việc trong tuần', re:/(viec|nhiem vu)[^.]{0,20}(tuan)|sap den han|ke hoach tuan/, lay:(r,dv)=>tkyMucViec(r,r.L.tuan,dv)},
  {id:'vb', nh:'Việc, chỉ đạo', tk:'vb', ten:'Tình hình văn bản đến', re:/van ban den|cong van den|so theo doi/, lay:(r,dv)=>tkyTrong(r.R,'vb',()=>{ const ds=r.C.vb.tk.filter(o=>o.con&&(!dv||o.ma===dv)); return [...(dv?[]:r.R.vb.cau.map(p=>({p}))),...(dv||TKY.f.bang?[{cot:['STT','Đơn vị chủ trì','Hạn hôm nay','Hạn 1–3 ngày','Hạn trong tuần','Còn hạn phải làm'], giua:[0,2,3,4,5], dong:ds.map((o,i)=>[i+1,esc(o.ten),o.hom||'–',o.s3||'–',o.tuan||'–',o.con])}]:[])]; })},
  {id:'hop', nh:'Việc, chỉ đạo', tk:'hop', ten:'Lịch họp 7 ngày tới', re:/lich hop|cuoc hop|giay moi|hoi nghi/, co:/(^|[^\p{L}])họp([^\p{L}]|$)|giấy mời/u, lay:(r,dv)=>tkyTrong(r.R,'hop',()=>tkyMucViec(r,r.R.hop.viec,dv))},
  {id:'cdao', nh:'Việc, chỉ đạo', tk:'cdao', ten:'Chỉ đạo đang theo dõi', re:/chi dao|y kien lanh dao|ket luan/, lay:(r,dv)=>tkyTrong(r.R,'cdao',()=>[...(dv?[]:r.R.cdao.cau.map(p=>({p}))),...tkyMucViec(r,r.R.cdao.viec,dv)])},
  {id:'ns.tong', nh:'Thu ngân sách', tk:'ns', kdv:'ns', ten:'Tổng thu, thu nội địa', re:/tong thu|noi dia|thu ngan sach|\bnsnn\b|so thu|tien do thu|thu thue|tinh hinh thu|ket qua thu|\bthu dat\b|hai quan/, lay:tkyMucNS('tong')},
  {id:'ns.sdd', nh:'Thu ngân sách', tk:'ns', kdv:'ns', ten:'Tiền sử dụng đất; thuế, phí', re:/su dung dat|tien dat|\bsdd\b|thue,? phi/, co:/tiền đất|thu từ đất/, lay:tkyMucNS('sdd')},
  {id:'ns.khoan', nh:'Thu ngân sách', tk:'ns', kdv:'ns', ten:'Từng khoản thu', re:/khoan thu|sac thue|tncn|thu nhap ca nhan|\bfdi\b|truoc ba|bao ve moi truong|quoc doanh/, lay:tkyMucNS('khoan')},
  {id:'ns.dv', nh:'Thu ngân sách', tk:'ns', kdv:'ns', ten:'Thu theo đơn vị', re:/thu theo don vi|don vi[^.]{0,20}thu\b|thu cua cac don vi/, lay:tkyMucNS('dv')},
  {id:'xa', nh:'Thu ngân sách', tk:'xa', ten:'99 xã, phường', re:/99 xa|xa,? phuong|dia ban xa|cac xa/, lay:tkyMucXa(false)},
  {id:'xa.cham', nh:'Thu ngân sách', tk:'xa', ten:'Xã, phường chậm nhiều', re:/xa[^.]{0,25}cham|cham[^.]{0,25}xa\b/, lay:tkyMucXa(true)},
  {id:'cd', nh:'Nghiệp vụ', tk:'cd', ten:'Chiến dịch 03, 06', re:/chien dich|\b0?3,? ?(va )?0?6\b|0306|ma so thue|lam sach|\bds ?[123]\b/, lay:tkyMucNV('cd',['cd.'])},
  {id:'hl', nh:'Nghiệp vụ', tk:'hl', ten:'Hài lòng NNT', re:/hai long|khao sat|co mau|phieu/, lay:tkyMucNV('hl',['hl.'])},
  {id:'ktn', nh:'Nghiệp vụ', tk:'ktn', ten:'Kiểm tra tại trụ sở NNT', re:/kiem tra(?! 03)(?! (so )?[12]\b)|thanh tra|truy thu/, lay:tkyMucNV('ktn',['ktn.'])},
  {id:'ktc', nh:'Nghiệp vụ', tk:'ktc', ten:'Kiểm tra tại trụ sở CQT', re:/tru so (cqt|co quan thue)|kiem tra(?! 03)(?! (so )?[12]\b)(?! tai tru so (nnt|nguoi))|giai trinh/, lay:tkyMucNV('ktc',['ktc.'])},
  {id:'no', nh:'Nghiệp vụ', tk:'no', ten:'Nợ thuế', re:/\b(no thue|thu no|thu hoi no|tong no|cuong che|no dong|tinh hinh no|cong tac no)\b/, co:/(^|[^\p{L}])nợ([^\p{L}]|$)/u, lay:tkyMucNV('no',['no.'])},
  {id:'dv', nh:'Đơn vị, tham mưu', tk:'dv', ten:'Xếp hạng đơn vị', re:/xep hang|thi dua|thu hang|dung dau|cuoi bang/, lay:(r,dv)=>tkyTrong(r.R,'dv',()=>{ const T=r.C.T; if(dv) return [{ul:nhanXetDV(T,dv).map(x=>x.t)}]; const ds=Object.values(T.dv).filter(o=>o.diem!=null).sort((a,b)=>a.hang-b.hang); return [...r.R.dv.cau.map(p=>({p})),...(TKY.f.bang?[{cot:['Hạng','Đơn vị','Điểm',...T.nguon.map(n=>esc(n.ten))], giua:[0,2,...T.nguon.map((_,i)=>i+3)], chu:d=>`${d[0]}. ${tkyChu(d[1])}: ${tkyChu(d[2])} điểm`, dong:ds.map(o=>[o.hang,`<b>${tkyDV(o.id)}</b>`,`<b>${fmtNum(o.diem,1)}</b>`,...T.nguon.map(n=>o.mod[n.ma]?`${o.mod[n.ma].hang}/${o.mod[n.ma].n}`:'–')])}]:[])]; })},
  {id:'dv.nghen', nh:'Đơn vị, tham mưu', tk:'dv', ten:'Đơn vị chậm nhiều mảng', re:/diem nghen|don vi[^.]{0,15}(cham|yeu|kem)|cham nhieu mang/, lay:(r,dv)=>[{cot:['STT','Đơn vị','Số mảng chậm','Chỉ tiêu chậm nhiều'], giua:[0,2], dong:tkyNghen(r.C).filter(o=>!dv||o.id===dv).map((o,i)=>[i+1,`<b>${tkyDV(o.id)}</b>`,o.mang.length,o.x.map(z=>`${esc(z.c.ten)}: ${tkyTo('bad',fmtKQ(z.c.dd,z.g.v))}`).join('<br>')])}]},
  {id:'dubao', nh:'Đơn vị, tham mưu', tk:'ns', ten:'Dự báo đến cuối năm', re:/du bao|uoc (dat|ca nam|thuc hien)|cuoi nam|kha nang (dat|hoan thanh)|ve dich/, lay:r=>[r.db.length?{ul:r.db.map(x=>x.t)}:{p:'<i>Chưa đủ số liệu 2 kỳ để dự báo.</i>'}]},
  {id:'quyet', nh:'Đơn vị, tham mưu', tk:'', ten:'Việc cần lãnh đạo quyết', re:/can (lanh dao )?quyet|xin y kien|trinh lanh dao/, lay:r=>[r.quyet.length?{ol:r.quyet.map(x=>x.t)}:{p:'<i>Không có.</i>'}]},
  {id:'tt', nh:'Đơn vị, tham mưu', tk:'tt', ten:'Tin cần chú ý', re:/truyen thong|bao chi|du luan|tin tuc|chinh sach moi/, lay:r=>tkyTrong(r.R,'tt',()=>{ const ds=r.C.tin.map(t=>({t,p:phanLoaiTin(t)})).filter(x=>(x.t.ngay||'')>=addDays(r.C.hom,-6)&&x.p.muc!=='Tham khảo').sort((a,b)=>b.p.diem-a.p.diem).slice(0,12); return [{cot:['STT','Tin','Loại, mức độ','Đơn vị đề xuất'], giua:[0], dong:ds.map((x,i)=>[i+1,`<b>${esc(x.t.tieu_de)}</b><br>${esc(x.p.host)} ${fmtDM(x.t.ngay)}${x.t.tom_tat?`<br>${esc(tkyNgan(x.t.tom_tat,260))}`:''}`,`${esc(x.p.loai)}<br>${esc(x.p.muc)}`,esc(x.p.dx)])}]; })},
];
const TKY_MAU_YC=[['Giao ban',['ns.tong','ns.sdd','cd','hl','ktn','ktc','no','dv','dubao']],['Việc trong ngày',['vb.gap','vb.hom','hop','cdao','quyet']],['Thu và nợ',['ns.tong','ns.sdd','ns.dv','no','dubao']],['Địa bàn',['xa','xa.cham','dv.nghen']]];
/* Đọc câu yêu cầu: tìm mục, đơn vị, xã, hạn, mức gấp (chạy trên máy) */
function tkyHieu(s){
  const co=String(s||'').normalize('NFC').toLowerCase(), t=norm(s), hom=homNayVN(), o={muc:[], dv:'', xa:[], han:'', gap:/\bgap\b|khan|hoa toc|ngay lap tuc|lam ngay/.test(t)}; if(!t) return o; let m;
  o.muc=TKY_MUC.filter(x=>x.re.test(t)||(x.co&&x.co.test(co))).map(x=>x.id);
  if((m=/(?:thue co so|tcs|\bcs)\s*(?:so\s*)?0?(\d{1,2})\b/.exec(t))&&+m[1]>=1&&+m[1]<=10) o.dv='TCS'+(+m[1]); else if(m=/(?:qldn|doanh nghiep so)\s*(?:so\s*)?0?([123])\b/.exec(t)) o.dv='QLDN'+m[1]; else if(m=/(?:phong kiem tra|\bkt)\s*(?:so\s*)?0?([12])\b/.exec(t)) o.dv='KT'+m[1]; else if(/\bcntk\b|cong nghe thong ke|cong nghe,? thong ke/.test(t)) o.dv='CNTK'; else if(/to chuc can bo|\btccb\b/.test(t)) o.dv='TCCB'; else if(/phong nghiep vu/.test(t)) o.dv='NVDTPC'; else if(/quan ly rui ro/.test(t)) o.dv='QLRR'; else if(/cua van phong/.test(t)) o.dv='VP';
  const X=TKY.r&&TKY.r.C.xa; if(X&&X.rows) o.xa=X.rows.filter(x=>{ const n=norm(x.ten), i=t.indexOf(n); return i>=0&&!/[a-z0-9]/.test(t[i+n.length]||' '); }).map(x=>x.ten); if(o.xa.length&&!o.muc.includes('xa')) o.muc.push('xa');
  if(/ngay mai|\bmai\b/.test(t)) o.han=addDays(hom,1); else if(/(?:truoc|xong|gui|nop|trinh|can|han|bao cao|lap)\s+(?:ngay |trong |vao |luc )*(?:hom nay|trong ngay|ngay hom nay)|(?<!\bden )(?:chieu nay|sang nay|cuoi ngay)/.test(t)) o.han=hom; else if(/(?:truoc|xong|gui|nop|trinh|can|han|bao cao|lap)\s+trong tuan|cuoi tuan/.test(t)){     // “đến hôm nay”, “việc hôm nay” là nội dung hỏi, không phải hạn
    const x=addDays(VBDC.dauTuan(hom),4); o.han=x<hom?hom:x; }
  if(m=/(?:ngay|truoc|han)\s*(\d{1,2})[\/.-](\d{1,2})(?:[\/.-](\d{4}))?/.exec(t)){ const y=m[3]||hom.slice(0,4), d=`${y}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`; if(+m[2]<=12&&+m[1]<=31) o.han=!m[3]&&d<addDays(hom,-60)?(+y+1)+d.slice(4):d; }
  if(o.dv&&!o.muc.length) o.muc=['dv']; return o;
}
function tkyDocYC(){ const f=TKY.f, o=tkyHieu(f.yc); f.muc=new Set(o.muc.filter(x=>f.tay.get(x)!==false)); f.tay.forEach((v,k)=>{ if(v) f.muc.add(k); }); if(!f.tayDV) f.dv=o.dv; f.xa=o.xa; if(!f.tayHan) f.han=o.han; if(!f.tayGap) f.gap=o.gap; }
function tkyLapNhanh(){
  const r=TKY.r, f=TKY.f, ds=TKY_MUC.filter(m=>f.muc.has(m.id)); if(!ds.length){ toast('Hãy chọn ít nhất 1 mục.','warn'); return; }
  const K=[], da=new Set(), tk=new Set(); let i=0; if(f.yc.trim()) K.push({p:`<b>Nội dung yêu cầu:</b> ${esc(f.yc.trim())}`});
  for(const m of ds){ const k=f.dv&&m.kdv||m.id; if(da.has(k)) continue; da.add(k); if(m.tk) tk.add(m.tk); K.push({h:`${TKY_LA[i++]}. ${f.dv&&m.kdv?'Thu ngân sách':m.ten}`}); try{ K.push(...m.lay(r,f.dv)); }catch(e){ console.error('Mục',m.id,e); K.push({p:'<i>Lỗi khi lấy số liệu mục này.</i>'}); } }
  const T=r.C.T; if(f.dv){ if(f.dx&&T&&T.dv[f.dv]&&!f.muc.has('dv')){ K.push({h:TKY_LA[i++]+'. Nhận xét đơn vị'},{ul:nhanXetDV(T,f.dv).map(x=>x.t)}); } }
  else { const dx=r.dx.filter(x=>tk.has(x.tk)), pb=r.pb.filter(x=>tk.has(x.tk)); if(f.dx&&dx.length) K.push({h:TKY_LA[i++]+'. Đề xuất, tham mưu'},{ol:dx.map(x=>x.t)}); if(f.pb&&pb.length) K.push({h:TKY_LA[i++]+'. Phản biện, lưu ý'},{ol:pb.map(x=>x.t)}); }
  TKY.bc=tkyGiay('Báo cáo nhanh theo yêu cầu của lãnh đạo',[f.dv?tenDayDV(f.dv):'Toàn Thuế thành phố',f.ld&&`người yêu cầu: ${f.ld}`,`${VBDC.thu(r.C.hom).toLowerCase()}, ngày ${fmtDate(r.C.hom)}`].filter(Boolean).join(' · '),K,r); ghiNK('Phòng Thư ký','Lập báo cáo nhanh'); tkyVe(); setTimeout(()=>$('#tkyKQ')?.scrollIntoView({block:'start',behavior:'smooth'}),40);
}
/* ---------- Sổ yêu cầu (khóa trên máy) ---------- */
function tkyLuuSo(ds){ const cu=addDays(homNayVN(),-60); return ghiJSON(TKY_KEY,ds.filter(y=>!y.xong||(y.xongLuc||'')>=cu).slice(0,200)); }
function tkyGhiSo(){ const f=TKY.f, nd=f.yc.trim()||TKY_MUC.filter(m=>f.muc.has(m.id)).map(m=>m.ten).join('; '); if(!nd){ toast('Hãy ghi nội dung yêu cầu.','warn'); return; }
  const ds=docJSON(TKY_KEY,[]); ds.unshift({id:'yc'+Date.now().toString(36), nd, ld:f.ld.trim(), han:f.han||'', gap:!!f.gap, dv:f.dv, muc:[...f.muc], luc:new Date().toISOString(), xong:false}); if(tkyLuuSo(ds)===false){ toast('Không lưu được trên máy này.','err'); return; } toast('✔ Đã ghi vào sổ yêu cầu.','ok'); tkyCapNhat(); tkyVe(); }

/* =====================================================================
   GIAO DIỆN
   ===================================================================== */
const TKY_TOC=['#1f2937','#4b2e1e','#111827','#5b3a1e'];
const tkyNguoi=(mau,i,to)=>`<svg class="tky-ng${to?' to':''}" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="31" fill="${rgbaHex(mau,.16)}"/><path d="M9 60c1-13 10-19 23-19s22 6 23 19z" fill="${mau}"/><path d="M26 41l6 8 6-8z" fill="#fff"/><path d="M31 47h2l2 10-3 3-3-3z" fill="${to?'#dc2626':'#0f172a'}" opacity=".8"/><circle cx="32" cy="26" r="12" fill="#f3c9a5"/><path d="${i%2?'M19 27c-2-13 6-18 13-18s15 5 13 18c-2-5-5-8-13-9-6 1-11 4-13 9z':'M18 34c-3-17 5-25 14-25s17 8 14 25c-1-8-4-14-9-15-6 1-14 0-15 4-2 4-3 7-4 11z'}" fill="${TKY_TOC[i%4]}"/><circle cx="27.6" cy="27" r="1.4" fill="#1f2937"/><circle cx="36.4" cy="27" r="1.4" fill="#1f2937"/><path d="M28 32.5c2 2 6 2 8 0" stroke="#9a5b3c" stroke-width="1.5" fill="none" stroke-linecap="round"/></svg>`;
const tkyLv=lv=>({bad:'🔴',warn:'🟡',info:'ℹ️'}[lv]||'•');
const tkyHan=(v,hom)=>{ if(!v.han) return ''; const c=diffDays(hom,v.han); return `<span class="tky-han ${c<0?'qua':c===0?'nay':c<=3?'gan':''}"><b>${v.gio?esc(v.gio)+' · ':''}${fmtDM(v.han)}</b>${c<0?`qua ${-c} ngày`:c===0?'hôm nay':`còn ${c} ngày`}</span>`; };
function tkyDongViec(v,hom){ const x=TKY_DS.find(y=>y.ma===v.tk); return `<li class="${v.gap?'gap':''}" style="--mc:${x?x.mau:'#1d4ed8'}"><div class="n">${v.khan?`<em>${esc(v.khan)}</em> `:''}${v.nd}${v.lam?`<span class="l">→ ${v.lam}</span>`:''}<small>${[tkyTen(v.tk),v.goc,v.dv&&'Đơn vị: '+v.dv,v.ngayVB&&'Ngày văn bản: '+fmtDate(v.ngayVB),v.ngayDen&&'Đến: '+fmtDate(v.ngayDen)].filter(Boolean).join(' · ')}</small></div><div class="p">${tkyHan(v,hom)}<button class="btn sm" data-tky="viec" data-id="${v.id}"><i class="tkl-cham ${v.b}"></i>${TKY_BUOC[tkyThu(v.b)].gon}</button>${v.k?`<a class="btn sm" href="van-ban-den.html#vb=${encodeURIComponent(v.k)}">Mở văn bản</a>`:''}${v.yc?`<button class="btn sm" data-tky="ycmo" data-id="${v.yc}">Lập báo cáo</button>`:''}</div></li>`; }
const tkyDsViec=(ds,hom,n)=>ds.length?`<ul class="tky-viec">${ds.slice(0,n||999).map(v=>tkyDongViec(v,hom)).join('')}</ul>`:'<p class="muted">Không có việc.</p>';
const tkyNutBC=k=>`<button class="btn" data-tky="chep" data-k="${k}">📋 Sao chép</button><button class="btn" data-tky="word" data-k="${k}">⬇ Word</button><button class="btn" data-tky="pdf" data-k="${k}">⬇ PDF</button><button class="btn" data-tky="in" data-k="${k}">🖨 In</button>`;
const tkyTo2=(html,id)=>`<div class="tky-giay-w"${id?` id="${id}"`:''}><div class="tky-giay">${html}</div></div>`;

/* ---------- Mô hình phòng làm việc: ảnh dựng sẵn + chỗ ngồi (nguon/phong_thu_ky.*) + hai màn hình điều hành trên tường ---------- */
const TKP="@@PHONGTK@@";
const tkyViTri=ma=>{ const a=(TKP.rong||{})[ma]||[50,50], b=(TKP.hep||{})[ma]||a; return `--x:${a[0]}%;--y:${a[1]}%;--hx:${b[0]}%;--hy:${b[1]}%`; };
const tkyLocViec=(r,b)=>[...r.viec,...r.xong].filter(v=>(!TKY.loctk||v.tk===TKY.loctk||(TKY.loctk==='rieng'&&!!tkyRG(v)))&&(b==='tat'?v.b!=='xong':v.b===b));
const tkyHanGon=(v,hom)=>{ if(v.b==='xong') return `<em class="xong">✔ ${fmtDM(v.ngayXong)}</em>`; if(!v.han) return ''; const c=diffDays(hom,v.han); return `<em class="${c<0?'qua':c===0?'nay':c<=3?'gan':''}">${c===0?(v.gio?esc(v.gio):'hôm nay'):fmtDM(v.han)}</em>`; };
const tkyChonTK=(id,chon,dau)=>`<select data-tkys="${id}" aria-label="${dau}">${id==='loctk'?'<option value="">Tất cả thư ký</option>':''}${(id==='loctk'?[]:['chinh']).concat(TKY_DS.map(x=>x.ma)).map(ma=>`<option value="${ma}"${ma===chon?' selected':''}>${id==='loctk'?tkyTen(ma):tkyTenTK(ma)}</option>`).join('')}</select>`;
/* 4 bước của một việc, bấm vào bước nào là chuyển sang bước đó */
function tkyBuocHTML(v){ const n=tkyThu(v.b), ai=[tkyTenTK(v.tk),v.dv?tkyNgan(tkyChu(v.dv),44):'Đơn vị chủ trì','Lãnh đạo Thuế thành phố',v.b==='xong'?fmtDM(v.ngayXong):'']; return `<ol class="tkl-buoc">${TKY_BUOC.map((b,i)=>`<li class="${i<n?'qua':i===n?'nay':''} ${b.ma}"><button data-tky="buoc" data-id="${v.id}" data-b="${b.ma}"${i===n?' aria-current="step"':''} title="Chuyển sang: ${b.ten}"${v.het?' disabled':''}><i>${i<n||v.b==='xong'?'✓':i+1}</i><b>${b.gon}</b><small>${esc(ai[i]||'')}</small></button></li>`).join('')}</ol>`; }
function tkyNutViec(v,gon){ const n=tkyThu(v.b), sau=TKY_BUOC[n+1]; return `${!v.het&&sau?`<button class="btn primary" data-tky="buoc" data-id="${v.id}" data-b="${sau.ma}" title="Chuyển sang: ${sau.ten}">${sau.ma==='xong'?'✔ Đã xong':gon?'Chuyển bước ▸':'Chuyển: '+sau.gon+' ▸'}</button>`:!v.het?`<button class="btn" data-tky="buoc" data-id="${v.id}" data-b="lam">↩ Mở lại</button>`:''}${v.hop?`<button class="btn" data-tky="pchop" data-id="${v.id}">🗓 Phân công${gon?'':' họp'}</button>`:''}${v.yc&&v.b!=='xong'?`<button class="btn" data-tky="ycmo" data-id="${v.yc}">📄 Lập báo cáo</button>`:''}${v.k?`<a class="btn" href="van-ban-den.html#vb=${encodeURIComponent(v.k)}">📥 ${gon?'Văn bản':'Mở văn bản'}</a>`:''}${gon?`<button class="btn" data-tky="viec" data-id="${v.id}">🔍 Chi tiết</button>`:`<button class="btn" data-tky="chepv" data-id="${v.id}">📋 Sao chép</button>`}`; }
function tkyManTrai(r){
  const ds=tkyLocViec(r,TKY.buoc), nut=[{ma:'tat',gon:'Tất cả'},...TKY_BUOC];
  return `<div class="h"><b>LUỒNG VIỆC</b>${tkyChonTK('loctk',TKY.loctk,'Lọc theo thư ký')}<button data-tky="bang" title="Phóng to bảng luồng việc" aria-label="Phóng to bảng luồng việc">⤢</button></div>
    <div class="b">${nut.map(b=>`<button class="${b.ma}${TKY.buoc===b.ma?' on':''}" data-tky="locb" data-b="${b.ma}"><b>${tkyLocViec(r,b.ma).length}</b>${b.gon}</button>`).join('')}</div>
    <ul class="ds" tabindex="-1">${ds.map(v=>`<li><button class="${v.gap?'gap ':''}${v.id===TKY.sel?'on':''}" data-tky="chon" data-id="${v.id}"><i title="${esc(tkyTenTK(v.tk))}">${tkyDS(v.tk).icon}</i><span>${v.khan?`<u>${esc(v.khan)}</u> `:''}${esc(tkyNgan(tkyChu(v.nd),170))}</span>${tkyHanGon(v,r.C.hom)}</button></li>`).join('')||'<li class="k">Không có việc ở bước này.</li>'}</ul>`;
}
function tkyManPhai(r){
  const ds=tkyLocViec(r,TKY.buoc), v=tkyTim(TKY.sel), i=v?ds.indexOf(v):-1;
  if(!v) return '<div class="h"><b>THÔNG TIN VIỆC</b></div><p class="k">Chọn một việc trên màn hình bên trái.</p>';
  return `<div class="h"><b>THÔNG TIN VIỆC</b><button data-tky="lk" data-d="-1" aria-label="Việc trước"${i>0?'':' disabled'}>◀</button><small>${i<0?'–':i+1}/${ds.length}</small><button data-tky="lk" data-d="1" aria-label="Việc sau"${i<ds.length-1?'':' disabled'}>▶</button></div>
    <div class="g"><div class="t">${v.khan?`<u>${esc(v.khan)}</u> `:''}${v.nd}</div>
    <div class="m">${[v.dv&&`<span>🏢 ${v.dv}</span>`,v.goc&&`<span>📄 ${v.goc}</span>`,v.han&&`<span>⏰ ${v.gio?esc(v.gio)+' ':''}${fmtDate(v.han)}</span>`].filter(Boolean).join('')}</div>
    ${tkyBuocHTML(v)}</div><div class="n">${tkyNutViec(v,true)}</div>`;
}
/* Vẽ lại riêng hai màn hình, giữ chỗ đang cuộn */
function tkyVeMan(){ const r=TKY.r, a=$('#tkpM1'), b=$('#tkpM2'); if(!r||!a||!b) return; const y=$('.ds',a)?.scrollTop||0; a.firstElementChild.innerHTML=tkyManTrai(r); b.firstElementChild.innerHTML=tkyManPhai(r); $('.ds',a).scrollTop=y; }
function tkyMoHinh(r){
  if(!tkyTim(TKY.sel)) TKY.sel=(tkyLocViec(r,TKY.buoc)[0]||r.viec[0]||{}).id||null;
  const ng=(ma,ten,mau,viec,tt,noi)=>{ const g=viec.filter(v=>v.gap).length, n=viec.length; return `<button class="tkp-ng ${tt}" data-tky="mo" data-ma="${ma}" style="--mc:${mau};${tkyViTri(ma)}" aria-label="${tkyTenTK(ma)}: ${n} việc"><span class="ten"><i></i>${ten}${n?`<b class="${g?'gap':''}">${n}</b>`:''}</span><span class="noi">${noi}</span></button>`; };
  const man=k=>{ const m=TKP[k]||[0,0,50,30]; return `left:${m[0]}%;top:${m[1]}%;width:${m[2]}%;height:${m[3]}%`; }, tl=TKP.cr||[1880,1098], th=TKP.ch||[960,1420];
  return `<div class="tkp-khung"><div class="tkp" style="--tl:${tl[0]}/${tl[1]};--tn:${(tl[0]/tl[1]).toFixed(4)};--th:${th[0]}/${th[1]}">
    <div class="tkp-tren"><div class="tkp-dau"><h2>Phòng Thư ký</h2><p>${VBDC.thu(r.C.hom)}, ${fmtDate(r.C.hom)} · ${TKY_DS.length} thư ký tổng hợp lúc <span id="tkyGio">${tkyGio(r)}</span></p></div>
    <div class="tkp-nut"><button class="btn primary" data-tky="bn" data-ma="tong">⚡ Báo cáo nhanh</button><button class="btn" data-tky="toi" data-tab="D">📄 Báo cáo lãnh đạo</button><button class="btn" data-tky="toi" data-tab="C">📝 Yêu cầu đột xuất</button><button class="btn" data-tky="kieu" data-v="ds">☰ Xem dạng danh sách</button></div></div>
    <div class="tkp-san"><div class="tkp-man m1" id="tkpM1" style="${man('man1')}"><div>${tkyManTrai(r)}</div></div><div class="tkp-man m2" id="tkpM2" style="${man('man2')}"><div>${tkyManPhai(r)}</div></div>
    <div class="tkp-phong"><div class="tkp-anh"></div>${ng('chinh','Thư ký chính','#1d4ed8',r.so.viec,r.L.gap.length?'bad':'good',r.nam[0])}${TKY_DS.map(x=>{ const R=r.R[x.ma]; return ng(x.ma,x.gon,x.mau,R.gom||R.viec,R.trong?'na':R.tt,R.trong||R.chot); }).join('')}</div></div>
  </div></div>`;
}
/* Phong bì bay từ bàn này sang bàn khác khi luân chuyển việc */
function tkyBay(tu,den,nhe){
  const ph=$('#p-tk .tkp-phong'), tim=ma=>ma==='nhan'?$('#tkpM1'):$(`[data-ma="${ma}"]`,ph), a=ph&&tim(tu), b=ph&&tim(den); if(!a||!b||a===b||!ph.animate||matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const g=ph.getBoundingClientRect(), t=e=>{ const q=e.getBoundingClientRect(); return [q.left-g.left+q.width/2,q.top-g.top+q.height*(e.id?.8:.35)]; }, [x0,y0]=t(a), [x1,y1]=t(b); if(!a.offsetWidth||!b.offsetWidth) return;
  const e=document.createElement('span'); e.className='tkp-thu'+(nhe?' nhe':''); e.textContent='✉️'; ph.appendChild(e); const cao=Math.min(90,Math.hypot(x1-x0,y1-y0)*.3), kf=[]; for(let i=0;i<=12;i++){ const k=i/12; kf.push({transform:`translate(${x0+(x1-x0)*k}px,${y0+(y1-y0)*k-Math.sin(Math.PI*k)*cao}px) translate(-50%,-50%) scale(${.7+Math.sin(Math.PI*k)*.6})`,opacity:i===0||i===12?0:1}); }
  e.animate(kf,{duration:nhe?2600:1500,easing:'ease-in-out'}).onfinish=()=>{ e.remove(); if(!nhe&&b.isConnected){ b.classList.add('nhan'); setTimeout(()=>b.classList.remove('nhan'),900); } };
}
/* Nhịp luân chuyển nền: việc mới từ màn hình Luồng việc về thư ký, việc chờ duyệt lên Thư ký chính */
function tkyNhip(){ const r=TKY.r; if(!r||TKY.tab!=='A'||TKY.kieu!=='mh'||TKY.mo||document.visibilityState!=='visible'||!$('#p-tk .tkp-phong')?.offsetWidth) return; const ds=r.viec.filter(v=>v.tk!=='chinh'&&(v.b==='nhan'||v.b==='duyet')); if(!ds.length) return; const v=ds[Math.floor(Math.random()*ds.length)]; v.b==='nhan'?tkyBay('nhan',v.tk,true):tkyBay(v.tk,'chinh',true); }

function tkyVePhong(r){
  const L=r.L, mh=TKY.kieu==='mh', o=(n,t,m,tab,loc)=>`<button data-tky="toi" data-tab="${tab}"${loc?` data-loc="${loc}"`:''} class="${n&&m?m:''}"><b>${n}</b><span>${t}</span></button>`;
  const the=(x,i)=>{ const R=r.R[x.ma], sv=(R.gom||R.viec).length, dem=[sv&&`${sv} việc`,R.dx.length+R.quyet.length&&`${R.dx.length+R.quyet.length} đề xuất`,R.pb.length&&`${R.pb.length} phản biện`].filter(Boolean);
    return `<button class="tky-ban" data-tky="mo" data-ma="${x.ma}" style="--mc:${x.mau}"><span class="d">${tkyNguoi(x.mau,i)}<i>${x.icon}</i></span><span class="t"><b>${x.ten}</b><i class="tr ${R.trong?'na':R.tt}">${R.trong?TKY_TT.na:R.nhan||TKY_TT[R.tt]}</i>${!R.trong&&R.ngay&&R.ngay!==r.C.hom?` <small>đến ${fmtDM(R.ngay)}</small>`:''}</span><span class="c">${R.trong||R.chot}</span><span class="f">${dem.map(s=>`<i>${s}</i>`).join('')||'<i>Không có việc</i>'}</span></button>`; };
  const khoi=(ten,k)=>`<h4 class="tky-kh">${ten}</h4><div class="tky-luoi${k==='nv'||k==='dh'?'':' mot'}">${TKY_DS.map((x,i)=>x.khoi===k?the(x,i):'').join('')}</div>`, ds=(tieu,arr,n)=>`<div class="card tky-the"><h3>${tieu}${arr.length?` <span>${arr.length}</span>`:''}</h3>${arr.length?`<ol>${arr.slice(0,n).map(x=>`<li>${x.lv?tkyLv(x.lv)+' ':''}${x.t}<small>${tkyTen(x.tk)}</small></li>`).join('')}</ol>${arr.length>n?`<button class="btn sm" data-tky="toi" data-tab="D">Xem đủ ${arr.length} nội dung</button>`:''}`:'<p class="muted">Không có.</p>'}</div>`;
  return `${mh?tkyMoHinh(r):''}<div class="card tky-the"><h3>⚡ Báo cáo nhanh đi họp</h3>${tkyTheBN(r)}</div><div class="tky-chinh"><div class="a">${tkyNguoi('#38bdf8',2,true)}<div>${mh?'<h2>Thư ký chính báo cáo</h2>':`<small>PHÒNG THƯ KÝ</small><h2>Thư ký chính báo cáo</h2><p>${VBDC.thu(r.C.hom)}, ${fmtDate(r.C.hom)} · ${TKY_DS.length} thư ký tổng hợp lúc <span id="tkyGio">${tkyGio(r)}</span></p>`}</div>${mh?'':'<button class="btn primary" data-tky="kieu" data-v="mh">🏢 Xem dạng mô hình</button><button class="btn" data-tky="bang">🔀 Luồng việc</button><button class="btn" data-tky="toi" data-tab="D">📄 Báo cáo lãnh đạo</button>'}</div>
    <ul>${r.nam.map(t=>`<li>${t}</li>`).join('')}</ul><div class="s">${o(L.gap.length,'hỏa tốc, gấp','bad','B','gap')}${o(L.hom.length,'việc hôm nay','warn','B','hom')}${o(L.tuan.length,`việc đến ${VBDC.dm(r.C.den)}`,'','B','tuan')}${o(L.dd.length,'việc đôn đốc','','B','dd')}${o(r.quyet.length,'cần lãnh đạo quyết','warn','D')}</div></div>
    ${mh?'':khoi('Phục vụ lãnh đạo','rg')+khoi('Khối điều hành','dh')+khoi('Khối nghiệp vụ','nv')+khoi('Kiểm tra chéo','pb')}
    <div class="tky-ba">${ds('🖋 Cần lãnh đạo quyết',r.quyet,5)}${ds('💡 Đề xuất, tham mưu',r.dx,6)}${ds('⚖ Ý kiến phản biện',r.pb,6)}</div>`;
}
function tkyVeViec(r){
  const L=r.L, loc=[['gap','🔥 Hỏa tốc, gấp'],['hom','Hôm nay'],['tuan',`Đến ${VBDC.dm(r.C.den)}`],['dd','Đôn đốc chỉ tiêu'],['tat','Tất cả']], ds=L[TKY.loc]||L.hom, n=TKY.het?999:40;
  datXL('tkyViec',{phan:'tk', ten:'10_Viec_phai_lam', tieuDe:'VIỆC PHẢI LÀM – '+tkyChu(loc.find(x=>x[0]===TKY.loc)[1]).toUpperCase(), hdr:['STT','Việc phải làm','Yêu cầu','Nguồn','Đơn vị chủ trì','Ngày văn bản','Ngày đến','Hạn','Mức độ','Thư ký'], fmt:[], rows:ds.map((v,i)=>[i+1,tkyChu(v.nd),tkyChu(v.lam),tkyChu(v.goc),tkyChu(v.dv),v.ngayVB?fmtDate(v.ngayVB):'',v.ngayDen?fmtDate(v.ngayDen):'',v.han?fmtDate(v.han):'',v.gap?(v.khan||'Gấp'):'',tkyTen(v.tk)])});
  return `<div class="card tky-the"><div class="tky-loc">${loc.map(([k,t])=>`<button class="${TKY.loc===k?'on':''}" data-tky="loc" data-loc="${k}">${t} <b>${L[k].length}</b></button>`).join('')}<span class="gian"></span><button class="btn sm" data-tky="chepviec">📋 Sao chép</button><button class="btn sm" data-xl="tkyViec">📊 Excel</button></div>${tkyDsViec(ds,r.C.hom,n)}${ds.length>n?`<button class="btn" data-tky="het">Hiện tất cả ${ds.length} việc</button>`:''}</div>`;
}
function tkyVeYC(r){
  const f=TKY.f, nhom=[...new Set(TKY_MUC.map(m=>m.nh))], ld=dsLanhDao(), so=r.C.so, mo=so.filter(y=>!y.xong), xong=so.filter(y=>y.xong), dvs=[...PHONG_TC,...TCS,...VBDC.DS_DON_VI.filter(x=>!PHONG_TC.includes(x)&&!TCS.includes(x))];
  return `<div class="tky-yc"><div class="card tky-the"><h3>⚡ Yêu cầu của lãnh đạo</h3>
    <textarea id="tkyYC" rows="2" placeholder="Gõ yêu cầu, ví dụ: số thu và nợ của Thuế cơ sở 3, báo cáo trước 15/12. App tự chọn mục bên dưới.">${esc(f.yc)}</textarea>
    <div class="tky-hang"><label>Người yêu cầu<input type="text" id="tkyLD" list="tkyDSLD" value="${esc(f.ld)}" placeholder="Không bắt buộc"><datalist id="tkyDSLD">${ld.map(o=>`<option value="${esc(o.ten)}">${esc(o.cv)}</option>`).join('')}</datalist></label><label>Phạm vi<select id="tkyDVi"><option value="">Toàn thành phố</option>${dvs.map(id=>`<option value="${id}"${f.dv===id?' selected':''}>${tkyDV(id)}</option>`).join('')}</select></label><label>Hạn báo cáo<input type="date" id="tkyHanB" value="${esc(f.han)}"></label><label class="o"><input type="checkbox" id="tkyGap"${f.gap?' checked':''}> Gấp</label></div>
    <div class="tky-mau"><span>Chọn nhanh:</span>${TKY_MAU_YC.map(([t],i)=>`<button class="btn sm" data-tky="mau" data-i="${i}">${t}</button>`).join('')}<button class="btn sm" data-tky="bo">Bỏ chọn</button></div>
    ${nhom.map(n=>`<div class="tky-nhom"><small>${n}</small><div>${TKY_MUC.filter(m=>m.nh===n).map(m=>`<button class="tky-chip${f.muc.has(m.id)?' on':''}" aria-pressed="${f.muc.has(m.id)}" data-tky="muc" data-id="${m.id}">${m.ten}</button>`).join('')}</div></div>`).join('')}
    <div class="tky-kem"><span>Kèm theo:</span>${[['bang','Bảng theo đơn vị'],['dx','Đề xuất, tham mưu'],['pb','Phản biện, lưu ý']].map(([k,t])=>`<label class="o"><input type="checkbox" data-tkyk="${k}"${f[k]?' checked':''}> ${t}</label>`).join('')}</div>
    <div class="tky-nut"><button class="btn primary" data-tky="lap"><span>📄 Lập báo cáo nhanh (<b id="tkySL">${f.muc.size}</b> mục)</span></button><button class="btn" data-tky="ghi">＋ Ghi vào sổ yêu cầu</button></div></div>
    <div class="card tky-the"><h3>📒 Sổ yêu cầu${mo.length?` <span>${mo.length}</span>`:''}</h3>${mo.length?`<ul class="tky-viec">${mo.map(y=>`<li class="${y.gap?'gap':''}" style="--mc:#1d4ed8"><div class="n">${y.gap?'<em>Gấp</em> ':''}${esc(y.nd)}<small>${[y.ld&&esc(y.ld),y.dv&&tkyDV(y.dv),'ghi '+esc(fmtLuc(y.luc))].filter(Boolean).join(' · ')}</small></div><div class="p">${tkyHan(y,r.C.hom)}<button class="btn sm" data-tky="ycmo" data-id="${y.id}">Lập báo cáo</button><button class="btn sm" data-tky="ycxong" data-id="${y.id}">✔ Đã báo cáo</button></div></li>`).join('')}</ul>`:'<p class="muted">Chưa có yêu cầu nào đang chờ.</p>'}
    ${xong.length?`<details><summary>Đã báo cáo (${xong.length})</summary><ul class="tky-viec xong">${xong.slice(0,30).map(y=>`<li style="--mc:#15803d"><div class="n">${esc(y.nd)}<small>${[y.ld&&esc(y.ld),'xong '+fmtDate(y.xongLuc)].filter(Boolean).join(' · ')}</small></div><div class="p"><button class="btn sm" data-tky="yclai" data-id="${y.id}">Mở lại</button><button class="btn sm" data-tky="ycxoa" data-id="${y.id}">Xóa</button></div></li>`).join('')}</ul></details>`:''}</div></div>
    ${TKY.bc?`<div class="card tky-the" id="tkyKQ"><h3>📄 ${esc(TKY.bc.tieu)}</h3><div class="tky-nut">${tkyNutBC('nhanh')}</div>${tkyTo2(TKY.bc.html)}</div>`:''}`;
}
function tkyVeBC(){ const b=tkyBaoCao(TKY.gon); TKY.bcLD=b; return `<div class="card tky-the"><div class="tky-loc"><button class="${TKY.gon?'on':''}" data-tky="gon" data-v="1">Bản gọn</button><button class="${TKY.gon?'':'on'}" data-tky="gon" data-v="0">Bản đầy đủ</button><span class="gian"></span>${tkyNutBC('ld')}</div>${tkyTo2(b.html)}</div>`; }
function tkyVe(){
  const el=$('#p-tk'), r=TKY.r; if(!el||!r) return; const tabs=[['A','A. Phòng làm việc'],['B',`B. Việc phải làm (${r.L.hom.length+r.L.tuan.length})`],['C','C. Yêu cầu đột xuất'],['D','D. Báo cáo lãnh đạo']]; TKY.cho=false; const cuon=$('#tkpM1 .ds')?.scrollTop||0;
  el.innerHTML=`<div class="subtabs no-export">${tabs.map(([k,t])=>`<button class="subtab ${TKY.tab===k?'on':''}" data-tky="toi" data-tab="${k}" style="--tc:#1d4ed8">${t}</button>`).join('')}</div><div class="tky">${({A:tkyVePhong,B:tkyVeViec,C:tkyVeYC,D:tkyVeBC}[TKY.tab]||tkyVePhong)(r)}</div>`;
  const st=$('.subtabs',el), on=$('.subtab.on',el); if(st){ st.style.setProperty('--tcon','#1d4ed8'); if(on&&st.scrollWidth>st.clientWidth) st.scrollLeft=on.offsetLeft-8; } if(cuon&&$('#tkpM1 .ds')) $('#tkpM1 .ds').scrollTop=cuon; if(TKY.mo) tkyVeBan();
}
/* Thoát quản trị: xóa kết quả khỏi màn hình, bộ nhớ */
function tkyDon(){ if(!TKY.r&&!TKY.bc) return; if(TKY.mo) tkyDongBan(); Object.assign(TKY,{r:null,k:null,bc:null,bcLD:null,bn:null,layLuc:{},daThay:null,cho:false,sel:null,loctk:'',buoc:'tat',lui:[]}); Object.assign(TKY.f,{yc:'',ld:'',han:'',gap:false,dv:'',xa:[],muc:new Set(),tay:new Map()}); const p=$('#p-tk'); if(p) p.innerHTML=''; $('#tkyDem')?.classList.add('hidden'); }
/* Nút trên Trang chủ */
function nutThuKy(){ if(!laThuKy()) return ''; try{ if(!TKY.r||TKY.r.vbd!==VBD.full||Date.now()-TKY.r.luc>20000) tkyCapNhat(); }catch(e){ console.warn('Thư ký:',e); } const L=TKY.r&&TKY.r.L; return `<button class="nut-tk" data-go="tk">👥 Phòng Thư ký${L?` <small>·</small> ${L.gap.length?`<b>${L.gap.length}</b> <small>việc gấp ·</small> `:''}<small>${L.hom.length} việc hôm nay</small>`:''}</button>`; }
const tkyDangGo=()=>{ const a=document.activeElement; return !!(a&&a.closest&&a.closest('#p-tk,#tkyBan')&&a.type!=='checkbox'&&!a.dataset.tkys&&/^(TEXTAREA|INPUT|SELECT)$/.test(a.tagName)); };
const tkyGio=r=>new Date(r.luc).toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'});
function renderTK(){ if(!laThuKy()) return; if(CO_VBD) setTimeout(()=>{ taiVBD(); taiTin(); if(Date.now()-DB.luc>5*60000) docDB(); },0); const r=tkyCapNhat(), co=!!$('#p-tk .tky');
  const k=JSON.stringify([r.C.hom,r.gia,r.viec,r.xong,r.nam,r.quyet,r.dx,r.pb,r.db,(r.R.rieng.theo||[]).length,TKY_DS.map(x=>[r.R[x.ma].trong,r.R[x.ma].so,r.R[x.ma].cau])]); if(co&&k===TKY.k){ const g=$('#tkyGio'); if(g) g.textContent=tkyGio(r); return; }     // không có gì mới: giữ nguyên màn hình đang đọc
  TKY.k=k; if(co&&tkyDangGo()){ TKY.cho=true; return; } tkyVe(); }

/* ---------- Cửa sổ một việc ---------- */
function tkyCTViec(v,hom){
  const moc=(v.moc||[]).filter(x=>x[1]).map(([t,d])=>[t,String(d).slice(0,10)]).sort((a,b)=>a[1]<b[1]?-1:1), o=(t,h)=>h?`<div><small>${t}</small><span>${h}</span></div>`:'';
  return `<p class="tkl-nd">${v.khan?`<em>${esc(v.khan)}</em> `:''}${v.nd}</p>${v.lam?`<p class="tkl-lam">→ ${v.lam}</p>`:''}
    <h4>Các bước</h4>${tkyBuocHTML(v)}
    ${moc.length?`<h4>Mốc thời gian</h4><ol class="tkl-moc">${moc.map(([t,d])=>{ const c=diffDays(hom,d); return `<li class="${c<0?'qua':c===0?'nay':''}"><i></i><b>${fmtDate(d)}</b><span>${t}</span><small>${c===0?'hôm nay':c>0?`còn ${c} ngày`:''}</small></li>`; }).join('')}</ol>`:''}
    <h4>Thông tin</h4><div class="tkl-tt">${o('Đơn vị chủ trì',v.dv)}${o('Nguồn',v.goc)}${o('Hạn',v.han?`${v.gio?esc(v.gio)+' ngày ':''}${fmtDate(v.han)}`:'')}${o('Trích yếu',v.ty)}</div>
    ${v.het?'':`<div class="tkl-chuyen"><label>Thư ký phụ trách ${tkyChonTK('chuyen',v.tk,'Chuyển cho thư ký khác')}</label></div>`}
    <div class="tky-nut">${tkyNutViec(v)}</div>
    <h4>Ghi chú, nhật ký</h4><div class="tkl-gc"><textarea id="tkyGC" rows="2" maxlength="500" placeholder="Ghi chú xử lý, ý kiến lãnh đạo…"></textarea><button class="btn" data-tky="gc" data-id="${v.id}">Ghi</button></div>
    ${(v.nk||[]).length?`<ul class="tkl-nk">${v.nk.map(n=>`<li><small>${esc(fmtLuc(n.l))}</small>${esc(n.t)}</li>`).join('')}</ul>`:''}`;
}
/* ---------- Bảng luồng việc: 4 cột, kéo thả hoặc bấm ◀ ▶ ---------- */
function tkyBang(r){
  return `<div class="tkl-loc">${tkyChonTK('loctk',TKY.loctk,'Lọc theo thư ký')}</div><div class="tkl-bang">${TKY_BUOC.map((b,i)=>{ const ds=tkyLocViec(r,b.ma); return `<section class="${b.ma}" data-cot="${b.ma}"><h5>${b.ten} <span>${ds.length}</span></h5><div>${ds.map(v=>`<article class="${v.gap?'gap':''}" style="--mc:${tkyDS(v.tk).mau}" data-id="${v.id}"${v.het?'':' draggable="true"'}><button class="x" data-tky="viec" data-id="${v.id}"><small>${tkyDS(v.tk).icon} ${v.tk==='chinh'?'Thư ký chính':tkyTen(v.tk)}</small><b>${v.khan?`<em>${esc(v.khan)}</em> `:''}${esc(tkyNgan(tkyChu(v.nd),150))}</b>${v.dv?`<span>${esc(tkyNgan(tkyChu(v.dv),70))}</span>`:''}</button><div class="c">${tkyHanGon(v,r.C.hom)}${v.het?'':`${i?`<button data-tky="buoc" data-id="${v.id}" data-b="${TKY_BUOC[i-1].ma}" title="Lùi: ${TKY_BUOC[i-1].ten}" aria-label="Lùi một bước">◀</button>`:''}${i<3?`<button data-tky="buoc" data-id="${v.id}" data-b="${TKY_BUOC[i+1].ma}" title="Chuyển: ${TKY_BUOC[i+1].ten}" aria-label="Chuyển bước tiếp">▶</button>`:''}`}</div></article>`).join('')||'<p class="k">Không có việc</p>'}</div></section>`; }).join('')}</div>`;
}
/* ---------- Bàn làm việc của một thư ký ---------- */
function tkyVeBan(){
  const el=$('#tkyBan'), mo=TKY.mo||''; if(!el||!mo) return; const than=$('.tky-than',el), y=than.scrollTop, bg=$('.tkl-bang',than), cx=bg?bg.scrollLeft:0, cy=bg?[...bg.querySelectorAll('section>div')].map(d=>d.scrollTop):[], dau=(a,b)=>{ $('small',el).textContent=a; $('h2',el).textContent=b; };
  el.classList.toggle('rong',mo==='@bang'||mo==='rieng'); $('.tkl-lui',el).classList.toggle('hidden',!TKY.lui.length);
  if(mo==='@bang'){ dau('PHÒNG THƯ KÝ','🔀 Luồng công việc'); than.innerHTML=tkyBang(TKY.r); const b=$('.tkl-bang',than); b.scrollLeft=cx; [...b.querySelectorAll('section>div')].forEach((d,i)=>d.scrollTop=cy[i]||0); than.scrollTop=y; return; }
  if(mo.startsWith('@v:')){ const v=tkyTim(mo.slice(3)); if(!v){ dau('LUỒNG VIỆC','Việc đã hết'); than.innerHTML='<p class="muted">Việc này không còn trong danh sách.</p>'; return; } dau(tkyTenTK(v.tk).toUpperCase(),`${tkyDS(v.tk).icon} ${tkyNgan(tkyChu(v.goc)||tkyChu(v.nd),90)}`); than.innerHTML=tkyCTViec(v,TKY.r.C.hom); than.scrollTop=y; return; }
  if(mo==='@bn'){ tkyVeBN(than,dau); than.scrollTop=y; return; }
  if(mo==='rieng'){ dau(`PHỤC VỤ LÃNH ĐẠO · TỔNG HỢP LÚC ${tkyGio(TKY.r)}`,'👔 Thư ký riêng'); const giu=[...than.querySelectorAll('details[data-rg]')].map(d=>[d.dataset.rg,d.open]); than.innerHTML=tkyBanRieng(TKY.r); giu.forEach(([k,o])=>{ const d=than.querySelector(`details[data-rg="${k}"]`); if(d) d.open=o; }); than.scrollTop=y; return; }
  if(mo==='chinh'){ const r=TKY.r; dau(`TỔNG HỢP LÚC ${tkyGio(r)}`,'👤 Thư ký chính'); than.innerHTML=`<h4>Nắm nhanh</h4><ol>${r.nam.map(t=>`<li>${t}</li>`).join('')}</ol>${r.so.viec.length?`<h4>Việc của Thư ký chính (${r.so.viec.length})</h4>${tkyDsViec([...r.so.viec].sort((a,b)=>b.uu-a.uu),r.C.hom)}`:''}${r.quyet.length?`<h4>Cần lãnh đạo quyết</h4><ol>${r.quyet.map(x=>`<li>${x.t}</li>`).join('')}</ol>`:''}<h4>Việc hỏa tốc, gấp (${r.L.gap.length})</h4>${tkyDsViec(r.L.gap,r.C.hom,20)}<div class="tky-nut"><button class="btn primary" data-tky="toi" data-tab="D">📄 Báo cáo lãnh đạo</button><button class="btn" data-tky="toi" data-tab="C">⚡ Yêu cầu đột xuất</button><button class="btn" data-tky="bang">🔀 Luồng việc</button></div>`; than.scrollTop=y; return; }
  const x=TKY_DS.find(z=>z.ma===mo); if(!x) return; const R=TKY.r.R[x.ma], hom=TKY.r.C.hom, m=(t,h)=>h?`<h4>${t}</h4>${h}`:'', ol=ds=>ds.length?`<ol>${ds.map(t=>`<li>${typeof t==='string'?t:(t.lv?tkyLv(t.lv)+' ':'')+t.t}</li>`).join('')}</ol>`:'';
  $('h2',el).textContent=`${x.icon} ${tkyTenTK(x.ma)}`; $('small',el).textContent=R.ngay?`SỐ LIỆU ĐẾN ${fmtDate(R.ngay)}`:'PHÒNG THƯ KÝ';
  than.innerHTML=R.trong?`<p class="muted">${R.trong}</p>`:`<div class="tky-so">${R.so.map(s=>`<div class="${s.m||''}"><b>${s.v}</b><span>${s.ten}</span>${s.phu?`<small>${s.phu}</small>`:''}</div>`).join('')}</div>${m('Báo cáo nhanh',R.cau.map(t=>`<p>${t}</p>`).join(''))}${m('Việc phải làm'+(R.viec.length?` (${R.viec.length})`:''),R.viec.length?tkyDsViec([...R.viec].sort((a,b)=>b.uu-a.uu),hom,60):'')}${m('Cần lãnh đạo quyết',ol(R.quyet))}${m('Đề xuất, tham mưu',ol(R.dx))}${m('Dự báo',ol(R.db))}${m('Phản biện, lưu ý',ol(R.pb))}
    <div class="tky-nut"><button class="btn primary" data-tky="chepban">📋 Sao chép</button>${x.go?`<button class="btn" data-tky="sophan">Mở số liệu gốc</button>`:x.hop?'<button class="btn" data-tky="lichhop">Mở lịch họp</button>':x.href?`<a class="btn" href="${x.href}">Mở Văn bản đến</a>`:''}</div>`; than.scrollTop=y;
}
function tkyMoBan(ma,lui){ if(!lui){ if(TKY.mo&&TKY.mo!==ma) TKY.lui.push(TKY.mo); else if(!TKY.mo) TKY.lui=[]; } TKY.mo=ma; let el=$('#tkyBan'); if(!el){ el=document.createElement('div'); el.id='tkyBan'; el.className='lh tky-lop'; el.innerHTML='<div class="lh-nen" data-tky="dong"></div><div class="lh-hop" role="dialog" aria-modal="true" aria-label="Bàn làm việc của thư ký"><div class="lh-dau"><button class="tkl-lui hidden" data-tky="luilai" aria-label="Quay lại" title="Quay lại">◀</button><div><small></small><h2></h2></div><button class="lh-x" data-tky="dong" title="Đóng (Esc)" aria-label="Đóng">✕</button></div><div class="tky-than"></div></div>'; document.body.appendChild(el); el.addEventListener('click',tkyBam); tkyGanLop(el); } document.body.classList.add('lh-mo'); tkyVeBan(); $('.tky-than',el).scrollTop=0; $('.lh-x',el).focus({preventScroll:true}); }
function tkyDongBan(){ const ma=(TKY.lui[0]||TKY.mo||'').replace(/^@.*/,''); TKY.mo=null; TKY.lui=[]; $('#tkyBan')?.remove(); if(!LH.mo&&!BSH.mo) document.body.classList.remove('lh-mo'); if(TKY.cho) tkyVe(); if(ma) $(`#p-tk [data-ma="${ma}"]`)?.focus({preventScroll:true}); }
/* Kéo thả thẻ việc, chọn thư ký trong cửa sổ */
function tkyGanLop(el){
  el.addEventListener('change',tkyDoiChon); el.addEventListener('focusout',()=>setTimeout(()=>{ if(TKY.cho&&!tkyDangGo()) tkyVe(); },250));
  el.addEventListener('dragstart',e=>{ const a=e.target.closest&&e.target.closest('article[data-id]'); if(!a) return; e.dataTransfer.setData('text/plain',a.dataset.id); e.dataTransfer.effectAllowed='move'; a.classList.add('keo'); });
  const cot=e=>e.target.closest&&e.target.closest('[data-cot]'), bo=()=>el.querySelectorAll('.den,.keo').forEach(x=>x.classList.remove('den','keo'));
  el.addEventListener('dragover',e=>{ const c=cot(e); if(!c) return; e.preventDefault(); el.querySelectorAll('.den').forEach(x=>x!==c&&x.classList.remove('den')); c.classList.add('den'); }); el.addEventListener('dragend',bo);
  el.addEventListener('drop',e=>{ const c=cot(e); if(!c) return; e.preventDefault(); const id=e.dataTransfer.getData('text/plain'); bo(); if(tkyTim(id)&&laThuKy()) tkyDoi(id,{b:c.dataset.cot}); });
}
function tkyDoiChon(e){ const k=e.target.dataset&&e.target.dataset.tkys; if(!k||!laThuKy()) return; if(k==='loctk'){ TKY.loctk=e.target.value; TKY.sel=(tkyLocViec(TKY.r,TKY.buoc)[0]||{}).id||null; tkyVeMan(); if(TKY.mo) tkyVeBan(); } else if(k==='bndv'&&TKY.bn){ TKY.bn.dv=e.target.value; tkyDungBN(TKY.bn); tkyVeBan(); } else if(k==='chuyen'){ const id=(TKY.mo||'').slice(3), tk=e.target.value; e.target.blur(); tkyDoi(id,{tk}); } }

/* =====================================================================
   THƯ KÝ RIÊNG: gom việc liên quan lãnh đạo mà các thư ký khác đã tìm thấy, xếp theo nhóm nhiệm vụ phục vụ lãnh đạo.
   Không tạo việc mới, nên tổng số việc của phòng không bị đếm hai lần.
   ===================================================================== */
const TKY_RG=[
  {ma:'hop', ten:'Cuộc họp, hội nghị: chương trình, tài liệu, bài phát biểu', icon:'🗓'},
  {ma:'giao',ten:'Việc lãnh đạo giao: chỉ đạo, kết luận, đề án, chuyên đề', icon:'✍'},
  {ma:'bc',  ten:'Báo cáo giao ban, sơ kết, tổng kết, chuyên đề', icon:'📝'},
  {ma:'cds', ten:'Chuyển đổi số, ứng dụng CNTT, trang thông tin điện tử', icon:'💻'},
  {ma:'tt',  ten:'Báo chí, truyền thông', icon:'📰'},
  {ma:'dx',  ten:'Việc đột xuất', icon:'⚡'},
];
const TKY_RG_LV={'hop-hoi-nghi':'hop','theo-doi':'giao','tong-hop':'bc','chuyen-doi-so':'cds','cntt':'cds','truyen-thong':'tt'};      // lĩnh vực văn bản (VBDC.LV_VP) → nhóm
/* Lĩnh vực phục vụ lãnh đạo của một văn bản do Văn phòng chủ trì hoặc phối hợp; không thuộc thì rỗng */
function tkyLvVP(v){ if(!VBDC.dvLienQuan([v.don_vi_chu_tri,...(Array.isArray(v.phoi_hop)?v.phoi_hop:[v.phoi_hop])].filter(Boolean).join('; ')).has('VP')) return ''; const m=VBDC.lvVanBan(v).ma; return TKY_RG_LV[m]?m:''; }
/* Nhóm của một việc trên bàn Thư ký riêng; rỗng: không thuộc bàn này */
function tkyRG(v){ const g=v.goc_tk||v.tk; return g==='hop'?'hop':g==='cdao'?'giao':g==='tt'?'tt':v.yc?'dx':g==='vb'&&v.lvr?TKY_RG_LV[v.lvr]:g==='vb'&&!v.k?'giao':v.tk==='rieng'?'dx':''; }
function tkyRiengNap(r){
  const {C,R}=r, x=R.rieng, hom=C.hom, G=x.gom=r.viec.filter(v=>tkyRG(v)), dem=g=>G.filter(v=>tkyRG(v)===g).length, co=new Set([...r.viec,...r.xong].map(v=>v.k).filter(Boolean));
  x.theo=C.vb?C.vb.DS.filter(v=>!v.mat&&v.so_den&&!co.has(v.so_den)&&v.trang_thai!=='Hoàn thành'&&(v._han?v._han>=hom:(v.ngay_nhan||'')>=addDays(hom,-15))).map(v=>({v,m:tkyLvVP(v)})).filter(o=>o.m)
    .map(({v,m})=>({k:v.so_den,rg:TKY_RG_LV[m],so:VBDC.soKH(v),ty:v.trich_yeu||'',han:v._han||null,den:v.ngay_nhan||null})).sort((a,b)=>(a.han||'9')<(b.han||'9')?-1:1).slice(0,60):[];
  const h=n=>C.hop.filter(z=>z.sap&&z.c===n).length, gap=G.filter(v=>v.gap).length, nay=G.filter(v=>v.khi==='hom').length; x.ngay=hom; x.tt=gap?'bad':nay?'warn':'good'; x.nhan=gap?`${gap} việc gấp`:nay?`${nay} việc hôm nay`:'Không có việc gấp';
  x.so=[{ten:'Việc gấp',v:gap,m:gap?'bad':''},{ten:'Phải làm hôm nay',v:nay,m:nay?'warn':''},{ten:'Họp hôm nay',v:h(0)},{ten:'Họp ngày mai',v:h(1)},{ten:'Việc lãnh đạo giao',v:dem('giao')},{ten:'Báo cáo, họp, hội nghị',v:dem('bc')+dem('hop')}];
  x.chot=`${h(0)} cuộc họp hôm nay, ${h(1)} ngày mai; ${dem('giao')} việc lãnh đạo giao; ${gap} việc gấp.`; x.cau=[`Phục vụ lãnh đạo: ${x.chot}`];
}
/* Lịch họp 7 ngày và việc của từng lãnh đạo */
function tkyLanhDao(r){
  const C=r.C, den=addDays(C.hom,7), hop=C.hop.filter(h=>h.sap&&h.ngay<=den&&!(h.c===0&&phutToi(h)!=null&&phutToi(h)<-180)).sort((a,b)=>(a.ngay+(a.gio||'99'))<(b.ngay+(b.gio||'99'))?-1:1), ds=dsLanhDao().map(o=>({ten:o.ten,cv:o.cv}));
  const co=t=>ds.some(o=>norm(o.ten)===norm(t)); hop.flatMap(h=>h.pc.ld||[]).forEach(t=>{ if(t&&!co(t)) ds.push({ten:t,cv:''}); });
  const cua=(v,t)=>tachLD(v.ld).some(x=>norm(x)===norm(t)); return {hop, chua:hop.filter(h=>!(h.pc.ld||[]).length), ds:ds.map(o=>({...o, hop:hop.filter(h=>(h.pc.ld||[]).some(t=>norm(t)===norm(o.ten))), cd:r.viec.filter(v=>v.goc_tk==='cdao'&&cua(v,o.ten)), yc:r.viec.filter(v=>v.yc&&cua(v,o.ten))}))};
}
const tkyLucHop=h=>`${h.c===0?'Hôm nay':h.c===1?'Ngày mai':VBDC.thu(h.ngay)+' '+VBDC.dm(h.ngay)}${h.gio?' '+h.gio:''}`;
function tkyBanRieng(r){
  const R=r.R.rieng, hom=r.C.hom, L=tkyLanhDao(r), co=L.ds.filter(o=>o.hop.length||o.cd.length||o.yc.length), khong=L.ds.filter(o=>!co.includes(o)), nut=h=>`<li><button data-tky="hopmo" data-id="${esc(h.id)}"><b>${tkyLucHop(h)}</b> ${esc(tkyNgan(h.noiDung||h.so,120))}${h.dd?`<small>${esc(tkyNgan(h.dd,70))}</small>`:''}</button></li>`;
  const gap=r.L.gap.slice(0,8), nhom=TKY_RG.map(g=>({g,v:R.gom.filter(v=>tkyRG(v)===g.ma),t:R.theo.filter(o=>o.rg===g.ma)}));
  return `<div class="tky-so">${R.so.map(s=>`<div class="${s.m||''}"><b>${s.v}</b><span>${s.ten}</span></div>`).join('')}</div>
    <h4>⚡ Báo cáo nhanh đi họp</h4>${tkyTheBN(r)}
    <h4>🔥 Thông tin gấp (${r.L.gap.length})</h4>${tkyDsViec(gap,hom)}${r.L.gap.length>gap.length?`<button class="btn sm" data-tky="toi" data-tab="B" data-loc="gap">Xem đủ ${r.L.gap.length} việc gấp</button>`:''}${r.nong.length?`<p class="tkr-nong"><b>Điểm nóng số liệu:</b></p><ul class="tkr-ul">${r.nong.slice(0,4).map(x=>`<li>${x.t}</li>`).join('')}</ul>`:''}
    <h4>👔 Lịch, việc của lãnh đạo (7 ngày tới)</h4>${co.length||L.chua.length?`<div class="tkr-lds">${L.chua.length?`<div class="tkr-ld chua"><h5>Chưa phân công lãnh đạo dự <span>${L.chua.length}</span></h5><ul>${L.chua.map(nut).join('')}</ul></div>`:''}${co.map(o=>{ const qua=o.cd.filter(v=>v.han&&v.han<hom).length; return `<div class="tkr-ld"><h5>${esc(o.ten)}${o.cv?`<small>${esc(o.cv)}</small>`:''}</h5>${o.hop.length?`<ul>${o.hop.map(nut).join('')}</ul>`:'<p class="muted">Không có lịch họp.</p>'}${o.cd.length?`<details><summary>✍ ${o.cd.length} chỉ đạo đang theo dõi${qua?`, <b class="qua">${qua} qua hạn</b>`:''}</summary>${tkyDsViec(o.cd,hom)}</details>`:''}${o.yc.length?`<details open><summary>⚡ ${o.yc.length} yêu cầu báo cáo</summary>${tkyDsViec(o.yc,hom)}</details>`:''}</div>`; }).join('')}</div>`:'<p class="muted">Không có lịch họp, chỉ đạo đang theo dõi.</p>'}${khong.length?`<p class="muted">Chưa có lịch: ${khong.map(o=>esc(o.ten)).join(', ')}.</p>`:''}
    <h4>📂 Việc theo nhiệm vụ được giao</h4>${nhom.map(({g,v,t})=>`<details class="tkr-nhom" data-rg="${g.ma}"${v.some(x=>x.gap||x.khi==='hom')?' open':''}><summary>${g.icon} ${g.ten} <span class="${v.some(x=>x.gap)?'gap':''}">${v.length}</span></summary>${v.length?tkyDsViec(v,hom,40):'<p class="muted">Không có việc đến hạn.</p>'}${t.length?`<p class="tkr-nong"><b>Văn bản cần theo dõi thêm (${t.length})</b></p><ul class="tkr-ul">${t.map(o=>`<li><a href="van-ban-den.html#vb=${encodeURIComponent(o.k)}">${esc(o.so)}</a> ${esc(tkyNgan(o.ty,150))}<small>${[o.den&&'đến '+fmtDate(o.den),o.han?'hạn '+fmtDate(o.han):'không nêu hạn'].filter(Boolean).join(' · ')}</small></li>`).join('')}</ul>`:''}</details>`).join('')}
    <div class="tky-nut"><button class="btn primary" data-tky="chepr">📋 Sao chép nắm nhanh trong ngày</button><button class="btn" data-tky="bn" data-ma="ld">🗓 Báo cáo lịch, việc lãnh đạo</button><button class="btn" data-tky="lichhop">Mở lịch họp</button><button class="btn" data-tky="toi" data-tab="C">📝 Yêu cầu đột xuất</button></div>`;
}
/* Tin nhắn nắm nhanh trong ngày */
function tkyNamNgay(r){
  const L=tkyLanhDao(r), hom=r.C.hom, tx=[`NẮM NHANH TRONG NGÀY – ${VBDC.thu(hom)}, ${fmtDate(hom)}`], th=(t,ds)=>{ if(ds.length) tx.push('',t,...ds); };
  th('LỊCH HỌP HÔM NAY, NGÀY MAI:',L.hop.filter(h=>h.c<=1).map(h=>`- ${tkyLucHop(h)}: ${tkyNgan(h.noiDung||h.so,150)}${h.dd?` (${h.dd})`:''}${(h.pc.ld||[]).length?`. Dự: ${h.pc.ld.join(', ')}`:'. CHƯA PHÂN CÔNG LÃNH ĐẠO DỰ'}`));
  const v1=(v,i)=>`${i+1}. ${v.khan?`[${v.khan}] `:''}${tkyChu(v.nd)}${v.goc?` – ${tkyChu(v.goc)}`:''}${v.dv?` – ${tkyChu(v.dv)}`:''}${v.han?` – hạn ${fmtDate(v.han)}`:''}`;
  th('VIỆC GẤP:',r.L.gap.slice(0,15).map(v1)); th('VIỆC PHỤC VỤ LÃNH ĐẠO PHẢI LÀM HÔM NAY:',r.R.rieng.gom.filter(v=>v.khi==='hom'&&!v.gap&&!v.hop).slice(0,15).map(v1)); th('ĐIỂM NÓNG SỐ LIỆU:',r.nong.slice(0,4).map(x=>'- '+tkyChu(x.t))); th('CẦN LÃNH ĐẠO QUYẾT:',r.quyet.slice(0,6).map((x,i)=>`${i+1}. ${tkyChu(x.t)}`));
  if(r.gia) tx.splice(1,0,'(DỮ LIỆU GIẢ LẬP)'); if(tx.length<3) tx.push('','Không có lịch họp, việc gấp.'); return tx.join('\n');
}

/* =====================================================================
   BÁO CÁO NHANH ĐI HỌP: chọn mảng → tải số mới nhất → lập bản báo cáo ngắn → Word, PDF, gửi
   Số liệu chỉ mới bằng lần xuất gần nhất lên Drive, nên báo cáo luôn ghi “số liệu đến ngày…” và cảnh báo khi đã cũ.
   Thêm mảng: thêm 1 dòng ở đây (tk: thư ký lấy số; ct: chỉ tiêu theo đơn vị; nguon: nguồn phải tải lại).
   ===================================================================== */
const TKY_BN=[
  {ma:'tong',ten:'Tổng hợp', icon:'📊', tk:['ns','xa','cd','hl','ktn','ktc','no','dv'], ct:[], nguon:['so','vb','lich','tin']},
  {ma:'ns', ten:'Thu NSNN', icon:'💰', tk:['ns'], ct:['ns.T','ns.P'], nguon:['so']},
  {ma:'xa', ten:'99 xã, phường', icon:'🗺', tk:['xa'], ct:['ns.X'], nguon:['so']},
  {ma:'cd', ten:'Chiến dịch 03, 06', icon:'🧹', tk:['cd'], ct:['cd.'], nguon:['so']},
  {ma:'no', ten:'Nợ thuế', icon:'📉', tk:['no'], ct:['no.'], nguon:['so']},
  {ma:'kt', ten:'Kiểm tra thuế', icon:'🔎', tk:['ktn','ktc'], ct:['ktn.','ktc.'], nguon:['so']},
  {ma:'hl', ten:'Hài lòng NNT', icon:'😊', tk:['hl'], ct:['hl.'], nguon:['so']},
  {ma:'dv', ten:'Xếp hạng đơn vị', icon:'🏛', tk:['dv'], ct:[], nguon:['so']},
  {ma:'ld', ten:'Lịch, việc lãnh đạo', icon:'🗓', tk:[], ct:[], nguon:['vb','lich','tin']},
];
const TKY_CTG={'ns.T':'Tổng thu','ns.P':'Thuế, phí','ns.X':'Thu địa bàn xã','hl.A':'Cỡ mẫu','hl.B':'Chỉ số hài lòng','hl.K':'Không hài lòng','cd.DS1':'DS 1','cd.DS2':'DS 2','cd.DS3':'DS 3','cd.KT':'Kiểm tra 03','ktn.P':'KT tại NNT','ktn.KH':'Kế hoạch duyệt','ktn.N':'Đã nộp NSNN','ktc.P':'KT tại CQT','ktc.T':'Thuế tăng thêm','no.TT':'Nợ/tổng thu','no.TH':'Thu hồi nợ','no.R':'Nợ/chỉ tiêu'}, tkyCTG=c=>TKY_CTG[c.ma]||esc(c.ten);
function tkyTheBN(r){
  return `<div class="tkr-the">${TKY_BN.map(b=>{ const o=b.tk.map(m=>r.R[m]), co=o.filter(x=>!x.trong), ngay=co.map(x=>x.ngay).filter(Boolean).sort().pop(), tt=b.ma==='ld'?r.R.rieng.tt:tkyTe(...co.map(x=>x.tt)), chu=b.ma==='tong'?`${b.tk.length-1-r.chua.length}/${b.tk.length-1} mảng có số liệu`:b.ma==='ld'?`${r.R.rieng.so[2].v+r.R.rieng.so[3].v} họp hôm nay, ngày mai`:co.length?[ngay&&'đến '+fmtDM(ngay),b.ma==='dv'?'':TKY_TT[tt]].filter(Boolean).join(' · '):'Chưa có số liệu';
    return `<div class="tkr-mang ${co.length||b.ma==='ld'?tt:'na'}"><button class="m" data-tky="bn" data-ma="${b.ma}" title="Lấy số mới nhất và lập báo cáo"><i>${b.icon}</i><span><b>${b.ten}</b><small>${chu}</small></span></button><div><button data-tky="bn" data-ma="${b.ma}" data-x="word" aria-label="Tải Word: ${b.ten}">⬇ Word</button><button data-tky="bn" data-ma="${b.ma}" data-x="pdf" aria-label="Tải PDF: ${b.ten}">⬇ PDF</button></div></div>`; }).join('')}</div>`;
}
/* Các nguồn số liệu, tải lại ngay khi bấm. Mỗi hàm trả về [ok|loi, chữ hiện cho người dùng] */
const tkyDoi1=async f=>{ for(let i=0;i<40&&f();i++) await sleep(250); }, tkyGio1=()=>new Date().toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'});
const TKY_NGUON={
  so:{ten:'Số liệu các mảng', async lay(){ if(CHIA_SE||!TT.cauHinh||TT.roi) return ['ok','lấy từ máy này'+(TT.roi?' (đang dùng số liệu nhập trên máy)':'')]; await tkyDoi1(()=>TT.dangTai); await taiTuDrive(false); return TT.loi||!TT.file?['loi',(TT.loi||'chưa đọc được Google Drive')+'; dùng số đã tải trước đó']:['ok','tệp trên Drive cập nhật '+gioDrive(TT.file.modifiedTime)]; }},
  vb:{ten:'Văn bản đến', bo:()=>!CO_VBD, async lay(){ await tkyDoi1(()=>VBD.dang); const cu=VBD.full; VBD.luc=0; await taiVBD(); return VBD.full&&VBD.full!==cu?['ok','cập nhật '+fmtLuc(VBD.full.cap_nhat_luc)]:['loi',(VBD.loi||'không tải được').replace(/\.$/,'')+(cu?'; dùng bản đã tải trước đó':'')]; }},
  lich:{ten:'Lịch họp, chỉ đạo', bo:()=>!cfgDB(), async lay(){ await tkyDoi1(()=>DB.dang); await docDB(true); return DB.loi?['loi',DB.loi.replace(/\.$/,'')]:['ok','đọc từ Google Sheet lúc '+tkyGio1()]; }},
  tin:{ten:'Bản tin', bo:()=>!CO_VBD, async lay(){ await tkyDoi1(()=>TIN.dang); await taiTin(true); return TIN.loi?['loi',TIN.loi.replace(/\.$/,'')]:['ok','tải lúc '+tkyGio1()]; }},
};
async function tkyMoNhanh(ma,xuat){
  const b=TKY_BN.find(x=>x.ma===ma); if(!b||!TKY.r) return; const cu=TKY.bn, n=TKY.bn={ma, dv:cu&&ma!=='ld'?cu.dv:'', day:!!(cu&&cu.day), dang:true, bc:null, xuat, lay:b.nguon.filter(k=>!(TKY_NGUON[k].bo&&TKY_NGUON[k].bo())).map(k=>({k,ten:TKY_NGUON[k].ten,tt:'cho',t:'đang lấy…'}))};
  ghiNK('Phòng Thư ký','Báo cáo nhanh: '+b.ten); tkyMoBan('@bn');
  await Promise.all(n.lay.map(async o=>{ const nho=TKY.layLuc[o.k]; let kq; if(nho&&Date.now()-nho.l<60000) kq=nho.kq;      // vừa lấy dưới 1 phút: dùng luôn
    else { try{ kq=await Promise.race([TKY_NGUON[o.k].lay(),sleep(20000).then(()=>['loi','mạng chậm; dùng số đã tải trước đó'])]); }catch(e){ console.warn(e); kq=['loi','không lấy được; dùng số đã tải trước đó']; } if(kq[0]==='ok') TKY.layLuc[o.k]={l:Date.now(),kq}; }
    [o.tt,o.t]=kq; if(TKY.bn===n&&TKY.mo==='@bn') tkyVeBan(); }));
  if(TKY.bn!==n||!laThuKy()) return; tkyCapNhat(); n.dang=false; tkyDungBN(n); if(D().ui.phan==='tk'&&!tkyDangGo()) tkyVe(); else if(TKY.mo) tkyVeBan();
  if(n.xuat&&n.bc&&TKY.mo==='@bn') await tkyXuat(n.xuat,'bn');
}
function tkyDungBN(n){ try{ n.bc=tkyBaoNhanh(n); }catch(e){ console.error('Báo cáo nhanh',e); n.bc=null; n.loi='Lỗi khi lập báo cáo. Hãy bấm “Cập nhật lại”.'; } n.pdf=null; }
function tkyVeBN(than,dau){
  const n=TKY.bn; if(!n){ than.innerHTML=''; return; } const b=TKY_BN.find(x=>x.ma===n.ma), gui=!!(navigator.canShare&&window.File), dvs=[...PHONG_TC,...TCS,...VBDC.DS_DON_VI.filter(x=>!PHONG_TC.includes(x)&&!TCS.includes(x))]; dau('BÁO CÁO NHANH ĐI HỌP',`${b.icon} ${b.ten}`);
  const thanh=`<div class="tkr-chon">${TKY_BN.map(x=>`<button class="${x.ma===n.ma?'on':''}" data-tky="bn" data-ma="${x.ma}"${n.dang?' disabled':''}>${x.icon} ${x.ten}</button>`).join('')}</div>`;
  than.innerHTML=`${thanh}<ul class="tkr-lay">${n.lay.map(o=>`<li class="${o.tt}"><i>${{cho:'⏳',ok:'✔',loi:'⚠'}[o.tt]}</i> <b>${o.ten}:</b> ${esc(o.t)}</li>`).join('')}</ul>${n.dang?'<p class="tkr-dang">Đang lấy số liệu mới nhất…</p>':!n.bc?`<p class="muted">${n.loi||''}</p><button class="btn" data-tky="bnlai">🔄 Cập nhật lại</button>`:
    `<div class="tky-loc">${n.ma==='ld'?'':`<select data-tkys="bndv" aria-label="Phạm vi"><option value="">Toàn thành phố</option>${dvs.map(id=>`<option value="${id}"${n.dv===id?' selected':''}>${tkyDV(id)}</option>`).join('')}</select>`}<button class="${n.day?'':'on'}" data-tky="bnday" data-v="0">Bản gọn</button><button class="${n.day?'on':''}" data-tky="bnday" data-v="1">Bản đầy đủ</button><span class="gian"></span><button class="btn sm" data-tky="bnlai">🔄 Cập nhật lại</button></div>
    <div class="tky-nut tkr-xuat"><button class="btn primary" data-tky="word" data-k="bn">⬇ Word</button><button class="btn primary" data-tky="pdf" data-k="bn">⬇ PDF</button>${gui?'<button class="btn" data-tky="gui" data-k="bn">📤 Gửi PDF</button>':''}<button class="btn" data-tky="chep" data-k="bn">📋 Sao chép</button><button class="btn" data-tky="in" data-k="bn">🖨 In</button></div>${tkyTo2(n.bc.html)}`}`;
}
/* Đánh giá từng đơn vị ở một mảng */
function tkyDGDV(C,ct){
  const ds=tkyCT(C,ct), ids=[...new Set(ds.flatMap(c=>c.thuTu))]; const dv=ids.map(id=>{ const co=ds.filter(c=>c.gt[id]), do1=co.filter(c=>c.gt[id].m!=='na'), loc=m=>co.filter(c=>c.gt[id].m===m), bad=loc('bad'), warn=loc('warn'); const hg=(do1.length?do1:co).map(c=>c.gt[id].hang/c.n);
    return {id, bad, warn, h:sum(hg)/hg.length, m:bad.length?'bad':warn.length?'warn':!do1.length?'na':do1.every(c=>c.gt[id].m==='done')?'done':'good'}; }).sort((a,b)=>a.h-b.h);
  const chuY=dv.filter(x=>x.m==='warn').sort((a,b)=>b.warn.length-a.warn.length||b.h-a.h), kem=dv.filter(x=>x.bad.length).sort((a,b)=>b.bad.length-a.bad.length||b.h-a.h), tot=dv.filter(x=>['good','done'].includes(x.m)), nhan=x=>x.m==='bad'?(x.bad.length===ds.length||ds.length===1?'Chưa đạt':'Chưa đạt: '+x.bad.map(tkyCTG).join(', ')):x.m==='warn'?'Cần chú ý'+(ds.length>1?': '+x.warn.map(tkyCTG).join(', '):''):x.m==='na'?'–':x.m==='done'?'Đạt':'Đúng tiến độ';
  const kemT=x=>`${tkyDV(x.id)} (${(x.bad.length?x.bad:x.warn).slice(0,2).map(c=>`${ds.length>1?tkyCTG(c)+' ':''}${fmtKQ(c.dd,c.gt[x.id].v)}`).join(', ')})`;
  return {ds, dv, tot, kem:kem.length?kem:chuY, cau:!dv.length?'':`<b>Làm tốt:</b> ${tot.length?tkyLiet(tot,x=>tkyDV(x.id),3):'chưa có đơn vị đạt đủ các chỉ tiêu'}. ${kem.length?`<b>Chưa đạt:</b> ${tkyLiet(kem,kemT,5)}`:chuY.length?`<b>Cần chú ý nhất:</b> ${tkyLiet(chuY,kemT,4)}`:'Không có đơn vị chậm'}.`,
    bang:day=>({cot:['STT','Đơn vị',...ds.map(tkyCTG),'Đánh giá'], giua:[0,...ds.map((_,i)=>i+2)], dong:[...dv.map((x,i)=>[i+1,`<b>${tkyDV(x.id)}</b>`,...ds.map(c=>{ const g=c.gt[x.id]; return g?tkyTo(g.m,fmtKQ(c.dd,g.v))+(day&&g.phu?`<br><small>${g.phu}</small>`:''):'–'; }),tkyTo(x.m,nhan(x))]),['','<b>Toàn thành phố</b>',...ds.map(c=>c.tp!=null?`<b>${fmtKQ(c.dd,c.tp)}</b>`:'–'),'']]})};
}
const tkyHa=t=>{ t=tkyChu(t).replace(/\.$/,''); return /^[A-ZĐÀ-Ỹ][a-zđà-ỹ]/.test(t)?t[0].toLowerCase()+t.slice(1):t; };
function tkyBaoNhanh(n){
  const r=TKY.r, {C,R,L}=r, dv=n.ma==='ld'?'':n.dv, b=TKY_BN.find(x=>x.ma===(dv&&n.ma==='dv'?'tong':n.ma)), day=n.day, K=[]; let i=0; const h=t=>K.push({h:`${TKY_LA[i++]}. ${t}`}), it=(ds,k)=>day?ds:ds.slice(0,k), ol=(t,ds,k)=>{ if(ds.length){ h(t); K.push({ol:it(ds,k)}); } }, tx=ds=>ds.map(x=>typeof x==='string'?x:x.t);
  const co=b.tk.map(m=>R[m]).filter(o=>!o.trong), thieu=b.tk.filter(m=>R[m].trong), cu=b.tk.filter(m=>TKY_CU[m]&&!R[m].trong&&R[m].ngay&&diffDays(R[m].ngay,C.hom)>TKY_CU[m]), ngay=[...new Set(co.map(o=>o.ngay).filter(Boolean))].sort();
  const nhac=[...(cu.length?[tkyTo('bad','Số liệu đã cũ:')+` ${cu.map(m=>`${tkyTen(m)} (đến ${fmtDate(R[m].ngay)}, ${diffDays(R[m].ngay,C.hom)} ngày trước)`).join('; ')}. Nên hỏi đơn vị số mới trước khi báo cáo.`]:[]),...(thieu.length&&b.ma!=='ld'?[`Chưa có số liệu: ${thieu.map(tkyTen).join('; ')}.`]:[]),...n.lay.filter(o=>o.k==='so'&&o.tt==='loi').map(()=>'Lúc lập báo cáo chưa đọc được bản mới nhất trên Google Drive, đang dùng số đã tải trước đó.')];
  const viecDV=ds=>{ if(ds.length){ h('Việc của đơn vị'); K.push(tkyBangViec(it(ds,6))); } };
  if(b.ma==='ld'){
    const D1=tkyLanhDao(r); h('Lịch họp 7 ngày tới'); K.push({cot:['STT','Thời gian','Nội dung, địa điểm','Lãnh đạo dự','Đơn vị chuẩn bị'], giua:[0], chu:d=>`- ${d.slice(1).map(tkyChu).filter(x=>x&&x!=='–').join(' – ')}`, dong:D1.hop.map((x,j)=>[j+1,`<b>${x.gio?esc(x.gio)+', ':''}${VBDC.thu(x.ngay)} ${fmtDM(x.ngay)}</b>`,esc(tkyNgan(x.noiDung||x.so,220))+(x.dd?`<br><i>${esc(x.dd)}</i>`:'')+(day&&x.so?`<br>${esc(x.so)}`:''),(x.pc.ld||[]).length?esc(x.pc.ld.join(', ')):tkyTo('bad','Chưa phân công'),x.pc.dv?esc(tenDVChon(maDVChung(x.pc.dv)||x.pc.dv)):x.dvDuKien?esc(x.dvDuKien)+' (dự kiến)':'–'])});
    const co1=D1.ds.filter(o=>o.hop.length||o.cd.length||o.yc.length); if(co1.length){ h('Theo từng lãnh đạo'); K.push({ul:co1.map(o=>`<b>${esc(o.ten)}</b>${o.cv?` (${esc(o.cv)})`:''}: ${[o.hop.length?`${o.hop.length} cuộc họp (${o.hop.map(x=>tkyLucHop(x).toLowerCase()).join('; ')})`:'không có lịch họp',o.cd.length&&`${o.cd.length} chỉ đạo đang theo dõi`,o.yc.length&&`${o.yc.length} yêu cầu báo cáo`].filter(Boolean).join('; ')}.`)}); }
    const cd=r.viec.filter(v=>v.goc_tk==='cdao'); h('Chỉ đạo đang theo dõi'); K.push(tkyBangViec(it(cd,8))); h('Việc hỏa tốc, gấp'); K.push(tkyBangViec(it(L.gap,8)));
    if(day&&R.rieng.theo.length){ h('Văn bản cần theo dõi thêm'); K.push({cot:['STT','Văn bản','Trích yếu','Ngày đến','Hạn'], giua:[0,3,4], dong:R.rieng.theo.map((o,j)=>[j+1,esc(o.so),esc(tkyNgan(o.ty,200)),o.den?fmtDate(o.den):'–',o.han?fmtDate(o.han):'–'])}); } ol('Nội dung cần lãnh đạo quyết',tx(r.quyet),5);
  } else if(dv){      // phạm vi một đơn vị
    const ct=tkyCT(C,b.ma==='tong'?['ns.','cd.','hl.','ktn.','ktc.','no.']:b.ct).filter(c=>c.gt[dv]);
    h('Kết luận nhanh'); if(!ct.length) K.push({p:'<i>Đơn vị không có chỉ tiêu này trong biểu.</i>'}); else { const loc=(...m)=>ct.filter(c=>m.includes(c.gt[dv].m)), ke=ds=>ds.map(c=>`${esc(c.ten).replace(/ \(thấp là tốt\)/,'')} ${fmtKQ(c.dd,c.gt[dv].v)} (thứ ${c.gt[dv].hang}/${c.n}${c.tp!=null&&c.dd!=='ty'?`, toàn thành phố ${fmtKQ(c.dd,c.tp)}`:''})`).join('; ');
      K.push({ul:[['bad','Chưa đạt',loc('bad')],['warn','Cần chú ý',loc('warn')],['good','Đạt, đúng tiến độ',loc('good','done')]].filter(x=>x[2].length).map(([m,t,ds])=>`${tkyTo(m,t+':')} ${ke(ds)}.`).concat(b.ma==='tong'&&C.T&&C.T.dv[dv]?it(nhanXetDV(C.T,dv).map(x=>x.t),3):[],nhac)}); }
    const rieng=b.ma==='ns'?tkyMucNS('tong')(r,dv):b.ma==='xa'?tkySachYC(()=>tkyMucXa(false)(r,dv)):ct.length?[tkyBangCT(ct,dv)]:[]; if(rieng.length){ h('Số liệu của đơn vị'); K.push(...rieng); }
    viecDV(r.viec.filter(v=>v.mas.includes(dv)&&(b.ma==='tong'||b.tk.includes(v.goc_tk))));
  } else if(b.ma==='tong'){
    h('Nắm nhanh'); K.push({ul:[...r.nam,...nhac]}); h('Kết quả các mảng'); K.push(tkyBangKQ(r,TKY_DS.filter(x=>x.khoi==='nv')));
    const dg=TKY_BN.filter(x=>x.ct.length).map(x=>({x,o:tkyDGDV(C,x.ct)})).filter(z=>z.o.dv.length); if(dg.length){ h('Đánh giá đơn vị theo từng mảng'); K.push({ul:[...R.dv.trong?[]:R.dv.cau,...dg.map(({x,o})=>`<b>${x.ten}.</b> ${o.cau}`)]}); }
    if(r.db.length){ h('Dự báo đến cuối năm'); K.push({ul:it(tx(r.db),5)}); } const g=[...new Set([...L.gap,...L.hom.filter(v=>v.hop)])]; if(g.length){ h('Việc gấp, cuộc họp hôm nay'); K.push(tkyBangViec(it(g,6))); }
    ol('Nội dung cần lãnh đạo quyết',tx(r.quyet),4); ol('Đề xuất',tx(r.dx),5); ol('Lưu ý khi báo cáo',tx(r.pb),4);
    if(day) dg.forEach(({x,o})=>{ h(x.ten); K.push(...x.tk.flatMap(m=>R[m].trong?[]:R[m].cau.map(p=>({p}))),o.bang(false)); });
  } else if(!co.length){ h('Kết quả'); K.push({p:`<i>${R[b.tk[0]].trong}</i>`}); }
  else {
    const dg=tkyDGDV(C,b.ct), lay=k=>tx(co.flatMap(o=>o[k])), nong=lay('nong'), db=lay('db'), dx=[...lay('quyet'),...lay('dx')], pb=lay('pb');
    h('Kết luận nhanh'); K.push({ul:[...co.map(o=>`<b>${tkyTen(o.ma)}: ${b.ma==='dv'?'':tkyTo(o.tt,TKY_TT[o.tt])+'. '}</b>${o.chot}`),...it(nong,2),...it(db,2),...nhac]});
    h('Số liệu chính'); if(day) K.push(...co.flatMap(o=>o.cau.map(p=>({p})))); K.push({cot:['STT','Chỉ tiêu','Kết quả','Chi tiết','Đánh giá'], giua:[0,2,4], dong:co.flatMap(o=>o.so.map(s=>[(co.length>1?tkyTen(o.ma)+' – ':'')+s.ten,`<b>${s.v}</b>`,s.phu||'–',s.m&&b.ma!=='dv'?tkyTo(s.m,TKY_TT[s.m]):'–'])).map((d,j)=>[j+1,...d])});
    if(b.ma==='ns'&&C.ns&&C.ns.st&&day){ h('Từng khoản thu'); K.push(...tkyMucNS('khoan')(r,'')); }
    if(dg.dv.length){ h('Đánh giá theo đơn vị'); K.push({p:dg.cau},dg.bang(day)); }
    if(b.ma==='xa'){ const x=C.xa.rows.filter(z=>z.mT==='bad').sort((p,q)=>(q.conT||0)-(p.conT||0)); if(x.length){ h('Xã, phường chậm, còn phải thu nhiều nhất'); K.push({cot:['STT','Xã, phường','Thuế cơ sở','Dự toán (tỷ)','Thực hiện (tỷ)','% dự toán','Còn phải thu (tỷ)'], giua:[0,2,3,4,5,6], dong:it(x,8).map((z,j)=>[j+1,esc(z.ten),z.tcs?tkyDV(z.tcs):'–',tyDong(z.dtT),tyDong(z.thT),tkyTo(z.mT,fmtPct(z.pT)),tyDong(z.conT)])}); } }
    if(b.ma==='dv'){ const T=C.T, ds=Object.values(T.dv).filter(o=>o.diem!=null).sort((p,q)=>p.hang-q.hang), ng=new Map(tkyNghen(C).map(o=>[o.id,o])); h('Xếp hạng'); K.push({cot:['Hạng','Đơn vị','Điểm',...(day?T.nguon.map(z=>esc(z.ten)):[]),'Mảng chậm nhiều'], giua:[0,2,...(day?T.nguon.map((_,j)=>j+3):[])], chu:d=>`${d[0]}. ${tkyChu(d[1])}: ${tkyChu(d[2])} điểm${tkyChu(d[d.length-1])!=='–'?` (chậm: ${tkyChu(d[d.length-1])})`:''}`, dong:ds.map(o=>[o.hang,`<b>${tkyDV(o.id)}</b>`,`<b>${fmtNum(o.diem,1)}</b>`,...(day?T.nguon.map(z=>o.mod[z.ma]?`${o.mod[z.ma].hang}/${o.mod[z.ma].n}`:'–'):[]),ng.has(o.id)?tkyTo('bad',esc(ng.get(o.id).mang.join('; '))):'–'])}); }
    ol('Đề xuất, việc cần làm',dx,4); ol('Lưu ý khi báo cáo',pb,3);
    if(day){ h('Câu hỏi có thể gặp'); const hoi=[['Kết quả đến nay thế nào?',co.map(o=>o.cau[0]).filter(Boolean).join(' ')],dg.dv.length&&['Đơn vị nào làm tốt, đơn vị nào chưa đạt?',dg.cau],b.ma!=='dv'&&['Có hoàn thành nhiệm vụ năm không?',db.join(' ')||'Chưa đủ số liệu hai kỳ để dự báo.'],['Nguyên nhân chưa đạt là gì?',`Số liệu trên app không có nguyên nhân. Cần hỏi nhanh ${dg.kem.length?tkyLiet(dg.kem,z=>tkyDV(z.id),3):'đơn vị đầu mối'} trước giờ họp.`],dx.length&&['Đề nghị giải pháp gì?',dx.slice(0,2).join(' ')]].filter(Boolean); hoi.forEach(([q,t])=>K.push({b:'Hỏi: '+q},{p:'Trả lời: '+t}));
      h('Gợi ý phát biểu khoảng 1 phút'); K.push({p:`Kính thưa đồng chí chủ trì, thưa các đồng chí! Về ${b.ten.toLowerCase().replace('nsnn','ngân sách nhà nước').replace('nnt','của người nộp thuế')}: ${co.map(o=>tkyChu(o.cau[0]||o.chot)).join(' ')} ${nong.length?`Vấn đề cần tập trung hiện nay: ${nong.slice(0,2).map(tkyHa).join('; ')}. `:''}${dx.length?`Thời gian tới, đề nghị ${dx.slice(0,2).map(tkyHa).join('; ')}. `:''}Xin trân trọng cảm ơn!`},{p:'<i>(Bản gợi ý lập theo số liệu, cần xem lại trước khi dùng.)</i>'}); }
  }
  const nd=ngay.length?ngay.length>1?`số liệu các mảng đến ${ngay.map(fmtDate).join(', ')}`:`số liệu đến ${fmtDate(ngay[0])}`:''; const ten=n.ma==='ld'?'Lịch họp và việc của lãnh đạo':'Báo cáo nhanh: '+TKY_BN.find(x=>x.ma===n.ma).ten;
  return tkyGiay(ten,[n.ma==='ld'?'':dv?tenDayDV(dv):'Toàn Thuế thành phố',nd,`cập nhật lúc ${tkyGio(r)} ngày ${fmtDate(C.hom)}`].filter(Boolean).join(' · ').replace(/^./,x=>x.toUpperCase()),K,r);
}
/* Lấy mục của phần Yêu cầu đột xuất mà không dính lựa chọn xã đang để ở đó */
function tkySachYC(f){ const x=TKY.f.xa; TKY.f.xa=[]; try{ return f(); } finally{ TKY.f.xa=x; } }
/* Tệp PDF khổ A4 dọc, lập ngay trên máy; ngắt trang ở cuối dòng, cuối hàng của bảng */
async function tkyTaoPDF(html){
  const W=688, w=document.createElement('div'); w.className='tky-pdf'; w.style.width=W+'px'; w.innerHTML=html; document.body.appendChild(w);
  try{
    await sleep(60); const g=w.getBoundingClientRect().top, cao=Math.ceil(w.scrollHeight), trang=Math.floor(W*265/182), moc=[...w.querySelectorAll('tr,p,li,h1')].filter(e=>(e.tagName!=='P'||!e.closest('td'))&&!e.querySelector('th')).map(e=>e.getBoundingClientRect().bottom-g).sort((a,b)=>a-b), cat=[0];
    while(cao-cat[cat.length-1]>trang){ const y=cat[cat.length-1], c=moc.filter(m=>m>y+trang*.35&&m<=y+trang).pop(); cat.push(Math.ceil(c||y+trang)); } cat.push(cao);
    const s=cao>6000?1.5:2, cv=await html2canvas(w,{scale:s,backgroundColor:'#ffffff',logging:false,windowWidth:1280}), pdf=new window.jspdf.jsPDF({orientation:'portrait',unit:'mm',format:'a4',compress:true}), n=cat.length-1;
    for(let i=0;i<n;i++){ const y=Math.round(cat[i]*s), hh=Math.min(cv.height-y,Math.round((cat[i+1]-cat[i])*s)); if(hh<4) continue; const p=document.createElement('canvas'); p.width=cv.width; p.height=hh; p.getContext('2d').drawImage(cv,0,y,cv.width,hh,0,0,cv.width,hh); if(i) pdf.addPage(); pdf.addImage(p.toDataURL('image/jpeg',.92),'JPEG',14,14,182,hh*182/cv.width); if(n>1){ pdf.setFontSize(9); pdf.setTextColor(110); pdf.text(`${i+1}/${n}`,196,290,{align:'right'}); } }
    return pdf.output('blob');
  } finally { w.remove(); }
}
async function tkyRaPDF(b,ten,gui){
  if(!b.pdf){ loading(true,'Đang tạo PDF…'); try{ b.pdf=await tkyTaoPDF(b.html); }catch(e){ console.error(e); toast('Không tạo được PDF: '+esc(e.message||e),'err'); return; } finally{ loading(false); } }
  const tep=tenTep(ten)+'.pdf'; if(gui){ const f=new File([b.pdf],tep,{type:'application/pdf'}); if(navigator.canShare&&navigator.canShare({files:[f]})){ try{ await navigator.share({files:[f],title:b.tieu}); return; }catch(e){ if(e&&e.name==='AbortError') return; if(e&&e.name==='NotAllowedError'){ toast('PDF đã sẵn sàng – bấm <b>📤 Gửi PDF</b> thêm một lần nữa.','info',6000); return; } } } toast('Máy này không có bảng chia sẻ. Đã tải PDF về để gửi qua Zalo, email.','info',7000); }
  taiXuong(b.pdf,tep); if(!gui) toast('✔ Đã tải PDF.','ok');
}

/* ---------- Thao tác ---------- */
async function tkyXuat(kieu,k){ const b=k==='bn'?TKY.bn&&TKY.bn.bc:k==='ld'?(TKY.bcLD||tkyBaoCao(TKY.gon)):TKY.bc; if(!b) return; const ten=`${b.tieu} ${fmtDate(homNayVN()).replace(/\//g,'-')}`; ghiNK('Phòng Thư ký',({chep:'Sao chép',word:'Xuất Word',in:'In',pdf:'Xuất PDF',gui:'Gửi PDF'})[kieu]+' báo cáo');
  if(kieu==='pdf'||kieu==='gui'){ await tkyRaPDF(b,ten,kieu==='gui'); return; }
  if(kieu==='word') VBDC.taiWord(ten,b.html); else if(kieu==='in') VBDC.inTrang(ten,b.html); else toast(await VBDC.saoChep(b.text)?'✔ Đã sao chép – dán vào Zalo, email.':'Không sao chép được – dùng nút Word.','ok'); }
function tkyBam(e){
  const b=e.target.closest('[data-tky]'); if(!b||!laThuKy()) return; const f=TKY.f, d=b.dataset, so=()=>docJSON(TKY_KEY,[]), sua=(id,g)=>{ const ds=so(), y=ds.find(z=>z.id===id); if(y) g(y,ds); tkyLuuSo(ds); tkyCapNhat(); tkyVe(); };
  switch(d.tky){
    case 'kieu': TKY.kieu=d.v; tkyVe(); break;
    case 'locb': TKY.buoc=d.b; if(!tkyLocViec(TKY.r,d.b).some(v=>v.id===TKY.sel)) TKY.sel=(tkyLocViec(TKY.r,d.b)[0]||{}).id||null; tkyVeMan(); $('#tkpM1 .ds').scrollTop=0; break;
    case 'chon': TKY.sel=d.id; tkyVeMan(); $(`#tkpM1 [data-id="${d.id}"]`)?.focus({preventScroll:true}); break;
    case 'lk': { const ds=tkyLocViec(TKY.r,TKY.buoc), v=ds[ds.findIndex(x=>x.id===TKY.sel)+ +d.d]; if(v){ TKY.sel=v.id; tkyVeMan(); $('#tkpM1 .ds .on')?.scrollIntoView?.({block:'nearest'}); } break; }
    case 'viec': tkyMoBan('@v:'+d.id); break;
    case 'bang': tkyMoBan('@bang'); break;
    case 'luilai': { const m=TKY.lui.pop(); if(m) tkyMoBan(m,true); break; }
    case 'buoc': tkyDoi(d.id,{b:d.b}); break;
    case 'gc': { const t=$('#tkyGC').value.trim(); if(!t){ toast('Hãy nhập ghi chú.','warn'); break; } $('#tkyGC').value=''; if(tkyDoi(d.id,{gc:t})) tkyBao('✔ Đã ghi.'); break; }
    case 'pchop': { const v=tkyTim(d.id); if(TKY.mo) tkyDongBan(); if(v) moLH(v.hop); break; }
    case 'chepv': { const v=tkyTim(d.id); if(v) saoChep([`${v.khan?`[${v.khan}] `:''}${tkyChu(v.nd)}`,v.lam&&'Yêu cầu: '+tkyChu(v.lam),v.dv&&'Đơn vị: '+tkyChu(v.dv),v.goc&&'Nguồn: '+tkyChu(v.goc),v.han&&'Hạn: '+(v.gio?v.gio+' ngày ':'')+fmtDate(v.han),'Bước: '+TKY_BUOC[tkyThu(v.b)].ten].filter(Boolean).join('\n')); break; }
    case 'toi': if(TKY.mo) tkyDongBan(); TKY.tab=d.tab; if(d.loc) TKY.loc=d.loc; TKY.het=false; tkyVe(); window.scrollTo({top:0}); break;
    case 'loc': TKY.loc=d.loc; TKY.het=false; tkyVe(); break;
    case 'het': TKY.het=true; tkyVe(); break;
    case 'gon': TKY.gon=d.v==='1'; tkyVe(); break;
    case 'mo': tkyMoBan(d.ma); break;
    case 'dong': tkyDongBan(); break;
    case 'sophan': { const x=TKY_DS.find(y=>y.ma===TKY.mo); tkyDongBan(); if(x.go==='ns') D().ui.tabNS=x.tabns||'A'; diToiPhan(x.go); break; }
    case 'lichhop': tkyDongBan(); moLH(); break;
    case 'chepban': { const x=TKY_DS.find(y=>y.ma===TKY.mo), R=TKY.r.R[x.ma], tx=[`${x.ten.toUpperCase()}${R.ngay?` (số liệu đến ${fmtDate(R.ngay)})`:''}`,...R.cau.map(tkyChu)], th=(t,ds)=>{ if(ds.length) tx.push('',t,...ds.map((s,i)=>`${i+1}. ${tkyChu(typeof s==='string'?s:s.t||s.nd+(s.han?` – hạn ${fmtDate(s.han)}`:''))}`)); }; th('Việc phải làm:',R.viec.slice(0,40)); th('Đề xuất:',[...R.quyet,...R.dx]); th('Dự báo:',R.db); th('Phản biện, lưu ý:',R.pb); saoChep(tx.join('\n')); break; }
    case 'chepviec': { const ds=TKY.r.L[TKY.loc]; saoChep(ds.map((v,i)=>`${i+1}. ${v.khan?`[${v.khan}] `:''}${tkyChu(v.nd)}${v.goc?` – ${tkyChu(v.goc)}`:''}${v.dv?` – ${tkyChu(v.dv)}`:''}${v.han?` – hạn ${fmtDate(v.han)}`:''}`).join('\n')||'Không có việc.'); break; }
    case 'bn': tkyMoNhanh(d.ma,d.x||''); break;
    case 'bnday': if(TKY.bn){ TKY.bn.day=d.v==='1'; tkyDungBN(TKY.bn); tkyVeBan(); } break;
    case 'bnlai': if(TKY.bn){ TKY.layLuc={}; tkyMoNhanh(TKY.bn.ma,''); } break;
    case 'hopmo': { const v=TKY.r.viec.find(x=>x.hop===d.id); if(v) tkyMoBan('@v:'+v.id); else { tkyDongBan(); moLH(d.id); } break; }
    case 'chepr': saoChep(tkyNamNgay(TKY.r)); break;
    case 'chep': case 'word': case 'in': case 'pdf': case 'gui': tkyXuat(d.tky,d.k); break;
    case 'muc': { const on=!f.muc.has(d.id); on?f.muc.add(d.id):f.muc.delete(d.id); f.tay.set(d.id,on); b.classList.toggle('on',on); b.setAttribute('aria-pressed',on); $('#tkySL').textContent=f.muc.size; break; }
    case 'mau': f.muc=new Set(TKY_MAU_YC[+d.i][1]); f.tay=new Map([...f.muc].map(x=>[x,true])); tkyVe(); break;
    case 'bo': Object.assign(f,{yc:'',ld:'',han:'',gap:false,dv:'',xa:[],muc:new Set(),tay:new Map(),tayDV:false,tayHan:false,tayGap:false}); TKY.bc=null; tkyVe(); break;
    case 'lap': tkyLapNhanh(); break;
    case 'ghi': tkyGhiSo(); break;
    case 'ycmo': { const y=so().find(z=>z.id===d.id); if(!y) break; Object.assign(f,{yc:y.nd,ld:y.ld||'',han:y.han||'',gap:!!y.gap,dv:y.dv||'',xa:tkyHieu(y.nd).xa,muc:new Set(y.muc||[]),tay:new Map((y.muc||[]).map(x=>[x,true])),tayDV:true,tayHan:true,tayGap:true}); TKY.tab='C'; if(TKY.mo) tkyDongBan(); if(f.muc.size) tkyLapNhanh(); else { tkyVe(); toast('Hãy chọn mục cần tổng hợp rồi bấm “Lập báo cáo nhanh”.','warn'); } break; }
    case 'ycxong': tkyQuenLuong('yc-'+d.id); sua(d.id,y=>{ y.xong=true; y.xongLuc=homNayVN(); }); break;
    case 'yclai': tkyQuenLuong('yc-'+d.id); sua(d.id,y=>{ y.xong=false; }); break;
    case 'ycxoa': if(confirm('Xóa yêu cầu này khỏi sổ?')) tkyQuenLuong('yc-'+d.id), sua(d.id,(y,ds)=>ds.splice(ds.indexOf(y),1)); break;
  }
}
function ganSuKienTK(){
  const p=$('#p-tk'); if(!p) return; let hen=null; p.addEventListener('click',tkyBam); p.addEventListener('change',tkyDoiChon); setInterval(tkyNhip,5200);
  const veChip=()=>{ $$('#p-tk .tky-chip').forEach(c=>{ const on=TKY.f.muc.has(c.dataset.id); c.classList.toggle('on',on); c.setAttribute('aria-pressed',on); }); const f=TKY.f, g=(id,k,v)=>{ const i=$(id); if(i&&i!==document.activeElement) i[k]=v; }; g('#tkyDVi','value',f.dv); g('#tkyHanB','value',f.han); g('#tkyGap','checked',f.gap); const s=$('#tkySL'); if(s) s.textContent=f.muc.size; };
  p.addEventListener('input',e=>{ const f=TKY.f, t=e.target; if(t.id==='tkyYC'){ f.yc=t.value; clearTimeout(hen); hen=setTimeout(()=>{ tkyDocYC(); veChip(); },350); } else if(t.id==='tkyLD') f.ld=t.value; });
  p.addEventListener('change',e=>{ const f=TKY.f, t=e.target; if(t.id==='tkyDVi'){ f.dv=t.value; f.tayDV=true; } else if(t.id==='tkyHanB'){ f.han=t.value; f.tayHan=true; } else if(t.id==='tkyGap'){ f.gap=t.checked; f.tayGap=true; } else if(t.dataset.tkyk) f[t.dataset.tkyk]=t.checked; });
  p.addEventListener('focusout',()=>setTimeout(()=>{ if(TKY.cho&&!tkyDangGo()&&D().ui.phan==='tk') tkyVe(); },250));
  document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&TKY.mo){ e.stopPropagation(); tkyDongBan(); } },true);
  setInterval(()=>{ if(document.visibilityState!=='visible'||!laThuKy()||(typeof CONG!=='undefined'&&CONG.khoa)) return; if(D().ui.phan==='tk') renderTK(); else { if(CO_VBD){ taiVBD(); taiTin(); } try{ tkyCapNhat(); }catch(e){ console.warn(e); } } },60000);     // tự làm mới mỗi phút
}
