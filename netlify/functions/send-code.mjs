// POST /api/send-code  { email, name, purpose? }  ->  { token }
// purpose 'mentor' sends the mentor-card wording; anything else is the Compass report wording.
// Emails a 6-digit code. The token is signed for that address, code and expiry.
// Limits: 5 a minute per visitor (below), and 5 per 15 minutes / 12 a day per address (guard.mjs).
import { json, readBody, validEmail, getSecret, allowSend, issueCode, safeFirst, esc, sendEmail } from '../lib/guard.mjs';

export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405);
  const { email, name, purpose } = await readBody(req);
  const em = String(email || '').trim().toLowerCase();
  if (!validEmail(em)) return json({ error: 'Enter a valid email address.' }, 400);
  if (!getSecret() || !process.env.RESEND_API_KEY) {
    console.error('send-code: RESEND_API_KEY is not set in this deploy context');
    return json({ error: 'Email confirmation is not configured yet.', reason: 'not_configured' }, 503);
  }
  if (!(await allowSend(em, 'code'))) return json({ error: 'We’ve sent several codes to that address. Use the latest one, or try again in 15 minutes.', reason: 'address_limit' }, 429);

  const { code, token } = issueCode(em);
  const first = esc(safeFirst(name));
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

  const r = await sendEmail('send-code', {
    to: [em],
    subject: `${code} is your ${label} code`,
    html,
    text: `Your ${label} code is ${code}. It expires in 15 minutes.`,
  });
  if (!r.ok) return json({ error: 'We couldn’t send the email. Try again in a minute.', reason: r.reason }, 502);
  return json({ token });
};

export const config = {
  path: '/api/send-code',
  rateLimit: { windowLimit: 5, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};
