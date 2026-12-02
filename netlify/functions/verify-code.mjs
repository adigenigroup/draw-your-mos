// POST /api/verify-code  { email, code, token, lead }  ->  { ok: true }
// Checks the code against the signed token, then emails the verified lead to NOTIFY_EMAIL.
import crypto from 'node:crypto';

const json = (o, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json' } });
const esc = (v) => String(v ?? '').slice(0, 300).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405);
  const { email, code, token, lead } = await req.json().catch(() => ({}));
  const em = String(email || '').trim().toLowerCase();
  const c = String(code || '').replace(/\D/g, '');
  const [expStr, sig] = String(token || '').split('.');
  const exp = Number(expStr);
  // CODE_SECRET is optional: without it, a signing key is derived from RESEND_API_KEY.
  const secret = process.env.CODE_SECRET || (process.env.RESEND_API_KEY && crypto.createHash('sha256').update('dym-code|' + process.env.RESEND_API_KEY).digest('hex'));
  if (!secret) return json({ error: 'Email confirmation is not configured yet.' }, 503);
  if (!em || c.length !== 6 || !exp || !sig) return json({ error: 'Enter the 6 digits from the email.' }, 400);
  if (Date.now() > exp) return json({ error: 'That code has expired. Send a new one.' }, 400);

  const expect = crypto.createHmac('sha256', secret).update(`${em}|${c}|${exp}`).digest('hex');
  const a = Buffer.from(expect, 'hex'), b = Buffer.from(sig, 'hex');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return json({ error: 'That code didn’t work. Check it, or resend a new one.' }, 400);

  // Notify the team (optional but recommended)
  const key = process.env.RESEND_API_KEY, to = process.env.NOTIFY_EMAIL;
  if (key && to) {
    const L = lead || {};
    const rows = [['Email', em], ['First name', L['first-name']], ['Stage', L.stage], ['Standing', L.standing], ['Contract', L.contract], ['Top five', L.hand], ['Report consent', L.consent], ['Marketing opt-in', L.marketing || 'no']]
      .map(([k, v]) => `<tr><td style="padding:4px 10px;color:#4d5a60">${k}</td><td style="padding:4px 10px"><b>${esc(v)}</b></td></tr>`).join('');
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.FROM_EMAIL || 'Draw Your MOS <report@drawyourmos.com>',
        to: to.split(',').map((s) => s.trim()),
        subject: `New verified Draw Your MOS signup: ${em}${L.marketing === 'yes' ? ' (opted in to updates)' : ''}`,
        html: `<p>A user verified their email and unlocked their Butter Bar Compass™ report.</p><table>${rows}</table>`,
      }),
    }).catch(() => {});
  }
  // Short-lived proof that this address was verified, so /api/send-report can email the PDF (30 days).
  const rexp = Date.now() + 30 * 24 * 3600 * 1000;
  const reportToken = `${rexp}.${crypto.createHmac('sha256', secret).update(`rpt|${em}|${rexp}`).digest('hex')}`;
  return json({ ok: true, reportToken });
};

export const config = {
  path: '/api/verify-code',
  rateLimit: { windowLimit: 10, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};
