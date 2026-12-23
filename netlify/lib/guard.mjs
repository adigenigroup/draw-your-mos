// Shared helpers for every function: safe input, signed codes, and per-address limits.
// Kept outside netlify/functions so it is bundled into each function, never exposed as one.
import crypto from 'node:crypto';
import { getStore } from '@netlify/blobs';

export const json = (o, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
export const esc = (v, max = 5000) =>
  String(v ?? '').slice(0, max).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const EMAIL_RE = /^[^\s@<>"',;:\\]+@[^\s@<>"',;:\\]+\.[^\s@<>"',;:\\]{2,}$/;
export const validEmail = (em) => em.length <= 254 && EMAIL_RE.test(em);

// Always returns a plain object, so an empty, null or malformed body can't crash a function.
export const readBody = async (req) => {
  const d = await req.json().catch(() => null);
  return d && typeof d === 'object' && !Array.isArray(d) ? d : {};
};

// First name for a greeting. Anything that isn't a plain name (a link, a phone number) is dropped.
export const safeFirst = (name) => {
  const w = String(name || '').trim().split(/\s+/)[0] || '';
  return /^\p{L}[\p{L}\p{M}'’-]{0,29}\.?$/u.test(w) ? w : '';
};

// Spreadsheet cell: quoted, and never read as a formula by Excel or Google Sheets.
export const csvCell = (v) => {
  let s = String(v ?? '');
  if (/^\s*[=+\-@＝＋－＠\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
};

// CODE_SECRET is optional: without it, a signing key is derived from RESEND_API_KEY.
export const getSecret = () => process.env.CODE_SECRET
  || (process.env.RESEND_API_KEY && crypto.createHash('sha256').update('dym-code|' + process.env.RESEND_API_KEY).digest('hex'))
  || '';
const mac = (s) => crypto.createHmac('sha256', getSecret()).update(s).digest('hex');
const same = (x, y) => {
  const a = Buffer.from(String(x || ''), 'hex'), b = Buffer.from(String(y || ''), 'hex');
  return a.length === 32 && a.length === b.length && crypto.timingSafeEqual(a, b);
};

/* ---------- per-address record (Netlify Blobs) ----------
   One small record per address, filed under a keyed hash. It holds timestamps and counters, never the address. */
const MIN = 60_000, HOUR = 60 * MIN, DAY = 24 * HOUR;
const LIMITS = {
  code: [[15 * MIN, 5], [DAY, 12]],
  confirm: [[HOUR, 2], [DAY, 3]],
};
const MAX_WRONG = 6;
let testStore = null;
export const _setStore = (s) => { testStore = s; };
const store = () => testStore || getStore({ name: 'address-guard', consistency: 'strong' });

// Read, change and save with a version check, so parallel requests can't slip past a limit.
// Returns fn's result, 'busy' after repeated collisions, or null if storage is down.
async function change(em, fn) {
  try {
    const st = store(), key = mac(`addr|${em}`);
    for (let i = 0; i < 6; i++) {
      const cur = await st.getWithMetadata(key, { type: 'json' });
      const s = { sent: {}, codes: {}, ...(cur?.data || {}) };
      const now = Date.now();
      for (const k of Object.keys(s.sent)) s.sent[k] = s.sent[k].filter((t) => now - t < DAY);
      for (const k of Object.keys(s.codes)) if (s.codes[k].exp < now) delete s.codes[k];
      const out = fn(s, now);
      // set(), not setJSON(): in @netlify/blobs 10.0.8 setJSON drops these conditions.
      const w = await st.set(key, JSON.stringify(s), cur ? { onlyIfMatch: cur.etag } : { onlyIfNew: true });
      if (w?.modified) return out;
      await new Promise((r) => setTimeout(r, 20 + Math.random() * 60));
    }
    return 'busy';
  } catch (e) {
    // Storage trouble must not lock real users out. The per-visitor rate limits still apply.
    console.error('guard: storage unavailable, continuing without per-address limits:', e?.message);
    return null;
  }
}

// true = OK to email this address now.
export const allowSend = async (em, kind) => {
  const r = await change(em, (s, now) => {
    const t = (s.sent[kind] ||= []);
    if (LIMITS[kind].some(([win, max]) => t.filter((x) => now - x < win).length >= max)) return 'limited';
    t.push(now);
    return 'ok';
  });
  return r === 'ok' || r === null;
};

/* ---------- 6-digit codes ---------- */
export const issueCode = (em) => {
  const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
  const exp = Date.now() + 15 * MIN;
  const sig = mac(`${em}|${code}|${exp}`);
  return { code, token: `${exp}.${sig}.${mac(`tok|${em}|${exp}|${sig}`)}` };
};

// null when the code is good (and is now used up), otherwise { error, status }.
export const redeemCode = async (em, rawCode, token) => {
  const code = String(rawCode || '').replace(/\D/g, '');
  const [expStr, sig, tag] = String(token || '').split('.');
  const exp = Number(expStr);
  if (!em || code.length !== 6 || !exp || !sig) return { error: 'Enter the 6 digits from the email.', status: 400 };
  if (Date.now() > exp) return { error: 'That code has expired. Send a new one.', status: 400 };
  const bad = { error: 'That code didn’t work. Check it, or resend a new one.', status: 400 };
  if (!same(tag, mac(`tok|${em}|${exp}|${sig}`))) return bad; // not a token we issued for this address
  const good = same(sig, mac(`${em}|${code}|${exp}`));
  const r = await change(em, (s) => {
    const c = (s.codes[sig.slice(0, 24)] ||= { exp, wrong: 0, used: false });
    if (c.used) return 'used';
    if (c.wrong >= MAX_WRONG) return 'locked';
    if (good) c.used = true; else c.wrong++;
    return 'ok';
  });
  if (r === 'used') return { error: 'That code was already used. Send a new one.', status: 400 };
  if (r === 'locked') return { error: 'Too many wrong tries. Send a new code.', status: 429 };
  if (r === 'busy') return { error: 'Too many tries at once. Wait a moment and try again.', status: 429 };
  return good ? null : bad;
};

/* ---------- confirm-your-signup links ----------
   The link carries the signup itself, encrypted, so nothing is saved until the person confirms. */
const aesKey = () => crypto.createHash('sha256').update('dym-confirm|' + getSecret()).digest();
export const sealSignup = (o) => {
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', aesKey(), iv);
  const body = Buffer.concat([c.update(JSON.stringify({ ...o, exp: Date.now() + 7 * DAY }), 'utf8'), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), body]).toString('base64url');
};
export const openSignup = (t) => {
  try {
    const b = Buffer.from(String(t || ''), 'base64url');
    const d = crypto.createDecipheriv('aes-256-gcm', aesKey(), b.subarray(0, 12), { authTagLength: 16 });
    d.setAuthTag(b.subarray(12, 28));
    const o = JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8'));
    return o.exp > Date.now() ? o : null;
  } catch { return null; }
};
// 'ok' the first time a signup is confirmed, 'again' after that.
export const markJoined = (em) => change(em, (s, now) => {
  if (s.joined && now - s.joined < 7 * DAY) return 'again';
  s.joined = now;
  return 'ok';
});

/* ---------- email ---------- */
export const FROM = () => process.env.FROM_EMAIL || 'Draw Your MOS <report@drawyourmos.com>';
export const TEAM = () => (process.env.NOTIFY_EMAIL || '').split(',').map((s) => s.trim()).filter(Boolean);

// { ok } or { ok: false, reason }. The full refusal goes to Netlify's function log, never to the visitor.
export const sendEmail = async (label, body) => {
  let r;
  try {
    r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: FROM(), ...body }),
    });
  } catch (e) {
    console.error(`${label}: could not reach Resend:`, e?.message);
    return { ok: false, reason: 'network' };
  }
  if (r.ok) return { ok: true };
  const text = await r.text().catch(() => '');
  let reason = 'http_' + r.status;
  try { const j = JSON.parse(text); if (j?.name) reason = String(j.name).replace(/[^a-z0-9_]/gi, '').slice(0, 40); } catch { /* not JSON */ }
  console.error(`${label}: Resend refused the send (status ${r.status}): ${text.slice(0, 500)}`);
  return { ok: false, reason };
};
