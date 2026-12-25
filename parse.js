// Tách một câu tiếng Việt thành ngày, giao dịch, số tiền.
const VN = (() => {
  const DIG = {'không':0,'một':1,'mốt':1,'hai':2,'ba':3,'bốn':4,'tư':4,'năm':5,'lăm':5,'nhăm':5,'sáu':6,'bảy':7,'bẩy':7,'tám':8,'chín':9};
  const UNIT = {'tỷ':1e9,'tỉ':1e9,'triệu':1e6,'tr':1e6,'củ':1e6,'nghìn':1e3,'ngàn':1e3,'k':1e3};
  const VND = new Set(['đồng','đ','₫','vnđ','vnd']);
  const NOSTART = new Set(['không','mốt','tư','lăm','nhăm']);
  const has = (o,k) => Object.prototype.hasOwnProperty.call(o,k);
  const num = t => /^\d{1,3}([.,]\d{3})+$/.test(t) ? +t.replace(/[.,]/g,'') : /^\d+([.,]\d+)?$/.test(t) ? +t.replace(',','.') : null;
  const split = s => s.normalize('NFC').replace(/(\d)(?=(tr|triệu|k|nghìn|ngàn|tỷ|tỉ|củ|đ|₫|vnđ|vnd)(?![a-zà-ỹ]))/gi,'$1 ')
    .replace(/(^|\s)(tr|k)(?=\d)/gi,'$1$2 ').replace(/(^|\s)(\d{1,3}(?: \d{3})* 000)(?=\s|$)/g,(m,p,n)=>p+n.replace(/ /g,'')).replace(/[,;.!?]+(?=\s|$)/g,' ').trim().split(/\s+/).filter(Boolean);

  // Đọc một cụm số bắt đầu ở i. Trả {end, value, money}
  function run(w, i) {
    let total=0, sec=0, d=null, unit=0, money=false, seen=false, lone=false, zero=false, hund=false, j=i;
    const flush = () => { if (d!==null) { sec += (hund && !zero && lone) ? d*10 : d; d=null; } };
    for (; j<w.length; j++) {
      const t=w[j], n=num(t);
      if (n!==null) { if (d!==null || sec) break; d=n; lone=n<10 && Number.isInteger(n); seen=true; }
      else if (has(DIG,t)) {
        if (!seen && NOSTART.has(t)) break;
        const v=DIG[t];
        if (d!==null) { if (d>9) break; sec+=d*10; d=v; lone=false; }
        else { d=v; lone=!(sec%100); }
        seen=true;
      }
      else if (t==='mười') { if (d!==null) break; sec+=10; lone=false; hund=false; seen=true; }
      else if (t==='mươi') { if (d===null) break; sec+=d*10; d=null; hund=false; }
      else if (t==='chục' && d!==null) { sec+=d*10; d=null; hund=false; }
      else if (t==='trăm') { if (d===null && seen && sec) break; sec+=(d??1)*100; d=null; hund=true; zero=false; seen=true; }
      else if ((t==='lẻ'||t==='linh') && seen) zero=true;
      else if (t==='rưỡi' && seen) { flush(); if (sec && hund) sec+=50; else total+=unit/2; }
      else if (has(UNIT,t)) {
        if (!seen && t!=='triệu') break;
        if (unit && UNIT[t]>=unit) break;
        flush(); total+=(sec||(seen&&unit?0:1))*UNIT[t]; sec=0; unit=UNIT[t]; money=seen=true; hund=zero=lone=false;
      }
      else if (VND.has(t) && seen) { money=true; j++; break; }
      else break;
    }
    const single = d!==null && lone && !hund && !sec;
    flush();
    if (sec) total += unit>1 && single && !zero ? sec*unit/10 : unit===1e9 ? sec*1e6 : unit===1e6 ? sec*1e3 : sec;
    return {end:j, value:Math.round(total), money: money || total>=1000, seen};
  }
  const small = '(\\d{1,2}|(?:hai mươi|ba mươi|mười)(?: (?:mốt|một|hai|ba|bốn|tư|lăm|năm|sáu|bảy|tám|chín))?|một|hai|ba|bốn|tư|năm|sáu|bảy|tám|chín)';
  const sv = t => { if (/^\d+$/.test(t)) return +t; let r=0; for (const x of t.split(' ')) { if (x==='mười') r+=10; else if (x==='mươi') r*=10; else r+=DIG[x]; } return r; };
  const iso = d => d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  function make(d,m,y,now) {
    const guess = y==null; y = guess ? now.getFullYear() : y<100 ? 2000+y : y;
    let r=new Date(y,m-1,d); if (r.getMonth()!==m-1||r.getDate()!==d) return null;
    if (guess && r-now>31*864e5) r=new Date(y-1,m-1,d);
    return iso(r);
  }
  const E='(?=\\s|$|[,.])', S='(^|\\s)';
  function date(s, now) {
    let out=null; const cut=(re,f)=>{ if(out) return; const m=re.exec(s); if(!m) return; const v=f(m); if(v){ out=v; s=(s.slice(0,m.index)+' '+s.slice(m.index+m[0].length)); } };
    const rel=n=>{const d=new Date(now.getFullYear(),now.getMonth(),now.getDate()-n);return iso(d)};
    cut(new RegExp(S+'(sáng |chiều |tối )?hôm kia'+E,'i'),()=>rel(2));
    cut(new RegExp(S+'(sáng |chiều |tối )?hôm qua'+E,'i'),()=>rel(1));
    cut(new RegExp(S+'(sáng |chiều |tối )?hôm nay'+E,'i'),()=>rel(0));
    cut(new RegExp(S+'(?:ngày )?(\\d{1,2})[/-](\\d{1,2})(?:[/-](\\d{4}|\\d{2}))?'+E,'i'),m=>make(+m[2],+m[3],m[4]?+m[4]:null,now));
    cut(new RegExp(S+'(?:ngày )?(?:mùng |mồng )?'+small+' tháng '+small.replace('hai mươi|ba mươi|','')+'(?: năm (\\d{4}))?'+E,'i'),m=>make(sv(m[2].toLowerCase()),sv(m[3].toLowerCase()),m[4]?+m[4]:null,now));
    cut(new RegExp(S+'(?:ngày (?:mùng |mồng )?|mùng |mồng )'+small+E,'i'),m=>make(sv(m[2].toLowerCase()),now.getMonth()+1,null,now));
    return {date:out, rest:s};
  }
  function money(s) { const w=split(s).map(x=>x.toLowerCase()); const r=run(w,0); return r.seen && r.end===w.length ? r.value : null; }
  // Đoán doanh thu hay chi tiêu theo những chữ đầu câu; không chắc thì trả null để giữ mục đang chọn.
  function guess(s) {
    if (/^(thu|bán|khách)(\s|$)/.test(s)) return 'thu';
    if (/^(chi|mua|nhập|trả|nộp|đóng|đổ xăng|thuê)(\s|$)/.test(s)) return 'chi';
    if (/^((tiền|phí|cước|chi phí) )*(vận chuyển|chuyển hàng|gửi hàng|ship|xăng|dầu|điện|nước|mạng|internet|thuê|mặt bằng|lương|vật tư|nguyên liệu|ăn|cơm|quảng cáo)(\s|$)/.test(s)) return 'chi';
    return null;
  }
  function sentence(text, now=new Date()) {
    const {date:dt, rest}=date(text.normalize('NFC'), now), raw=split(rest), w=raw.map(x=>x.toLowerCase());
    let best=null;
    for (let i=0;i<w.length;) {
      if (w[i]==='tháng') { // "tháng mười hai" không phải số tiền
        i++; if (w[i]==='mười') { i++; if (w[i]==='một'||w[i]==='hai') i++; } else if (num(w[i]||'')!==null||has(DIG,w[i]||'')) i++; continue; }
      const r=run(w,i);
      if (r.seen && r.end>i) { if (r.money && r.value>0) best={a:i,b:r.end,v:r.value}; i=r.end; } else i++;
    }
    let desc=raw;
    if (best) {
      let a=best.a; const at=(...x)=>x.every((t,k)=>w[a-x.length+k]===t);
      for (let go=true; go&&a>0;) { go=false;
        for (const p of [['số','tiền'],['thành','tiền'],['tổng','tiền'],['tổng','cộng'],['tổng'],['hết'],['là'],['giá'],['được']]) if (a>=p.length&&at(...p)) { a-=p.length; go=true; break; } }
      desc=[...raw.slice(0,a),...raw.slice(best.b)];
    }
    let d=desc.join(' ').trim(); if (d) d=d[0].toUpperCase()+d.slice(1);
    return {date:dt, desc:d, amount:best?best.v:null, kind:guess(w.join(' '))};
  }
  function short(n) { // 2850000 -> "2 triệu 850 nghìn"
    const o=[]; for (const [u,t] of [[1e9,'tỷ'],[1e6,'triệu'],[1e3,'nghìn'],[1,'đồng']]) { const q=Math.floor(n/u); if(q){o.push(q+' '+t); n-=q*u;} } return o.join(' ');
  }
  return {sentence, money, short, iso};
})();
if (typeof module!=='undefined') module.exports=VN;
