{
const $=i=>document.getElementById(i), money=n=>Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g,',');
const vnd=n=>money(n)+' ₫', parseD=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)}, dm=s=>s.split('-').reverse().join('/');
const today=()=>VN.iso(new Date()), shift=(s,n)=>{const d=parseD(s);d.setDate(d.getDate()+n);return VN.iso(d)};
const DEF={thu:['Bán máy tạo khói','Bán dung dịch tạo khói','Bán linh kiện thay thế','Phí sửa chữa'],chi:['Mua linh kiện','Cước vận chuyển','Lương nhân công','Thuê xưởng','Tiền điện','Bao bì đóng gói']};
const TITLE={thu:'Sổ chi tiết doanh thu bán hàng hóa, dịch vụ',chi:'Sổ chi tiết các khoản chi tiêu'};
let kind='thu',view='week',at=today(),edit=null,touched=false,byVoice=false,db=null,dl=null,rows=[],info={},ready=false,unsub=null,timer=0,undo=null,toastT=0,busy=false;

const span=()=>{const d=parseD(at);if(view==='week'){const a=shift(at,-((d.getDay()+6)%7));return [a,shift(a,6)]}return [VN.iso(new Date(d.getFullYear(),d.getMonth(),1)),VN.iso(new Date(d.getFullYear(),d.getMonth()+1,0))]};
const status=t=>{$('status').textContent=t||'';$('status').hidden=!t};
const cats=k=>Array.isArray(info[k])?info[k]:DEF[k];
const mine=()=>rows.filter(r=>r.kind===kind);

function drawForm(){
  for(const k of ['thu','chi'])$('k-'+k).setAttribute('aria-pressed',k===kind);
  $('chips').replaceChildren(...cats(kind).map(c=>{const b=document.createElement('button');b.type='button';b.textContent=c;b.onclick=()=>{$('desc').value=c;$('amount').focus();keep()};return b}));
  $('save').textContent=edit?'Lưu thay đổi':'Ghi vào sổ';$('cancel').hidden=!edit;drawDate();drawRead();
}
const drawDate=()=>{const v=$('date').value;$('wd').textContent=v?'· '+['Chủ nhật','Thứ hai','Thứ ba','Thứ tư','Thứ năm','Thứ sáu','Thứ bảy'][parseD(v).getDay()]:''};
const amt=()=>VN.money($('amount').value.trim())||0;
const drawRead=()=>{const n=amt();$('read').textContent=n?VN.short(n):''};
function drawBook(){
  const [a,b]=span(), list=mine(), t=k=>rows.filter(r=>r.kind===k).reduce((s,r)=>s+r.amount,0), T=t('thu'),X=t('chi');
  $('range').textContent=view==='week'?`${dm(a).slice(0,5)} – ${dm(b)}`:`Tháng ${+a.slice(5,7)}/${a.slice(0,4)}`;
  for(const v of ['week','month'])$('v-'+v).setAttribute('aria-pressed',v===view);
  $('title').textContent=TITLE[kind];$('sub').textContent=kind==='thu'?'Mẫu số S1a-HKD, Thông tư 152/2025/TT-BTC':'Sổ theo dõi nội bộ';
  $('s-thu').textContent=ready?vnd(T):'–';$('s-chi').textContent=ready?vnd(X):'–';$('s-net').textContent=ready?(T<X?'−':'')+vnd(Math.abs(T-X)):'–';
  $('tot').textContent=ready?vnd(t(kind)):'';
  const tr=list.map(r=>{const e=document.createElement('tr');if(r.id===edit)e.className='ed';
    const c=(t,k)=>{const d=document.createElement('td');if(k)d.className=k;d.textContent=t;e.append(d);return d};
    const d=c(dm(r.date).slice(0,5)),y=document.createElement('span');y.className='yr';y.textContent='/'+r.date.slice(0,4);d.append(y);
    c(r.desc);c(vnd(r.amount),'n');const x=c('','act');
    for(const [t,f] of [['Sửa',()=>startEdit(r)],['Xóa',()=>del(r)]]){const b=document.createElement('button');b.type='button';b.textContent=t;b.setAttribute('aria-label',t+' '+r.desc);b.onclick=f;x.append(b)}return e});
  for(let i=tr.length;i<8;i++){const e=document.createElement('tr');e.className='e';for(let j=0;j<4;j++){const d=document.createElement('td');if(!i&&j===1&&ready){d.textContent='Chưa có giao dịch nào trong kỳ này';d.style.color='var(--soft)'}e.append(d)}tr.push(e)}
  $('rows').replaceChildren(...tr);
  $('export').textContent=ready&&!list.length?'Tải mẫu trống để viết tay':view==='week'?'Xuất Excel tuần này':'Xuất Excel tháng này';
  $('export').disabled=!ready||!dl||busy;
}
function subscribe(){
  unsub&&unsub();clearTimeout(timer);rows=[];ready=false;drawBook();if(!db)return;
  const [a,b]=span();status('Đang mở sổ…');timer=setTimeout(()=>status('Chưa tải được dữ liệu. Kiểm tra mạng, trang sẽ tự thử lại.'),10000);
  unsub=db.collection('entries').where('date','>=',a).where('date','<=',b).orderBy('date').limit(1000).onSnapshot(s=>{
    rows=s.docs.map(d=>({id:d.id,...d.data()})).filter(r=>typeof r.amount==='number'&&typeof r.desc==='string'&&/^\d{4}-\d\d-\d\d$/.test(r.date)).sort((x,y)=>x.date<y.date?-1:x.date>y.date?1:(x.at||0)-(y.at||0));
    if(!s.metadata.fromCache){ready=true;clearTimeout(timer);status(s.size>=1000?'Kỳ này có hơn 1,000 giao dịch nên chưa hiện hết. Hãy xem theo tuần.':'')}
    drawBook();
  },()=>{clearTimeout(timer);status('Mất kết nối với sổ. Tải lại trang để tiếp tục.')});
}
function toast(t,f){$('tmsg').textContent=t;undo=f||null;$('undo').hidden=!f;$('toast').hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>$('toast').hidden=true,8000)}
const body=r=>({date:r.date,kind:r.kind,desc:r.desc,amount:r.amount,at:r.at||Date.now()});
async function del(r){try{await db.doc('entries/'+r.id).delete();if(edit===r.id)clear();toast('Đã xóa: '+r.desc,()=>db.doc('entries/'+r.id).set(body(r)))}catch{toast('Chưa xóa được, thử lại nhé.')}}
function startEdit(r){edit=r.id;touched=true;$('say').value='';$('date').value=r.date;$('desc').value=r.desc;$('amount').value=money(r.amount);kind=r.kind;$('err').textContent='';drawForm();drawBook();keep();$('desc').focus()}
function clear(){edit=null;touched=byVoice=false;for(const i of ['say','desc','amount'])$(i).value='';$('date').value=today();$('err').textContent='';drawForm();drawBook();keep()}

$('f').onsubmit=async e=>{e.preventDefault();if($('save').disabled)return;stopVoice();
  const desc=$('desc').value.trim(),amount=amt(),err=t=>$('err').textContent=t;if(!touched)$('date').value=today();const date=$('date').value;
  if(!desc){err('Bạn chưa ghi giao dịch gì.');return $('desc').focus()}
  if(!(amount>0)){err('Bạn chưa ghi số tiền, hoặc số tiền chưa đúng.');return $('amount').focus()}
  if(!date){err('Bạn chưa chọn ngày.');return $('date').focus()}
  if(!db){return err('Chưa kết nối được sổ nên chưa lưu. Bạn đợi vài giây rồi thử lại.')}
  err('');$('save').disabled=true;
  try{const old=rows.find(r=>r.id===edit),ref=edit?db.doc('entries/'+edit):db.collection('entries').doc();
    await ref.set({date,kind,desc,amount,at:old&&old.at||Date.now()});
    const [a,b]=span(),was=edit;clear();if(date<a||date>b){at=date;subscribe()}
    toast(was?'Đã lưu thay đổi.':`Đã ghi: ${desc}, ${vnd(amount)}`,was?(old?()=>db.doc('entries/'+was).set(body(old)):null):()=>ref.delete());
  }catch(x){err(x&&x.code==='quota_exceeded'?'Sổ đã đầy, chưa lưu được.':'Chưa lưu được. Nội dung vẫn còn, bạn bấm lại nhé.')}
  $('save').disabled=false};
$('undo').onclick=async()=>{const f=undo;$('toast').hidden=true;if(f)try{await f()}catch{toast('Chưa hoàn tác được.')}};

function fromSentence(){const s=$('say').value.trim();if(!s)return;const r=VN.sentence(s);
  $('desc').value=r.desc;$('amount').value=r.amount?money(r.amount):'';
  if(r.date){$('date').value=r.date;touched=byVoice=true}else if(byVoice){$('date').value=today();touched=byVoice=false}
  if(r.kind&&!edit&&r.kind!==kind){kind=r.kind;drawForm();drawBook()}
  drawDate();drawRead();$('err').textContent='';keep();return r}
$('say').oninput=()=>fromSentence();
$('say').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();fromSentence();$('save').focus()}};
$('amount').oninput=()=>{const i=$('amount'),v=i.value;if(/^[\d.,\s]+$/.test(v)){const right=v.slice(i.selectionStart).replace(/\D/g,'').length,d=v.replace(/\D/g,'').replace(/^0+/,'').slice(0,13),o=d?money(+d):'';i.value=o;let p=o.length,n=right;while(n>0&&p>0){p--;if(/\d/.test(o[p]))n--}i.setSelectionRange(p,p)}drawRead();keep()};
$('amount').onblur=()=>{const n=amt();if(n)$('amount').value=money(n);drawRead()};
$('desc').oninput=()=>keep();
$('date').oninput=()=>{touched=true;byVoice=false;drawDate();keep()};
$('d0').onclick=()=>{$('date').value=today();touched=false;byVoice=false;drawDate();keep()};
$('d1').onclick=()=>{$('date').value=shift(today(),-1);touched=true;byVoice=false;drawDate();keep()};
for(const k of ['thu','chi'])$('k-'+k).onclick=()=>{kind=k;drawForm();drawBook();keep()};
for(const v of ['week','month'])$('v-'+v).onclick=()=>{view=v;subscribe();keep()};
const step=n=>{if(view==='week')at=shift(at,7*n);else{const d=parseD(at);at=VN.iso(new Date(d.getFullYear(),d.getMonth()+n,1))}subscribe();keep()};
$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);$('now').onclick=()=>{at=today();subscribe();keep()};
$('cancel').onclick=clear;
// Xóa câu đang nhập để nói câu mới; nếu micro đang bật thì nghe tiếp, bỏ qua phần đã nói.
$('wipe').onclick=()=>{const F=['say','desc','amount'],old=F.map(i=>$(i).value),d=$('date').value,k=[touched,byVoice];clearTimeout(quiet);base='';skip=got;
  F.forEach(i=>$(i).value='');if(byVoice){$('date').value=today();touched=byVoice=false}
  $('err').textContent='';drawDate();drawRead();keep();heard(on?'Đã xóa. Đang nghe câu mới…':'Đã xóa. Bấm micro để nói câu mới.');
  if(old.some(Boolean))toast('Đã xóa câu đang nhập.',async()=>{F.forEach((i,n)=>$(i).value=old[n]);$('date').value=d;[touched,byVoice]=k;drawDate();drawRead();keep()})};

// Giọng nói: dùng nhận giọng của trình duyệt (vi-VN).
let dict=null,rec=null,on=false,base='',quiet=0,skip=0,got=0;const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
const mic=v=>{on=v;$('mic').classList.toggle('on',v);$('mic').setAttribute('aria-pressed',v);$('mic').setAttribute('aria-label',v?'Dừng nghe':'Bấm để nói')};
const heard=t=>$('heard').textContent=t, KEY='Bạn gõ vào ô trên, hoặc chạm ô rồi dùng nút micro của bàn phím điện thoại.';
function words(final,part){base=(base+(final||'')).trimStart();$('say').value=(base+(part?' '+part.trim():'')).trim();const r=fromSentence();clearTimeout(quiet);if(final&&r&&r.amount&&r.desc)quiet=setTimeout(stopVoice,2200)}
function stopVoice(){clearTimeout(quiet);if(!on)return;if(dict)dict.stop().catch(()=>{});else if(rec)rec.stop()}
const done=()=>{mic(false);clearTimeout(quiet);if(base)heard('Kiểm tra lại các ô bên dưới rồi bấm Ghi vào sổ.')};
function voiceErr(c){mic(false);
  if(c==='stopped')return;
  if(c==='unavailable'&&dict){dict=null;return heard(SR?'Bấm micro thêm một lần nữa để dùng nhận giọng của trình duyệt.':'Giọng nói chưa dùng được ở đây. '+KEY)}
  heard(c==='not_granted'||c==='not-allowed'?'Micro đang bị chặn. Bấm biểu tượng bên trái địa chỉ trang, bật Micro rồi tải lại trang. '+KEY:c==='dismissed'?'Bạn cần cho phép micro để nói.':c==='no-speech'?'Chưa nghe thấy gì, bạn bấm nói lại nhé.':'Giọng nói chưa dùng được ở đây. '+KEY)}
$('mic').onclick=()=>{if(on)return stopVoice();base='';
  if(dict){dict.start({language:'vi'}).catch(e=>voiceErr(e&&e.code));mic(true);heard('Đang nghe…');return}
  if(!SR)return voiceErr('none');
  let bad=false;skip=got=0;rec=new SR();rec.lang='vi-VN';rec.interimResults=true;rec.continuous=true;
  rec.onresult=e=>{let f='',p='';got=e.results.length;if(got<=skip)return;for(let i=skip;i<e.results.length;i++){const r=e.results[i];if(r.isFinal)f+=' '+r[0].transcript.trim();else p+=r[0].transcript}base='';words(f,p)};
  rec.onerror=e=>{bad=true;voiceErr(e.error)};rec.onend=()=>{if(!bad)done()};
  try{rec.start();mic(true);heard('Đang nghe…')}catch{voiceErr('none')}};

$('export').onclick=async()=>{if(busy||!dl)return;busy=true;$('export').disabled=true;$('export').textContent='Đang tạo file…';
  const [a,b]=span(),list=mine();let msg='';
  try{const X=await lib();const buf=await buildBook(X,{kind,rows:list,info,period:view==='week'?`Tuần từ ${dm(a)} đến ${dm(b)}`:`Tháng ${a.slice(5,7)}/${a.slice(0,4)}`});
    await dl.save({filename:`${kind==='thu'?'So-doanh-thu-S1a-HKD':'So-chi-tieu'}_${view==='week'?a+'_den_'+b:a.slice(0,7)}.xlsx`,data:buf});msg='Đã xuất file Excel.'}
  catch(e){msg=e&&e.code==='declined'?'':e&&e.code==='host_unavailable'?'Ứng dụng này không lưu được file. Hãy mở trang bằng trình duyệt trên máy tính.':'Chưa xuất được file, bạn thử lại nhé.'}
  busy=false;drawBook();if(msg)toast(msg)};
let libP=null;const lib=()=>libP||(libP=new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js';s.integrity='sha384-Pqp51FUN2/qzfxZxBCtF0stpc9ONI6MYZpVqmo8m20SoaQCzf+arZvACkLkirlPz';s.crossOrigin='anonymous';s.onload=()=>ok(window.ExcelJS);s.onerror=()=>{libP=null;no({code:'lib'})};document.head.append(s)}));

const F={'i-name':'name','i-tax':'tax','i-addr':'addr','i-place':'place'};let infoReady=false;
$('open').onclick=()=>{for(const i in F)$(i).value=info[F[i]]||'';$('i-thu').value=cats('thu').join('\n');$('i-chi').value=cats('chi').join('\n');$('serr').textContent='';$('dlg').showModal();keep()};
$('close').onclick=()=>$('dlg').close();$('dlg').onclose=()=>keep();$('sf').oninput=()=>keep();
$('sf').onsubmit=async e=>{e.preventDefault();if(!db||!infoReady)return $('serr').textContent='Chưa kết nối được sổ, bạn đợi vài giây rồi thử lại.';
  const o={};for(const i in F)o[F[i]]=$(i).value.trim();for(const k of ['thu','chi'])o[k]=[...new Set($('i-'+k).value.split('\n').map(x=>x.trim()).filter(Boolean))].slice(0,30);
  $('ssave').disabled=true;try{await db.doc('settings/main').set(o);info=o;drawForm();$('dlg').close();toast('Đã lưu thông tin.')}catch{$('serr').textContent='Chưa lưu được, bạn thử lại nhé.'}$('ssave').disabled=false};

const DR=['say','date','desc','amount'],SI=[...Object.keys(F),'i-thu','i-chi'];
const snap=()=>({kind,view,at,edit,touched,f:DR.map(i=>$(i).value),s:$('dlg').open?SI.map(i=>$(i).value):null});
function keep(){window.claude?.hot?.snapshot(snap)}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!touched){$('date').value=today();drawDate()}});

function start(d){
  $('date').value=today();
  if(d&&d.f){({kind,view,at,edit,touched}=d);DR.forEach((i,n)=>$(i).value=d.f[n]);if(!touched)$('date').value=today();if(d.s){SI.forEach((i,n)=>$(i).value=d.s[n]);$('dlg').showModal()}}
  drawForm();drawBook();
  const use=n=>window.claude?.use?window.claude.use(n).catch(()=>null):Promise.resolve(null);
  use('db').then(x=>{db=x;if(!x)return status('Link này thiếu mã sổ. Hãy mở bằng link đầy đủ đã được gửi cho bạn.');subscribe();
    x.doc('settings/main').onSnapshot(s=>{if(s.exists)info={...s.data()};if(!s.metadata.fromCache)infoReady=true;drawForm()},()=>{})});
  use('downloads').then(x=>{dl=x;drawBook()});
  use('dictation').then(x=>{if(on||!x)return;dict=x;x.onPartial(e=>e.text&&words('',e.text));x.onFinal(e=>words(e.text,''));x.onState(e=>{if(e.state==='idle'&&on){if(!e.reason||['stopped','viewer_stopped','hidden','time_limit'].includes(e.reason))done();else voiceErr(e.reason)}})});
}
const h=window.claude?.hot;h?.ready?h.ready(start):start(h?.data);
}
