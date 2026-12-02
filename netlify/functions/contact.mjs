// POST /api/contact  { name, email, topic, message, src, 'bot-field' }  ->  { ok: true }
// Emails the message to NOTIFY_EMAIL through Resend. Reply goes straight to the sender.
// The page also saves it to the Netlify form "contact" as a backup.
const json = (o, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json' } });
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405);
  const d = await req.json().catch(() => ({}));
  if (d['bot-field']) return json({ ok: true });
  const em = String(d.email || '').trim().toLowerCase();
  const msg = String(d.message || '').trim().slice(0, 5000);
  const name = String(d.name || '').trim().slice(0, 120);
  const topic = String(d.topic || 'General question').slice(0, 80);
  if (!EMAIL_RE.test(em) || em.length > 254) return json({ error: 'That email doesn’t look right. Use the format name@example.com.' }, 400);
  if (!msg) return json({ error: 'Write a message.' }, 400);

  const key = process.env.RESEND_API_KEY;
  const to = (process.env.NOTIFY_EMAIL || '').split(',').map((s) => s.trim()).filter(Boolean);
  if (!key || !to.length) return json({ error: 'Email is not configured.' }, 503);

  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: process.env.FROM_EMAIL || 'Draw Your MOS <report@drawyourmos.com>',
      to, reply_to: em,
      subject: `Contact form: ${topic}${name ? ` (${name})` : ''}`,
      html: `<div style="font-family:Inter,Arial,sans-serif;max-width:620px;color:#151D21">
        <p style="margin:0 0 10px">New message from the drawyourmos.com contact page. Reply to this email to answer them.</p>
        <p style="margin:0 0 10px"><b>${esc(name || 'No name given')}</b> · ${esc(em)}<br>Topic: <b>${esc(topic)}</b> · Source: ${esc(d.src)}</p>
        <div style="background:#EDF0E9;border-left:4px solid #C4AB70;padding:14px 16px;white-space:pre-wrap">${esc(msg)}</div></div>`,
      text: `From: ${name || 'No name'} <${em}>\nTopic: ${topic}\n\n${msg}`,
    }),
  }).catch(() => null);
  if (!r || !r.ok) return json({ error: 'Email failed.' }, 502);
  return json({ ok: true });
};

export const config = {
  path: '/api/contact',
  rateLimit: { windowLimit: 5, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};
