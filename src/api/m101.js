// Music 101 API (round 8, PREVIEW). Three-tier per-unit access. One function, routed by vercel.json:
//   /api/<route>  ->  /api/m101?route=<route>
// Storage: Vercel Blob (private store, preview-only token). Payments: Stripe TEST-MODE STUB, no keys, no network calls to Stripe.
'use strict';
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const CONFIG = require('../assets/m101-config.json');
const SEALED = require('./_m101_content.js');
let CONTENT_CACHE = null;
function CONTENT_GET() { // decrypt once per warm instance
  if (CONTENT_CACHE) return CONTENT_CACHE;
  const key = Buffer.from(process.env.M101_CONTENT_KEY || '', 'base64'); if (key.length !== 32) throw new Error('content key missing');
  const d = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(SEALED.iv, 'base64')); d.setAuthTag(Buffer.from(SEALED.tag, 'base64'));
  CONTENT_CACHE = JSON.parse(Buffer.concat([d.update(Buffer.from(SEALED.data, 'base64')), d.final()]).toString('utf8'));
  return CONTENT_CACHE;
}

const ENV = process.env.VERCEL_ENV || (process.env.M101_LOCAL_STORE ? 'local' : 'unknown');
const IS_PROD = ENV === 'production';
const SECRET = process.env.M101_SESSION_SECRET || '';
const COOKIE = 'm101_session';
const SESSION_DAYS = 7;
const INSTRUMENTS = ['drums', 'guitar', 'bass', 'piano'];

// ---------------------------------------------------------------- utils
const b64u = (buf) => Buffer.from(buf).toString('base64url');
const hmac = (s) => crypto.createHmac('sha256', SECRET).update(s).digest('base64url');
const safeEq = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };
function sign(obj) { const p = b64u(JSON.stringify(obj)); return p + '.' + hmac(p); }
function unsign(tok) {
  if (!tok || typeof tok !== 'string' || !SECRET) return null;
  const i = tok.lastIndexOf('.'); if (i < 1) return null;
  const p = tok.slice(0, i), s = tok.slice(i + 1);
  if (!safeEq(s, hmac(p))) return null;
  try { const o = JSON.parse(Buffer.from(p, 'base64url').toString('utf8')); if (!o.exp || o.exp < Date.now()) return null; return o; } catch { return null; }
}
function send(res, status, body, headers = {}) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
  res.end(JSON.stringify(body));
}
function cookies(req) { const out = {}; for (const part of String(req.headers.cookie || '').split(';')) { const i = part.indexOf('='); if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim()); } return out; }
function sessionCookie(username) {
  const exp = Date.now() + SESSION_DAYS * 864e5;
  const secure = ENV === 'local' ? '' : '; Secure';
  return `${COOKIE}=${sign({ u: username, iat: Date.now(), exp })}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}${secure}`;
}
const clearCookie = () => `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${ENV === 'local' ? '' : '; Secure'}`;
async function readJson(req) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
  if (typeof req.body === 'string') { try { return JSON.parse(req.body); } catch { return null; } }
  const chunks = []; let n = 0;
  for await (const c of req) { n += c.length; if (n > 16384) return null; chunks.push(c); }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); } catch { return null; }
}
function ip(req) { return String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '?').split(',')[0].trim(); }
// Same-origin check for state-changing requests (cookie is SameSite=Lax; this is a second layer).
function sameOrigin(req) {
  const o = req.headers.origin; if (!o) return true; // non-browser clients
  try { return new URL(o).host === req.headers.host; } catch { return false; }
}

// ---------------------------------------------------------------- rate limiting (per warm instance; see README)
const buckets = new Map();
function limited(key, max, windowMs) {
  const now = Date.now(); let b = buckets.get(key);
  if (!b || b.reset < now) { b = { n: 0, reset: now + windowMs }; buckets.set(key, b); }
  b.n++; if (buckets.size > 5000) for (const [k, v] of buckets) if (v.reset < now) buckets.delete(k);
  return b.n > max;
}

// ---------------------------------------------------------------- passwords (scrypt)
const SCRYPT = { N: 1 << 17, r: 8, p: 1, keylen: 32 };
function scrypt(pw, salt, prm) { return new Promise((ok, no) => crypto.scrypt(pw, salt, prm.keylen, { N: prm.N, r: prm.r, p: prm.p, maxmem: 128 * prm.N * prm.r * 2 }, (e, k) => e ? no(e) : ok(k))); }
async function hashPassword(pw) { const salt = crypto.randomBytes(16); const k = await scrypt(pw, salt, SCRYPT); return `scrypt$${SCRYPT.N}$${SCRYPT.r}$${SCRYPT.p}$${b64u(salt)}$${b64u(k)}`; }
async function verifyPassword(pw, stored) {
  const [alg, N, r, p, salt, key] = String(stored).split('$'); if (alg !== 'scrypt') return false;
  const k = await scrypt(pw, Buffer.from(salt, 'base64url'), { N: +N, r: +r, p: +p, keylen: 32 });
  return crypto.timingSafeEqual(k, Buffer.from(key, 'base64url'));
}
let DUMMY_HASH = null; // equalises timing for unknown usernames

// ---------------------------------------------------------------- storage
const store = (() => {
  if (process.env.M101_LOCAL_STORE) { // local test only
    const dir = process.env.M101_LOCAL_STORE; fs.mkdirSync(dir, { recursive: true });
    const f = (u) => path.join(dir, u + '.json');
    return {
      kind: 'local-file',
      async get(u) { try { return JSON.parse(fs.readFileSync(f(u), 'utf8')); } catch { return null; } },
      async create(u, rec) { try { fs.writeFileSync(f(u), JSON.stringify(rec), { flag: 'wx' }); return true; } catch (e) { if (e.code === 'EEXIST') return false; throw e; } },
      async save(u, rec) { fs.writeFileSync(f(u), JSON.stringify(rec)); },
    };
  }
  const token = process.env.BLOB_READ_WRITE_TOKEN || '';
  const storeId = token.split('_')[3] || '';
  const api = 'https://vercel.com/api/blob';
  const pathname = (u) => `users/${u}.json`;
  async function put(u, rec, overwrite) {
    const r = await fetch(`${api}/?pathname=${encodeURIComponent(pathname(u))}`, { method: 'PUT', body: JSON.stringify(rec), headers: {
      authorization: `Bearer ${token}`, 'x-api-version': '13', 'x-vercel-blob-store-id': storeId, 'x-vercel-blob-access': 'private',
      'x-add-random-suffix': '0', 'x-allow-overwrite': overwrite ? '1' : '0', 'x-content-type': 'application/json', 'x-cache-control-max-age': '60' } });
    if (r.ok) return true;
    const t = await r.text();
    if (!overwrite && (r.status === 400 || r.status === 409) && /exist/i.test(t)) return false;
    throw new Error(`blob put ${r.status}: ${t.slice(0, 200)}`);
  }
  return {
    kind: token ? 'vercel-blob(private)' : 'none',
    async get(u) {
      const r = await fetch(`https://${storeId}.private.blob.vercel-storage.com/${pathname(u)}?cache=0`, { headers: { authorization: `Bearer ${token}` } });
      if (r.status === 404) return null; if (!r.ok) throw new Error('blob get ' + r.status);
      return r.json();
    },
    create: (u, rec) => put(u, rec, false),
    save: (u, rec) => put(u, rec, true),
  };
})();

// ---------------------------------------------------------------- access model
// unit key = "<page>:<unit>" (drums use page "drums"). Tiers: public | account | paid.
function tierOf(instrument, page, unit) {
  const t = CONFIG.access[instrument] || {};
  const configured = t[`${page}:${unit}`] || t[page] || t[unit] || t['*'] || 'paid';
  return ['public', 'account', 'paid'].includes(configured) ? configured : 'paid';
}
const activeGrants = (rec) => (rec?.grants || []).filter((g) => !g.expiresAt || Date.parse(g.expiresAt) > Date.now());
function covers(g, instrument, page, unit) {
  if (g.type === 'all') return true;
  if (g.type === 'instrument') return g.id === instrument || (instrument === 'shared');
  if (g.type === 'pack') { const pk = CONFIG.packs?.[g.id]; const key = `${page}:${unit}`; return !!pk && pk.units.some((k) => k === key || k === `${page}:*`); }
  return false;
}
function canRead(rec, instrument, page, unit) {
  const tier = tierOf(instrument, page, unit);
  if (tier === 'public') return true;
  if (tier === 'account') return !!rec;
  if (tier === 'paid') return !!rec && activeGrants(rec).some((g) => covers(g, instrument, page, unit));
  return false;
}
function contentFor(rec) {
  const CONTENT = CONTENT_GET();
  const out = { drums: {}, sessions: {} };
  for (const [id, md] of Object.entries(CONTENT.drums)) if (canRead(rec, 'drums', 'drums', id)) out.drums[id] = md;
  for (const [pg, units] of Object.entries(CONTENT.sessions)) {
    const instr = CONFIG.pages[pg] || 'shared';
    for (const [u, html] of Object.entries(units)) if (canRead(rec, instr, pg, u)) (out.sessions[pg] ||= {})[u] = html;
  }
  return out;
}
const publicUser = (rec) => rec && ({ username: rec.username, createdAt: rec.createdAt, grants: activeGrants(rec).map(({ type, id, expiresAt, autoRenew, source }) => ({ type, id, expiresAt, autoRenew, mode: source?.mode, test: !!source?.test })) });

// ---------------------------------------------------------------- checkout (Stripe TEST-MODE STUB)
// Interface kept identical to the planned real flow:
//   POST /api/checkout {unit:{type,id}, mode:'subscription'|'one_time', paymentMethods:['card']|['card','promptpay']}
//     real:  stripe.checkout.sessions.create({mode: mode==='one_time'?'payment':'subscription', payment_method_types, currency:'thb',
//            line_items:[{price: offer.stripePriceId, quantity:1}], client_reference_id: username, metadata:{unitType,unitId,offerId}})
//            -> {url: session.url}
//     stub:  returns {url:'/join/test-checkout?t=<signed token>'}; nothing leaves this server.
//   Fulfilment: grant(rec, {unit, mode, offer, ref}) is the only place access is written.
//     real:  POST /api/webhooks/stripe (verify Stripe-Signature) on checkout.session.completed / invoice.paid / customer.subscription.deleted
//     stub:  POST /api/checkout/test-complete {t} (preview only)
const stubEnabled = () => !IS_PROD && process.env.M101_CHECKOUT_MODE === 'stub';
function findOffer(unit, mode) {
  return (CONFIG.pricing.offers || []).find((o) => o.unit.type === unit.type && (o.unit.id === '*' || o.unit.id === unit.id) && o.mode === mode) || null;
}
function validateCheckout(b) {
  const unit = b?.unit, mode = b?.mode, pm = b?.paymentMethods;
  if (!unit || !['all', 'instrument', 'pack'].includes(unit.type)) return 'unit.type ต้องเป็น all, instrument หรือ pack';
  if (unit.type === 'all') unit.id = 'all';
  if (unit.type === 'instrument' && !INSTRUMENTS.includes(unit.id)) return 'unit.id ต้องเป็น drums, guitar, bass หรือ piano';
  if (unit.type === 'pack' && !(CONFIG.packs && CONFIG.packs[unit.id] && !unit.id.startsWith('_'))) return 'ไม่พบแพ็กนี้';
  if (!['subscription', 'one_time'].includes(mode)) return 'mode ต้องเป็น subscription หรือ one_time';
  if (!Array.isArray(pm) || !pm.length || pm.some((m) => !['card', 'promptpay'].includes(m)) || !pm.includes('card')) return "paymentMethods ต้องเป็น ['card'] หรือ ['card','promptpay']";
  if (pm.includes('promptpay') && (mode !== 'one_time' || CONFIG.pricing.currency !== 'THB')) return 'พร้อมเพย์ใช้ได้กับการจ่ายครั้งเดียว (THB) เท่านั้น';
  return null;
}
function grant(rec, { unit, mode, offer, ref }) {
  const now = Date.now();
  const days = mode === 'subscription' ? (offer?.interval === 'year' ? 365 : 30) : (offer?.days ?? null);
  const g = { type: unit.type, id: unit.id, expiresAt: days ? new Date(now + days * 864e5).toISOString() : null, autoRenew: mode === 'subscription',
    source: { provider: 'stripe', test: true, stub: true, mode, offerId: offer?.id || null, amount: offer?.amount ?? null, currency: CONFIG.pricing.currency, ref, at: new Date(now).toISOString() } };
  rec.grants = [...(rec.grants || []).filter((x) => x.source?.ref !== ref), g];
  return g;
}

// ---------------------------------------------------------------- handlers
const USER_RE = /^[a-z0-9_]{3,20}$/;
const RESERVED = new Set(['admin', 'root', 'music101', 'support', 'jean', 'system', 'api', 'test_admin']);
async function currentUser(req) { const s = unsign(cookies(req)[COOKIE]); return s ? s.u : null; }

const routes = {
  'GET health': async () => [200, { ok: true, env: ENV, storage: store.kind, checkout: stubEnabled() ? 'stripe-test-stub' : 'disabled', secretConfigured: SECRET.length >= 32, contentKeyConfigured: Buffer.from(process.env.M101_CONTENT_KEY || '', 'base64').length === 32, configVersion: CONFIG.version }],
  'GET config': async () => [200, { access: CONFIG.access, packs: CONFIG.packs, pages: CONFIG.pages, pricing: { currency: CONFIG.pricing.currency, display: CONFIG.pricing.display, offers: stubEnabled() ? CONFIG.pricing.offers : [] } }],
  'GET me': async (req) => { const u = await currentUser(req); if (!u) return [200, { user: null }]; const rec = await store.get(u); return [200, { user: publicUser(rec) }]; },
  'GET content': async (req) => {
    const u = await currentUser(req); if (!u) return [200, { user: null, content: contentFor(null) }]; // public tier only
    const rec = await store.get(u); if (!rec) return [200, { user: null, content: contentFor(null) }, { 'Set-Cookie': clearCookie() }];
    return [200, { user: publicUser(rec), content: contentFor(rec) }];
  },
  'POST auth/signup': async (req, b) => {
    if (limited('su:' + ip(req), 5, 36e5)) return [429, { error: 'สมัครบ่อยเกินไป ลองใหม่ภายหลัง' }];
    const username = String(b?.username || '').trim().toLowerCase(), password = String(b?.password || '');
    if (!USER_RE.test(username) || RESERVED.has(username)) return [400, { error: 'ชื่อผู้ใช้ใช้ได้ 3–20 ตัว: a–z, 0–9 และ _' }];
    if (password.length < 8 || password.length > 128) return [400, { error: 'รหัสผ่านต้องยาว 8–128 ตัวอักษร' }];
    if (password.toLowerCase().includes(username)) return [400, { error: 'รหัสผ่านไม่ควรมีชื่อผู้ใช้อยู่ข้างใน' }];
    const rec = { v: 1, username, passwordHash: await hashPassword(password), createdAt: new Date().toISOString(), grants: [] };
    if (!(await store.create(username, rec))) return [409, { error: 'ชื่อผู้ใช้นี้มีคนใช้แล้ว' }];
    return [201, { user: publicUser(rec) }, { 'Set-Cookie': sessionCookie(username) }];
  },
  'POST auth/login': async (req, b) => {
    const username = String(b?.username || '').trim().toLowerCase(), password = String(b?.password || '');
    if (limited('li:' + ip(req), 20, 6e5) || limited('lu:' + username, 8, 6e5)) return [429, { error: 'ลองเข้าสู่ระบบบ่อยเกินไป รอ 10 นาทีแล้วลองใหม่' }];
    const bad = [401, { error: 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง' }];
    if (!USER_RE.test(username) || password.length < 1 || password.length > 128) return bad;
    const rec = await store.get(username);
    if (!rec) { DUMMY_HASH ||= await hashPassword('dummy-password-x'); await verifyPassword(password, DUMMY_HASH); return bad; }
    if (!(await verifyPassword(password, rec.passwordHash))) return bad;
    return [200, { user: publicUser(rec) }, { 'Set-Cookie': sessionCookie(username) }];
  },
  'POST auth/logout': async () => [200, { ok: true }, { 'Set-Cookie': clearCookie() }],
  'POST checkout': async (req, b) => {
    const u = await currentUser(req); if (!u) return [401, { error: 'ต้องเข้าสู่ระบบก่อน' }];
    if (limited('co:' + u, 30, 36e5)) return [429, { error: 'ลองใหม่ภายหลัง' }];
    const err = validateCheckout(b); if (err) return [400, { error: err }];
    if (!stubEnabled()) return [503, { error: 'ยังไม่เปิดระบบชำระเงิน', provider: null }];
    const offer = findOffer(b.unit, b.mode);
    const sessionId = 'cs_test_stub_' + crypto.randomBytes(9).toString('base64url');
    const t = sign({ k: 'stub-checkout', u, unit: b.unit, mode: b.mode, pm: b.paymentMethods, offerId: offer?.id || null, sid: sessionId, exp: Date.now() + 30 * 6e4 });
    return [200, { provider: 'stripe', mode: 'test-stub', livemode: false, id: sessionId, url: '/join/test-checkout?t=' + encodeURIComponent(t),
      stripeMode: b.mode === 'one_time' ? 'payment' : 'subscription', paymentMethodTypes: b.paymentMethods, currency: CONFIG.pricing.currency.toLowerCase(),
      offer: offer ? { id: offer.id, label: offer.label, amount: offer.amount, shown: !!offer.shown, status: offer.status } : null }];
  },
  'GET checkout/test-session': async (req, b, q) => {
    if (!stubEnabled()) return [404, { error: 'not_found' }];
    const s = unsign(q.get('t')); if (!s || s.k !== 'stub-checkout') return [400, { error: 'ลิงก์ชำระเงินทดสอบหมดอายุหรือไม่ถูกต้อง' }];
    const offer = (CONFIG.pricing.offers || []).find((o) => o.id === s.offerId) || null;
    const label = s.unit.type === 'all' ? 'ทุกเครื่องดนตรี' : s.unit.type === 'instrument' ? ({ drums: 'กลอง', guitar: 'กีตาร์', bass: 'เบส', piano: 'เปียโน' })[s.unit.id] : (CONFIG.packs[s.unit.id]?.label || s.unit.id);
    return [200, { username: s.u, unit: s.unit, unitLabel: label, mode: s.mode, paymentMethods: s.pm, offer, id: s.sid }];
  },
  'POST checkout/test-complete': async (req, b) => { // simulates checkout.session.completed
    if (!stubEnabled()) return [404, { error: 'not_found' }];
    const u = await currentUser(req); if (!u) return [401, { error: 'ต้องเข้าสู่ระบบก่อน' }];
    const s = unsign(b?.t); if (!s || s.k !== 'stub-checkout' || s.u !== u) return [400, { error: 'ลิงก์ชำระเงินทดสอบหมดอายุหรือไม่ถูกต้อง' }];
    const rec = await store.get(u); if (!rec) return [401, { error: 'no_account' }];
    const offer = (CONFIG.pricing.offers || []).find((o) => o.id === s.offerId) || null;
    const g = grant(rec, { unit: s.unit, mode: s.mode, offer, ref: s.sid });
    await store.save(u, rec);
    return [200, { ok: true, grant: g, user: publicUser(rec) }];
  },
  'POST checkout/test-revoke': async (req) => { // preview helper: remove test grants from your own account
    if (!stubEnabled()) return [404, { error: 'not_found' }];
    const u = await currentUser(req); if (!u) return [401, { error: 'ต้องเข้าสู่ระบบก่อน' }];
    const rec = await store.get(u); rec.grants = (rec.grants || []).filter((g) => !g.source?.test); await store.save(u, rec);
    return [200, { ok: true, user: publicUser(rec) }];
  },
  'POST webhooks/stripe': async () => [501, { error: 'not_implemented', note: 'Real Stripe webhook goes here: verify Stripe-Signature with STRIPE_WEBHOOK_SECRET, then call grant() for checkout.session.completed / invoice.paid and expire the grant on customer.subscription.deleted.' }],
};

module.exports = async function handler(req, res) {
  try {
    const url = new URL(req.url, 'http://x');
    let route = url.searchParams.get('route') || url.pathname.replace(/^\/api\/?/, '');
    route = route.replace(/^m101\/?/, '').replace(/\/+$/, '');
    const key = `${req.method} ${route}`;
    const fn = routes[key];
    if (!fn) return send(res, routes[`GET ${route}`] || routes[`POST ${route}`] ? 405 : 404, { error: 'not_found' });
    if (req.method === 'POST') {
      if (!sameOrigin(req)) return send(res, 403, { error: 'bad_origin' });
      if (!/^application\/json/i.test(String(req.headers['content-type'] || ''))) return send(res, 415, { error: 'json_required' });
    }
    if (!SECRET || SECRET.length < 32) return send(res, 503, { error: 'server_not_configured' });
    const body = req.method === 'POST' ? await readJson(req) : null;
    if (req.method === 'POST' && body === null) return send(res, 400, { error: 'bad_json' });
    const [status, out, headers] = await fn(req, body, url.searchParams);
    send(res, status, out, headers);
  } catch (e) {
    console.error('m101 api error', e && e.message);
    send(res, 500, { error: 'server_error' });
  }
};
module.exports._test = { tierOf, canRead, covers, validateCheckout, grant, contentFor };
