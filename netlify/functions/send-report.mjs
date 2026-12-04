// POST /api/send-report  { email, token, name, ace, pdf }  ->  { ok: true }
// Emails the user's Butter Bar Compass™ PDF (built in their browser) to the address they confirmed.
// The token comes from /api/verify-code (reportToken) and proves the address was verified.
import crypto from 'node:crypto';

const json = (o, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json' } });
const esc = (v) => String(v ?? '').slice(0, 120).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MAX_B64 = 5_500_000; // about 4 MB of PDF; keeps the request under Netlify's body limit

export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405);
  const key = process.env.RESEND_API_KEY;
  const secret = process.env.CODE_SECRET || (key && crypto.createHash('sha256').update('dym-code|' + key).digest('hex'));
  if (!key || !secret) return json({ error: 'Email delivery isn’t set up yet. Use Download instead.' }, 503);

  const { email, token, name, ace, pdf } = await req.json().catch(() => ({}));
  const em = String(email || '').trim().toLowerCase();
  const [expStr, sig] = String(token || '').split('.');
  const exp = Number(expStr);
  if (!em || !exp || !sig) return json({ error: 'Confirm your email again to have the report sent, or use Download.' }, 401);
  if (Date.now() > exp) return json({ error: 'Your confirmation has expired. Use Download, or retake the Compass to confirm again.' }, 401);
  const expect = crypto.createHmac('sha256', secret).update(`rpt|${em}|${exp}`).digest('hex');
  const a = Buffer.from(expect, 'hex'), b = Buffer.from(sig, 'hex');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return json({ error: 'We couldn’t confirm this email. Use Download instead.' }, 401);

  const data = String(pdf || '');
  if (!data || data.length > MAX_B64 || !/^[A-Za-z0-9+/=]+$/.test(data.slice(0, 2000))) return json({ error: 'The PDF was too large to email. Use Download instead.' }, 413);
  if (!Buffer.from(data.slice(0, 12), 'base64').toString('latin1').startsWith('%PDF')) return json({ error: 'That file isn’t a PDF.' }, 400);

  const hi = name ? `Hi ${esc(name)},` : 'Hi,';
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: process.env.FROM_EMAIL || 'Draw Your MOS <report@drawyourmos.com>',
      to: [em],
      reply_to: process.env.NOTIFY_EMAIL ? process.env.NOTIFY_EMAIL.split(',')[0].trim() : undefined,
      subject: 'Your Butter Bar Compass™ career pathway report',
      html: `<div style="font-family:Arial,Helvetica,sans-serif;color:#151D21;max-width:560px">
<p>${hi}</p>
<p>Your Butter Bar Compass™ career pathway report is attached as a PDF${ace ? `. Your Ace: <b>${esc(ace)}</b>` : ''}.</p>
<p>Bring the worksheet on page 5 to your SPC, and use page 6 to line up a mentor.</p>
<p><a href="https://drawyourmos.com/#mentor" style="color:#477C80">Find a mentor</a> · <a href="https://drawyourmos.com/#tracker" style="color:#477C80">Track your path</a></p>
<p style="color:#52636A;font-size:12px">Draw Your MOS is an independent, unofficial self-reflection aid, not an assignment prediction. Neither the United States Marine Corps nor any other component of the Department of War has approved, endorsed, or authorized this service. You're getting this because you asked for your report at drawyourmos.com.</p>
</div>`,
      attachments: [{ filename: 'Butter-Bar-Compass-Report.pdf', content: data }],
    }),
  }).catch(() => null);
  if (!r || !r.ok) return json({ error: 'The email service didn’t accept the message. Use Download instead.' }, 502);
  return json({ ok: true });
};

export const config = {
  path: '/api/send-report',
  rateLimit: { windowLimit: 5, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};
