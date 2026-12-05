/* Music 101 · round 8 · member pages: /join (landing), /register, /login, /account, /join/test-checkout. Thai UI. */
(()=>{
const M=()=>window.M101||{};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeNext=n=>{n=n||'';return /^\/(?!\/)[\w\-./%]*$/.test(n)&&!n.startsWith('/api')?n:'/learn/drums'};
const qs=()=>new URLSearchParams(location.search);
const NAMES={drums:'กลอง',guitar:'กีตาร์',bass:'เบส',piano:'เปียโน',all:'ทุกเครื่องดนตรี'};
const ROUTES={'/join':'join','/register':'register','/login':'login','/account':'account','/join/test-checkout':'testpay'};
const fmtDate=s=>s?new Date(s).toLocaleDateString('th-TH',{year:'numeric',month:'short',day:'numeric'}):'ไม่หมดอายุ';
const grantLabel=g=>g.type==='all'?'ทุกเครื่องดนตรี':g.type==='instrument'?(NAMES[g.id]||g.id):('แพ็ก: '+(((M().config||{}).packs||{})[g.id]||{}).label||g.id);

function join(){const m=M(),cfg=(m.config&&m.config.pricing&&m.config.pricing.display)||{title:'ราคาเร็ว ๆ นี้',text:''};const inUser=!!m.user;
return `<section class="m101-hero">
 <p class="eyebrow">MUSIC101 · กลอง กีตาร์ เบส เปียโน</p>
 <h1>เริ่มเล่นดนตรีจากศูนย์<br>แบบมือใหม่สอนมือใหม่</h1>
 <p class="m101-lead">ไม่ต้องอ่านโน้ตเป็น ไม่ต้องมีพื้นฐานมาก่อน</p>
 <p>Music 101 คือที่เรียนกลอง กีตาร์ เบส และเปียโน สำหรับคนที่เพิ่งเริ่มจริง ๆ เราเริ่มจากลงมือเล่นก่อน ทฤษฎีค่อยตามมาเมื่อเพลงต้องใช้</p>
 <div class="m101-ctaRow">${inUser?`<a class="primary" href="/learn/drums">ไปเรียนต่อ</a><a class="outline" href="/account">บัญชีของฉัน</a>`:`<a class="primary" href="/learn/drums/1.1">ลองเรียนบทแรกเลย</a><a class="outline" href="/register?next=/learn/drums">สมัครฟรี</a><a class="outline" href="/login">เข้าสู่ระบบ</a>`}</div>
</section>
<section class="m101-block" id="clips"><h2>ลองดูคลิปตัวอย่างก่อน</h2>
 <div class="m101-clipGrid">${['กลอง','กีตาร์','เบส','เปียโน'].map(n=>`<div class="placeholder media m101-clip"><div class="playIcon">▶</div><strong>คลิปตัวอย่าง${n} · เร็ว ๆ นี้</strong><span>กำลังถ่าย</span></div>`).join('')}</div>
</section>
<section class="m101-block" id="inside"><h2>ในเล่มแรกมีอะไร</h2>
 <div class="m101-cards">
  <a class="m101-card" href="/learn/drums"><strong>กลอง</strong><span>บทที่ 1 บทนำกลอง · บทที่ 2 ลูกส่ง</span><small>เมโทรนอมพร้อมกรูฟ A/B · ฝึกนับ 4/4 และ 6/8</small></a>
  <a class="m101-card" href="/learn/guitar"><strong>กีตาร์</strong><span>ภารกิจ 3 วัน: Ode to Joy</span><small>คอร์ดย่อ แล้วค่อยเป็นคอร์ดเต็ม</small></a>
  <a class="m101-card" href="/learn/piano"><strong>เปียโน</strong><span>ภารกิจ 3 วัน: Ode to Joy</span><small>มือขวา มือซ้าย แล้วสองมือ</small></a>
  <a class="m101-card" href="/learn/bass"><strong>เบส</strong><span>ภารกิจ 3 วัน: Ode to Joy</span><small>เล่นตามกระเดื่อง แล้วเล่นเป็นวง</small></a>
  <a class="m101-card" href="/learn/chords"><strong>ทุกเครื่อง</strong><span>หาคอร์ดเองจากเว็บ</span><small>อ่านหน้าคอร์ดจากเว็บคอร์ด แล้วเล่นตาม</small></a>
 </div>
 <div class="m101-split m101-split3"><div><strong>อ่านได้เลย</strong><p>กลอง 1.1–1.2 · บทนำและวันที่ 1 ของกีตาร์ เปียโน เบส · หน้าร่วมกัน</p></div><div><strong>สมัครฟรี</strong><p>กลอง 1.3–1.4 · วันที่ 2 ของกีตาร์ เปียโน เบส</p></div><div><strong>สมาชิกแบบชำระเงิน</strong><p>บทเรียนกลองส่วนที่เหลือ · วันที่ 3 และพลาดบ่อยของเครื่องอื่น</p></div></div>
</section>
<section class="m101-block" id="pricing"><h2>ราคา</h2>
 <div class="m101-priceHold"><strong>${esc(cfg.title)}</strong><p>${esc(cfg.text)}</p>${inUser?'':`<a class="primary" href="/register?next=/learn/drums">สมัครฟรี</a>`}</div>
</section>
<section class="m101-block m101-about"><h2>ใครเขียน</h2><p>เขียนโดยจีน คนที่ฝึกดนตรีเองมาโดยไม่ได้เรียนสายดนตรี ชวนเริ่มจากสิ่งที่ลองเล่นตามได้</p></section>`}

function form(kind){const reg=kind==='register',next=safeNext(qs().get('next'));
return `<div class="card m101-form"><h1>${reg?'สมัครฟรี':'เข้าสู่ระบบ'}</h1><p>${reg?'ใช้แค่ชื่อผู้ใช้กับรหัสผ่าน ไม่ต้องใช้อีเมลหรือบัตร':'ใส่ชื่อผู้ใช้กับรหัสผ่านที่สมัครไว้'}</p>
<form id="m101-auth" novalidate>
 <label>ชื่อผู้ใช้<input name="username" autocomplete="username" autocapitalize="none" spellcheck="false" required minlength="3" maxlength="20" pattern="[a-z0-9_]{3,20}" placeholder="เช่น jean_drums"></label>
 ${reg?'<small class="m101-help">3–20 ตัว ใช้ a–z ตัวเล็ก ตัวเลข และ _</small>':''}
 <label>รหัสผ่าน<input name="password" type="password" autocomplete="${reg?'new-password':'current-password'}" required minlength="${reg?8:1}" maxlength="128"></label>
 ${reg?'<label>ยืนยันรหัสผ่าน<input name="password2" type="password" autocomplete="new-password" required></label><small class="m101-help">อย่างน้อย 8 ตัวอักษร</small>':''}
 <p class="m101-error" role="alert" hidden></p>
 <button class="primary" type="submit">${reg?'สมัครฟรี':'เข้าสู่ระบบ'}</button>
</form>
<p class="m101-switch">${reg?`มีบัญชีแล้ว? <a href="/login?next=${encodeURIComponent(next)}">เข้าสู่ระบบ</a>`:`ยังไม่มีบัญชี? <a href="/register?next=${encodeURIComponent(next)}">สมัครฟรี</a>`}</p></div>`}
function bindForm(root,kind){const f=root.querySelector('#m101-auth');if(!f||f.dataset.bound)return;f.dataset.bound=1;const err=f.querySelector('.m101-error');
 f.addEventListener('submit',async e=>{e.preventDefault();err.hidden=true;const d=Object.fromEntries(new FormData(f));d.username=String(d.username||'').trim().toLowerCase();
  const fail=t=>{err.textContent=t;err.hidden=false};
  if(kind==='register'){if(!/^[a-z0-9_]{3,20}$/.test(d.username))return fail('ชื่อผู้ใช้ใช้ได้ 3–20 ตัว: a–z, 0–9 และ _');if(String(d.password).length<8)return fail('รหัสผ่านต้องยาวอย่างน้อย 8 ตัวอักษร');if(d.password!==d.password2)return fail('รหัสผ่านสองช่องไม่ตรงกัน')}
  const b=f.querySelector('button');b.disabled=true;b.textContent='กำลังส่ง…';
  const r=await M().api(kind==='register'?'auth/signup':'auth/login',{username:d.username,password:d.password}).catch(()=>({status:0,body:{}}));
  if(r.status===200||r.status===201){location.href=safeNext(qs().get('next'));return}
  b.disabled=false;b.textContent=kind==='register'?'สมัครฟรี':'เข้าสู่ระบบ';fail(r.body.error||'เชื่อมต่อไม่ได้ ลองใหม่อีกครั้ง')})}

function account(){const m=M();if(!m.user)return `<div class="card m101-form"><h1>บัญชีของฉัน</h1><p>ยังไม่ได้เข้าสู่ระบบ</p><a class="primary" href="/login?next=/account">เข้าสู่ระบบ</a></div>`;
 const g=m.user.grants||[];const packs=((m.config||{}).packs)||{};
 return `<div class="card m101-account-card"><p class="eyebrow dark">บัญชีของฉัน</p><h1>${esc(m.user.username)}</h1>
 <h2>สิทธิ์เรียน</h2><ul class="m101-grants"><li><strong>ส่วนที่เปิดฟรี</strong><span>ทุกเครื่อง</span></li>${g.map(x=>`<li><strong>${esc(grantLabel(x))}</strong><span>${x.autoRenew?'ต่ออายุอัตโนมัติ · รอบถัดไป ':'ใช้ได้ถึง '}${fmtDate(x.expiresAt)}${x.test?' · โหมดทดสอบ':''}</span></li>`).join('')}</ul>
 ${qs().get('ok')?'<p class="m101-okMsg">เพิ่มสิทธิ์ทดสอบแล้ว ลองเปิดบทเรียนที่ล็อกไว้ได้เลย</p>':''}
 <button class="outline" id="m101-logout" type="button">ออกจากระบบ</button></div>
 ${m.stub?`<div class="card m101-testbox"><p class="eyebrow dark">โหมดทดสอบ · เฉพาะลิงก์พรีวิว</p><h2>ทดลองซื้อแบบจำลอง</h2><p>ไม่ใช่ Stripe จริง ไม่มีการตัดเงิน ใช้ทดสอบว่าการปลดล็อกทำงาน</p>
 <form id="m101-test"><label>ปลดล็อกอะไร<select name="unit"><option value="all:all">ทุกเครื่องดนตรี</option>${['drums','guitar','bass','piano'].map(k=>`<option value="instrument:${k}">เครื่องเดียว: ${NAMES[k]}</option>`).join('')}${Object.entries(packs).filter(([k])=>!k.startsWith('_')).map(([k,v])=>`<option value="pack:${k}">แพ็ก: ${esc(v.label)}</option>`).join('')}</select></label>
 <label>รูปแบบ<select name="mode"><option value="subscription">รายรอบ (subscription · บัตร)</option><option value="one_time">จ่ายครั้งเดียว (one_time)</option></select></label>
 <label>ช่องทาง<select name="pm"><option value="card">บัตร</option><option value="card,promptpay">บัตร หรือ พร้อมเพย์</option></select></label>
 <p class="m101-error" role="alert" hidden></p><button class="primary" type="submit">ไปหน้าชำระเงินทดสอบ</button></form>
 ${g.some(x=>x.test)?'<button class="outline" id="m101-revoke" type="button">ลบสิทธิ์ทดสอบทั้งหมด</button>':''}</div>`:''}`}
function bindAccount(root){const lo=root.querySelector('#m101-logout');if(lo&&!lo.dataset.bound){lo.dataset.bound=1;lo.onclick=async()=>{await M().api('auth/logout',{});location.href='/join'}}
 const rv=root.querySelector('#m101-revoke');if(rv&&!rv.dataset.bound){rv.dataset.bound=1;rv.onclick=async()=>{await M().api('checkout/test-revoke',{});location.href='/account'}}
 const f=root.querySelector('#m101-test');if(f&&!f.dataset.bound){f.dataset.bound=1;f.onsubmit=async e=>{e.preventDefault();const d=Object.fromEntries(new FormData(f));const [type,id]=d.unit.split(':');const err=f.querySelector('.m101-error');err.hidden=true;
  const r=await M().api('checkout',{unit:{type,id},mode:d.mode,paymentMethods:d.pm.split(',')});
  if(r.status===200&&r.body.url){location.href=r.body.url;return}err.textContent=r.body.error||'ไม่สำเร็จ';err.hidden=false}}}

function testpay(){return `<div class="card m101-form m101-testpay"><p class="eyebrow dark">หน้าชำระเงินจำลอง · โหมดทดสอบ</p><h1>ยืนยันการชำระเงินทดสอบ</h1><div id="m101-tp">กำลังโหลด…</div></div>`}
async function bindTestpay(root){const box=root.querySelector('#m101-tp');if(!box||box.dataset.bound)return;box.dataset.bound=1;const t=qs().get('t');
 const r=await fetch('/api/checkout/test-session?t='+encodeURIComponent(t||''),{credentials:'same-origin'}).then(async x=>({status:x.status,body:await x.json().catch(()=>({}))}));
 if(r.status!==200){box.innerHTML=`<p class="m101-error">${esc(r.body.error||'ไม่พบหน้านี้')}</p><a class="outline" href="/account">กลับบัญชีของฉัน</a>`;return}
 const s=r.body;box.innerHTML=`<ul class="m101-grants"><li><strong>บัญชี</strong><span>${esc(s.username)}</span></li><li><strong>ปลดล็อก</strong><span>${esc(s.unitLabel)}</span></li><li><strong>รูปแบบ</strong><span>${s.mode==='subscription'?'รายรอบ (ต่ออายุอัตโนมัติ)':'จ่ายครั้งเดียว'}</span></li><li><strong>ช่องทาง</strong><span>${s.paymentMethods.map(p=>p==='promptpay'?'พร้อมเพย์':'บัตร').join(' / ')}</span></li><li><strong>รหัสทดสอบ</strong><span><code>${esc(s.id)}</code></span></li></ul>
 <p class="hint">ไม่มีการเชื่อมต่อ Stripe และไม่มีการตัดเงินจริง ราคาจริงยังไม่กำหนด</p><p class="m101-error" role="alert" hidden></p>
 <div class="m101-ctaRow"><button class="primary" id="m101-pay" type="button">จำลองว่าชำระสำเร็จ</button><a class="outline" href="/account">ยกเลิก</a></div>`;
 box.querySelector('#m101-pay').onclick=async()=>{const x=await M().api('checkout/test-complete',{t});if(x.status===200){location.href='/account?ok=1';return}const e=box.querySelector('.m101-error');e.textContent=x.body.error||'ไม่สำเร็จ';e.hidden=false}}

let el,shown;
function sync(){const name=ROUTES[location.pathname.replace(/\/+$/,'')||'/'];const shell=document.querySelector('#root .shell');
 if(!name){if(el&&el.isConnected)el.remove();if(shown)delete document.body.dataset.m101page;shown=null;wmDrums();return}
 if(!shell)return;document.body.dataset.m101page=name;
 if(!el){el=document.createElement('main');el.className='container m101-page'}
 if(shown!==name+location.search){el.dataset.page=name;el.innerHTML=name==='join'?join():name==='account'?account():name==='testpay'?testpay():form(name);shown=name+location.search;document.title='Music 101 · '+({join:'สมัครสมาชิก',register:'สมัครฟรี',login:'เข้าสู่ระบบ',account:'บัญชีของฉัน',testpay:'ชำระเงินทดสอบ'})[name]}
 const foot=shell.querySelector(':scope > footer');if(el.parentNode!==shell||(foot&&el.nextSibling!==foot))shell.insertBefore(el,foot||null);
 if(name==='register'||name==='login')bindForm(el,name);if(name==='account')bindAccount(el);if(name==='testpay')bindTestpay(el)}
// watermark on unlocked paid drum lessons (style only, React keeps its DOM)
function wmDrums(){const m=M();const x=location.pathname.match(/^\/learn\/drums\/([^/]+)$/);if(!x||!m.user||!m.tier)return;const id=decodeURIComponent(x[1]);
 const c=document.querySelector('.lessonMain .lessonCopy');if(!c||m.tier('drums','drums',id)!=='paid'||!m.has('drums',id))return;
 if(c.dataset.wm!==m.user.username){c.dataset.wm=m.user.username;c.style.setProperty('--m101-wm',m.wmUrl())}}
const start=()=>{const root=document.querySelector('#root');if(!root)return;let busy=false;new MutationObserver(()=>{if(busy)return;busy=true;sync();busy=false}).observe(root,{childList:true,subtree:true});addEventListener('popstate',sync);sync()};
(window.M101_READY||Promise.resolve()).then(start);
})();
