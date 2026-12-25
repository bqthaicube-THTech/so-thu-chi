// Nối trang với Google Sheet (thay cho kho dữ liệu của Claude) và hỏi mã PIN.
{
// Mã sổ nằm trong link (#...), không nằm trong mã nguồn công khai này.
const RE=/^[\w-]{40,120}$/;let so=location.hash.slice(1);
try{if(RE.test(so))localStorage.setItem('sotc_so',so);else so=localStorage.getItem('sotc_so')||''}catch{}
if(!RE.test(so))so='';
addEventListener('hashchange',()=>location.reload());
let pin='';try{pin=localStorage.getItem('sotc_pin')||''}catch{}
const dlg=document.getElementById('pd'),inp=document.getElementById('pin'),perr=document.getElementById('perr');let waiting=null;
const ask=m=>{perr.textContent=m||'';if(!waiting){waiting={};waiting.p=new Promise(r=>waiting.r=r);if(!dlg.open)dlg.showModal();inp.focus()}return waiting.p};
dlg.oncancel=e=>e.preventDefault();
document.getElementById('pf').onsubmit=e=>{e.preventDefault();const v=inp.value.trim();if(!v)return;pin=v;const w=waiting;waiting=null;perr.textContent='Đang kiểm tra…';w&&w.r()};
const raw=async(viec,dl)=>{const r=await fetch(`https://script.google.com/macros/s/${so}/exec`,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({pin,viec,dl:dl||{}})});const o=await r.json();if(o.loi)throw new Error(o.loi);return o.ok};
async function call(viec,dl){for(;;){if(!pin)await ask();const used=pin;try{const r=await raw(viec,dl);if(dlg.open&&!waiting)dlg.close();try{localStorage.setItem('sotc_pin',used)}catch{}return r}
  catch(e){const m=String(e&&e.message||e);if(/KHOA/.test(m)){await ask('Nhập sai quá nhiều lần. Hãy đợi 10 phút rồi thử lại.');continue}
    if(/PIN/.test(m)){if(pin===used)pin='';if(!pin)await ask(used?'Mã PIN chưa đúng.':'');continue}
    if(dlg.open)perr.textContent='Chưa kết nối được, bạn thử lại nhé.',waiting=null;throw e}}}
const live=new Set(),refresh=()=>Promise.all([...live].map(f=>f()));
const query=(w={})=>({where:(f,o,v)=>query({...w,[o]:v}),orderBy:()=>query(w),limit:()=>query(w),onSnapshot(next){let on=true,n=0;
  const f=async()=>{const k=++n;try{const a=await call('doc',{tu:w['>='],den:w['<=']});if(on&&k===n)next({docs:a.map(r=>({id:r.id,data:()=>r})),size:a.length,metadata:{fromCache:false}})}catch{if(on&&k===n)setTimeout(()=>on&&k===n&&f(),8000)}};
  live.add(f);f();return()=>{on=false;live.delete(f)}}});
const entry=id=>({id,set:async d=>{await call('ghi',{...d,id});refresh()},delete:async()=>{await call('xoa',{id});refresh()}});
const db={collection:()=>({...query(),doc:()=>entry('s'+Array.from(crypto.getRandomValues(new Uint8Array(10)),b=>b.toString(16).padStart(2,'0')).join(''))}),
  doc:p=>p==='settings/main'?{set:o=>call('luuthongtin',o),onSnapshot(next){const f=()=>call('thongtin').then(o=>next({exists:true,data:()=>o,metadata:{fromCache:false}}),()=>setTimeout(f,8000));f()}}:entry(p.split('/')[1])};
const save=async({filename,data})=>{const u=URL.createObjectURL(new Blob([data],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})),a=document.createElement('a');a.href=u;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000)};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&pin)refresh()});
window.claude={use:async n=>n==='db'?(so?db:null):n==='downloads'?{save}:null};
}
