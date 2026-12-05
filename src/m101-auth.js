/* Music 101 · round 8 · three-tier session bootstrap. Runs before the app renders.
   Lesson bodies are not in the public bundle; /api/content returns only what this account may read. */
(()=>{
const M=window.M101={user:null,content:{drums:{},sessions:{}},config:null,stub:false};
const NAMES={drums:'กลอง',guitar:'กีตาร์',bass:'เบส',piano:'เปียโน',shared:'ทุกเครื่อง'};
M.names=NAMES;
M.tier=(instr,page,unit)=>{const t=(M.config&&M.config.access&&M.config.access[instr])||{};const v=t[page+':'+unit]||t[page]||t[unit]||t['*']||'paid';return ['public','account','paid'].includes(v)?v:'paid'};
M.has=(instr,unit,page)=>{page=page||instr;const c=M.content||{};return instr==='drums'?typeof (c.drums||{})[unit]==='string':typeof ((c.sessions||{})[page]||{})[unit]==='string'};
M.paidAny=()=>!!(M.user&&M.user.grants&&M.user.grants.length);
M.lockInfo=(instr,unit,page)=>{page=page||instr;const here=encodeURIComponent(location.pathname);
 const tier=M.tier(instr,page,unit);
 if(!M.user&&tier==='account')return {kind:'signup',title:'สนุกแล้วใช่ไหม? ไปต่อกันเลย',text:'บทนี้อ่านฟรี แค่สมัครบัญชีสั้น ๆ ก็เรียนต่อได้ทันที',hint:'ฟรี · ใช้แค่ชื่อผู้ใช้กับรหัสผ่าน · ไม่ต้องใช้บัตร',actions:[{label:'สมัครฟรี แล้วเรียนต่อ',href:'/register?next='+here},{label:'มีบัญชีแล้ว · เข้าสู่ระบบ',href:'/login?next='+here}]};
 if(tier==='public'||(tier==='account'&&M.user))return {kind:'error',title:'โหลดบทเรียนไม่สำเร็จ',text:'ลองรีเฟรชหน้านี้อีกครั้ง',hint:'',actions:[{label:'รีเฟรช',href:location.pathname}]};
 if(!M.user)return {kind:'paid',title:'ส่วนนี้สำหรับสมาชิกแบบชำระเงิน',text:'บทเรียนส่วนนี้ต้องมีสิทธิ์สมาชิกแบบชำระเงิน หัวข้อกับสารบัญยังดูได้ตามปกติ',hint:'สมัครบัญชีฟรีก่อนได้ แล้วค่อยปลดล็อกบทเรียนส่วนนี้',actions:[{label:'ดูรายละเอียดสมาชิก',href:'/join'},{label:'เข้าสู่ระบบ',href:'/login?next='+here}]};
 return {kind:'paid',title:'ส่วนนี้สำหรับสมาชิกแบบชำระเงิน',text:'บัญชี '+M.user.username+' ยังไม่มีสิทธิ์ส่วนนี้ ('+(NAMES[instr]||instr)+')',hint:'ระบบชำระเงินยังเป็นโหมดทดสอบ ยังไม่เปิดรับเงินจริง',actions:[{label:'ดูรายละเอียดสมาชิก',href:'/join'},{label:'บัญชีของฉัน',href:'/account'}]}};
// light watermark for paid content (deterrent only)
M.wmUrl=()=>{if(!M.user)return '';const n=String(M.user.username).replace(/[^a-z0-9_]/g,'');
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="280" height="150"><text x="20" y="85" transform="rotate(-18 140 75)" font-family="Inter,sans-serif" font-size="15" fill="#ffffff" fill-opacity="0.07">${n} · Music 101</text></svg>`;
 return `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`};
M.wm=()=>M.user?`<div class="m101-wm" aria-hidden="true" style='background-image:${M.wmUrl()}'></div>`:'';
const j=(u,o)=>fetch(u,Object.assign({credentials:'same-origin',headers:{'Accept':'application/json'}},o||{})).then(async r=>({status:r.status,body:await r.json().catch(()=>({}))}));
M.api=(route,body)=>j('/api/'+route,body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(body)});
const timeout=ms=>new Promise(r=>setTimeout(r,ms));
window.M101_READY=Promise.race([(async()=>{
 const [cfg,me]=await Promise.all([j('/api/config').catch(()=>null),j('/api/content').catch(()=>null)]);
 if(cfg&&cfg.status===200){M.config=cfg.body;M.stub=!!(cfg.body.pricing&&cfg.body.pricing.offers&&cfg.body.pricing.offers.length)}
 if(me&&me.status===200){M.user=me.body.user||null;M.content=me.body.content||M.content}
})().catch(()=>{}),timeout(8000)]).then(()=>{document.documentElement.dataset.m101=M.user?'in':'out'});
})();
