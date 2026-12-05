// Round 8 build: derives the three-tier gated bundle from the round-7 originals in src.
// Run: M101_CONTENT_KEY=<base64-32-byte-key> node build.cjs
// A local .content-key file is also accepted; generated lesson bodies stay encrypted in staging/api/.
const fs=require('fs'),path=require('path');
const ST=path.join(__dirname,'staging');
const cfg=JSON.parse(fs.readFileSync(path.join(ST,'assets/m101-config.json'),'utf8'));
const crypto=require('crypto');
const keyText=process.env.M101_CONTENT_KEY||(fs.existsSync(path.join(__dirname,'.content-key'))?fs.readFileSync(path.join(__dirname,'.content-key'),'utf8').trim():'');
if(!keyText)throw new Error('M101_CONTENT_KEY is required (or provide a local .content-key file); no key is bundled.');
const contentKey=Buffer.from(keyText,'base64');
if(contentKey.length!==32)throw new Error('M101_CONTENT_KEY must decode to exactly 32 bytes.');
const W=(p,s)=>{fs.mkdirSync(path.dirname(path.join(ST,p)),{recursive:true});fs.writeFileSync(path.join(ST,p),s)};
function rep(s,a,b,label){const n=s.split(a).length-1;if(n!==1)throw new Error(`patch "${label}" matched ${n} times`);return s.replace(a,()=>b)}
const access=(instr,keys)=>{
  const t=cfg.access[instr]||{};let tier;
  for(const k of keys)if(t[k]){tier=t[k];break}
  tier=tier||t['*']||'paid';
  if(!['public','account','paid'].includes(tier))throw new Error(`invalid access tier "${tier}" for ${instr}/${keys.join(',')}`);
  return tier;
};

// ---------- drums (app.js) ----------
let app=fs.readFileSync(path.join(__dirname,'src/app.r7.js'),'utf8');
const a=app.indexOf('rC=['),b=app.indexOf(',Ed={lessons:rC');
let rC,iC;eval(app.slice(a,b));
const drums={};let region=app.slice(a,b);
for(const l of [...rC,...iC]){
  const start=region.indexOf(`{id:"${l.id}",title:`);if(start<0)throw new Error('lesson '+l.id);
  const m0=region.indexOf('markdown:`',start);const m1=region.indexOf('`,chapter:',m0);
  const lit=region.slice(m0+9,m1+1);if(eval(lit)!==l.markdown)throw new Error('literal mismatch '+l.id);
  drums[l.id]=l.markdown;
  // Strip every lesson body from the public bundle; all tiers are served only after the API access check.
  let rest=region.slice(m1+1);
  const tier=access('drums',[l.id]);
  rest=rest.replace(/^,chapter:(\d+),member:!([01])/,(x,ch)=>`,chapter:${ch},member:${tier==='paid'?'!0':'!1'}`);
  region=region.slice(0,m0)+'markdown:""'+rest;
}
app=app.slice(0,a)+region+app.slice(b);
const has=id=>`(window.M101&&window.M101.has("drums",${id}))`;
app=rep(app,'function cC(){const[t,i]=Q.useState(!1)','function cC(){const[t,i]=Q.useState(!!(window.M101&&window.M101.user))','member state');
app=rep(app,'w.jsxs("label",{className:"membership",children:[w.jsx("span",{children:t?"สมาชิก":"ฟรี"}),w.jsx("input",{type:"checkbox",checked:t,onChange:c=>i(c.target.checked)}),w.jsx("span",{className:"switch"})]})',
 'w.jsx("a",{className:"m101-account"+(window.M101&&window.M101.paidAny()?" is-paid":""),href:window.M101&&window.M101.user?"/account":"/login",children:window.M101&&window.M101.user?window.M101.user.username:"เข้าสู่ระบบ"})','header toggle');
app=rep(app,'w.jsx(Ca,{to:"/tools/metronome",children:"เมโทรนอม"})]})','w.jsx(Ca,{to:"/tools/metronome",children:"เมโทรนอม"}),w.jsx(Ca,{to:"/join",children:"สมัคร · ราคา"})]})','desktop nav');
app=rep(app,'w.jsx(Oe,{to:"/instruments",children:"เครื่องดนตรี"})]})','w.jsx(Oe,{to:"/instruments",children:"เครื่องดนตรี"}),w.jsx(Oe,{to:"/join",children:"สมัคร · ราคา"}),w.jsx("a",{href:window.M101&&window.M101.user?"/account":"/login",children:window.M101&&window.M101.user?"บัญชีของฉัน":"เข้าสู่ระบบ"})]})','mobile nav');
app=rep(app,'w.jsx(Gt,{path:"/login",element:w.jsx(Td,{member:t,onChange:i,type:"เข้าสู่ระบบ"})}),w.jsx(Gt,{path:"/register",element:w.jsx(Td,{member:t,onChange:i,type:"สมัครสมาชิก"})}),','','mock auth routes');
app=rep(app,'"ไม่มีระบบชำระเงินหรือเซิร์ฟเวอร์"','"ระบบชำระเงินเป็นโหมดทดสอบ · ไม่มีการตัดเงินจริง"','footer');
app=rep(app,'w.jsxs("div",{className:"locked card",','w.jsxs("div",{className:"locked card"+(window.M101&&window.M101.lockInfo("drums",o.id).kind==="signup"?" m101-signupCard":""),','signup card class');
app=rep(app,'h=o.member&&!t;','h=!'+has('o.id')+';','lesson lock');
app=rep(app,'r.member&&!t?w.jsx(ko,{size:17,className:"muted"})','!'+has('r.id')+'?w.jsx(ko,{size:17,className:"muted"})','catalog lock icon');
app=rep(app,'g.member&&w.jsx(ko,{size:12})','!'+has('g.id')+'&&w.jsx(ko,{size:12})','sidebar lock icon');
app=rep(app,'w.jsx("h2",{children:"บทเรียนสำหรับสมาชิก"}),w.jsx("p",{children:"ตั้งแต่บทเรียน 1.5 เป็นต้นไปสำหรับสมาชิกเท่านั้น"}),w.jsx("p",{className:"hint",children:"นี่คือโหมดทดลอง ไม่มีการสมัครสมาชิกจริงหรือชำระเงิน"}),w.jsxs("button",{className:"primary",onClick:()=>r("/register"),children:["ทดลองโหมดสมาชิก ",w.jsx(lr,{size:17})]})',
 '...((L)=>[w.jsx("h2",{children:L.title},"h"),w.jsx("p",{children:L.text},"p"),w.jsx("p",{className:"hint",children:L.hint},"n"),w.jsx("div",{className:"m101-lockActions",children:L.actions.map((x,k)=>w.jsx("a",{className:k?"outline":"primary",href:x.href,children:x.label},k))},"a")])(window.M101?window.M101.lockInfo("drums",o.id):{title:"บทเรียนสำหรับสมาชิก",text:"",hint:"",actions:[]})','locked card');
const tierLabel='({"public":"อ่านได้เลย","account":"สมัครฟรี","paid":"สมาชิกแบบชำระเงิน"})';
app=rep(app,'w.jsx("small",{children:r.member?"สมาชิก":"เรียนฟรี"})',
 `w.jsx("small",{children:window.M101?${tierLabel}[window.M101.tier("drums","drums",r.id)]:""})`,'catalog tier label');
app=rep(app,'w.jsx("span",{className:o.member?"memberTag":"freeTag",children:o.member?"สมาชิก":"ฟรี"})',
 `w.jsx("span",{className:window.M101&&window.M101.tier("drums","drums",o.id)==="paid"?"memberTag":"freeTag",children:window.M101?${tierLabel}[window.M101.tier("drums","drums",o.id)]:""})`,'lesson tier label');
app=rep(app,'iy.createRoot(document.getElementById("root")).render(','(window.M101_READY||Promise.resolve()).then(()=>{const c=window.M101&&window.M101.content;if(c&&c.drums)for(const l of Mn)if(typeof c.drums[l.id]==="string")l.markdown=c.drums[l.id];iy.createRoot(document.getElementById("root")).render(','render gate open');
if(!app.trimEnd().endsWith('}));'))throw new Error('unexpected app.js tail');
app=app.trimEnd()+'});\n';
W('assets/app.js',app);

// ---------- sessions ----------
const ex=require('./tools-extract.cjs');const {PAGES,icon}=ex;
const sess={},pub={};
for(const [id,P] of Object.entries(PAGES)){
  const instr=cfg.pages[id]||'shared';
  const head=P.goal?`<div class="ss-brief"><p><strong>เป้าหมาย:</strong> ${P.goal}</p><p><strong>ต้องมี:</strong> ${P.need}</p><a class="outline ss-metro" href="/tools/metronome">เปิดเมโทรนอม ${icon.next}</a></div>${P.info.map(t=>`<blockquote class="ss-info"><p>${t}</p></blockquote>`).join('')}`:'';
  const cuts=[];const re=/<section class="ss-day" id="([^"]+)"|<h2 class="ss-h2" id="(mistakes)"/g;let x;
  while((x=re.exec(P.body)))cuts.push({at:x.index,id:x[1]||x[2]});
  const chunks=[{id:'intro',html:head+P.body.slice(0,cuts.length?cuts[0].at:P.body.length)}];
  cuts.forEach((c,i)=>chunks.push({id:c.id,html:P.body.slice(c.at,i+1<cuts.length?cuts[i+1].at:P.body.length)}));
  const units=[];sess[id]={};
  for(const c of chunks){if(!c.html.trim())continue;
    const h2=(c.html.match(/<h2[^>]*>([\s\S]*?)<\/h2>/)||[])[1];const tag=(c.html.match(/<p class="ss-dayTag">([\s\S]*?)<\/p>/)||[])[1];
    const tier=access(instr,[id+':'+c.id,id,c.id]);
    units.push({id:c.id,title:h2?h2.replace(/<[^>]+>/g,'').trim():(c.id==='intro'?'ก่อนเริ่ม':c.id),tag:tag||'',tier});
    sess[id][c.id]=c.html;}
  pub[id]={title:P.title,meta:P.meta,crumb:P.crumb,days:P.days,toc:P.toc,instrument:instr,units};
}
let ss=fs.readFileSync(path.join(__dirname,'src/sessions.r7.js'),'utf8');
const s0=ss.indexOf('const c=s=>'),s1=ss.indexOf('const idFor=');
ss=ss.slice(0,s0)+'/* round 8: lesson bodies are not public here; /api/content sends each unit only after its access check. */\nconst PAGES='+JSON.stringify(pub)+';\n'+ss.slice(s1);
ss=rep(ss,"const head=P.goal?`<div class=\"ss-brief\"><p><strong>เป้าหมาย:</strong> ${P.goal}</p><p><strong>ต้องมี:</strong> ${P.need}</p><a class=\"outline ss-metro\" href=\"/tools/metronome\">เปิดเมโทรนอม ${icon.next}</a></div>${P.info.map(t=>`<blockquote class=\"ss-info\"><p>${t}</p></blockquote>`).join('')}`:'';",
 "const M=window.M101,C=(M&&M.content&&M.content.sessions&&M.content.sessions[id])||{};\n const unit=u=>{const h=C[u.id];if(typeof h==='string')return u.tier==='paid'?`<div class=\"m101-paid\">${h}${M.wm()}</div>`:h;const L=M?M.lockInfo(P.instrument,u.id,id):{title:'',text:'',hint:'',actions:[]};return `<section class=\"ss-day m101-lockedUnit\"${u.id==='intro'?'':` id=\"${u.id}\"`}>${u.tag?`<p class=\"ss-dayTag\">${u.tag}</p>`:''}<h2 class=\"ss-h2\">${u.title}</h2><div class=\"m101-lockBox${L.kind==='signup'?' m101-signup':''}\"><span class=\"m101-lockIcon\" aria-hidden=\"true\">${L.kind==='signup'?'🎵':'🔒'}</span><div><strong>${L.title}</strong><p>${L.text}</p><div class=\"m101-lockActions\">${L.actions.map((a,k)=>`<a class=\"${k?'outline':'primary'}\" href=\"${a.href}\">${a.label}</a>`).join('')}</div></div></div></section>`};\n const head='';",'session head');
ss=rep(ss,'${head}${P.body}','${head}${P.units.map(unit).join(\'\')}','session body');
ss=rep(ss,'\nstart();\n','\n(window.M101_READY||Promise.resolve()).then(start);\n','session start');
W('assets/sessions.js',ss);

// ---------- private content module (served only by the API) ----------
{const iv=crypto.randomBytes(12);const c=crypto.createCipheriv('aes-256-gcm',contentKey,iv);const ct=Buffer.concat([c.update(JSON.stringify({drums,sessions:sess}),'utf8'),c.final()]);
 W('api/_m101_content.js','// GENERATED by build.cjs - lesson bodies, AES-256-GCM encrypted. Key: env M101_CONTENT_KEY (never in this file).\nmodule.exports='+JSON.stringify({alg:'aes-256-gcm',iv:iv.toString('base64'),tag:c.getAuthTag().toString('base64'),data:ct.toString('base64')})+';\n');}
console.log('drums',Object.keys(drums).length,'sessions',Object.entries(pub).map(([k,v])=>k+':'+v.units.map(u=>u.id+'='+u.tier).join(',')).join(' | '));
