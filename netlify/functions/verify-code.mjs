// POST /api/verify-code  { email, code, token, lead }  ->  { ok: true }
// Checks the code (each one works once, with 6 wrong tries allowed), then emails the verified lead to NOTIFY_EMAIL.
import { json, readBody, getSecret, redeemCode, esc, TEAM, sendEmail } from '../lib/guard.mjs';

export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405);
  const { email, code, token, lead } = await readBody(req);
  const em = String(email || '').trim().toLowerCase();
  if (!getSecret()) return json({ error: 'Email confirmation is not configured yet.' }, 503);
  const bad = await redeemCode(em, code, token);
  if (bad) return json({ error: bad.error }, bad.status);

  // Notify the team (optional but recommended)
  const to = TEAM();
  if (process.env.RESEND_API_KEY && to.length) {
    const L = lead && typeof lead === 'object' ? lead : {};
    const rows = [['Email', em], ['First name', L['first-name']], ['Stage', L.stage], ['Standing', L.standing], ['Contract', L.contract], ['Top five', L.hand], ['Report consent', L.consent], ['Marketing opt-in', L.marketing || 'no']]
      .map(([k, v]) => `<tr><td style="padding:4px 10px;color:#4d5a60">${k}</td><td style="padding:4px 10px"><b>${esc(v, 300)}</b></td></tr>`).join('');
    await sendEmail('verify-code', {
      to,
      subject: `New verified Draw Your MOS signup: ${em}${L.marketing === 'yes' ? ' (opted in to updates)' : ''}`,
      html: `<p>A user verified their email and unlocked their Butter Bar Compass™ report.</p><table>${rows}</table>`,
    });
  }
  return json({ ok: true });
};

export const config = {
  path: '/api/verify-code',
  rateLimit: { windowLimit: 10, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};
