// POST /api/send-code  { email, name, purpose? }  ->  { token }
// purpose 'mentor' sends the mentor-card wording; anything else is the Compass report wording.
// Emails a 6-digit code. Stateless: the token is an HMAC of email + code + expiry.
import crypto from 'node:crypto';

const json = (o, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json' } });
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405);
  const { email, name, purpose } = await req.json().catch(() => ({}));
  const em = String(email || '').trim().toLowerCase();
  if (!EMAIL_RE.test(em) || em.length > 254) return json({ error: 'Enter a valid email address.' }, 400);

  // CODE_SECRET is optional: without it, a signing key is derived from RESEND_API_KEY.
  const secret = process.env.CODE_SECRET || (process.env.RESEND_API_KEY && crypto.createHash('sha256').update('dym-code|' + process.env.RESEND_API_KEY).digest('hex'));
  const key = process.env.RESEND_API_KEY;
  const from = process.env.FROM_EMAIL || 'Draw Your MOS <report@drawyourmos.com>';
  if (!secret || !key) {
    console.error('send-code: RESEND_API_KEY is not set in this deploy context');
    return json({ error: 'Email confirmation is not configured yet.', reason: 'not_configured' }, 503);
  }

  const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
  const exp = Date.now() + 15 * 60 * 1000;
  const sig = crypto.createHmac('sha256', secret).update(`${em}|${code}|${exp}`).digest('hex');
  const first = String(name || '').trim().split(/\s+/)[0].slice(0, 40).replace(/[<>&"']/g, '');
  const mentor = purpose === 'mentor';
  const what = mentor ? 'confirm your email and send your mentor card' : 'turn over your Butter Bar Compass™ hand';
  const label = mentor ? 'mentor card' : 'Butter Bar Compass';

  const html = `<div style="font-family:Inter,Arial,sans-serif;max-width:480px;margin:auto;color:#14252D">
    <div style="background:#14252D;color:#C6A46B;padding:18px 22px;border-bottom:4px solid #C6A46B;font-weight:700;font-size:18px">Draw Your MOS™</div>
    <div style="padding:22px;background:#F5F2EA">
      <p style="margin:0 0 12px">${first ? `Hi ${first},` : 'Hi,'}</p>
      <p style="margin:0 0 16px">Here's your code to ${what}:</p>
      <div style="font-size:34px;font-weight:700;letter-spacing:8px;text-align:center;background:#fff;border:2px solid #C6A46B;border-radius:10px;padding:14px">${code}</div>
      <p style="margin:16px 0 0;font-size:13px;color:#4d5a60">It expires in 15 minutes. If you didn't request it, you can ignore this email.</p>
    </div>
    <p style="font-size:11px;color:#7b878b;padding:0 22px">Draw Your MOS · Colonel of Cards · Adigeni LLC · independent and unofficial<br>Neither the United States Marine Corps nor any other component of the Department of War has approved, endorsed, or authorized this service.</p></div>`;

  let r;
  try {
    r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from, to: [em],
        subject: `${code} is your ${label} code`,
        html,
        text: `Your ${label} code is ${code}. It expires in 15 minutes.`,
      }),
    });
  } catch (e) {
    console.error('send-code: could not reach Resend:', e && e.message);
    return json({ error: 'We couldn’t send the email. Try again in a minute.', reason: 'network' }, 502);
  }

  if (!r.ok) {
    // Resend explains the failure in the body, e.g. { name: "validation_error", message: "The drawyourmos.com domain is not verified..." }.
    // Log it for Netlify's function logs and return only the short error name, never the key or the full message.
    const body = await r.text().catch(() => '');
    let reason = 'http_' + r.status;
    try { const j = JSON.parse(body); if (j && j.name) reason = String(j.name).replace(/[^a-z0-9_]/gi, '').slice(0, 40); } catch {}
    console.error(`send-code: Resend refused the send (status ${r.status}, from "${from}"): ${body.slice(0, 500)}`);
    return json({ error: 'We couldn’t send the email. Try again in a minute.', reason }, 502);
  }
  return json({ token: `${exp}.${sig}` });
};

export const config = {
  path: '/api/send-code',
  rateLimit: { windowLimit: 5, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};
