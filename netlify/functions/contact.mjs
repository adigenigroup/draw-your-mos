// POST /api/contact  ->  { ok: true }
// kind 'message'   { name, email, topic, message, 'join-list', src }   emails the team; reply goes to the sender
// kind 'subscribe' { name, email, interests[], role, src }             emails the team a new signup + sends a welcome note
// Both forms are also saved to Netlify Forms ("contact", "updates") by the page as a backup.
const json = (o, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json' } });
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const shell = (inner) => `<div style="font-family:Inter,Arial,sans-serif;max-width:620px;margin:auto;color:#151D21">
  <div style="background:#151D21;color:#C4AB70;padding:18px 22px;border-bottom:4px solid #C4AB70;font-weight:700;font-size:18px">Draw Your MOS™</div>
  <div style="padding:22px;background:#EDF0E9">${inner}</div>
  <p style="font-size:11px;color:#7b878b;padding:0 22px">Draw Your MOS is a publication of Adigeni LLC · Colonel of Cards · independent and unofficial<br>Neither the United States Marine Corps nor any other component of the Department of War has approved, endorsed, or authorized this service.</p></div>`;

export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405);
  const d = await req.json().catch(() => ({}));
  if (d['bot-field']) return json({ ok: true });
  const kind = d.kind === 'subscribe' ? 'subscribe' : 'message';
  const em = String(d.email || '').trim().toLowerCase();
  const name = String(d.name || '').trim().slice(0, 120);
  if (!EMAIL_RE.test(em) || em.length > 254) return json({ error: 'That email doesn’t look right. Use the format name@example.com.' }, 400);
  const msg = String(d.message || '').trim().slice(0, 5000);
  if (kind === 'message' && !msg) return json({ error: 'Write a message.' }, 400);
  const interests = (Array.isArray(d.interests) ? d.interests : [d.interests]).filter(Boolean).map((x) => String(x).slice(0, 60)).slice(0, 8);

  const key = process.env.RESEND_API_KEY;
  const team = (process.env.NOTIFY_EMAIL || '').split(',').map((s) => s.trim()).filter(Boolean);
  if (!key || !team.length) return json({ error: 'Email is not configured.' }, 503);
  const from = process.env.FROM_EMAIL || 'Draw Your MOS <report@drawyourmos.com>';
  const send = (body) => fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }).catch(() => null);

  if (kind === 'subscribe') {
    const role = String(d.role || '').slice(0, 60);
    const r = await send({
      from, to: team, reply_to: em,
      subject: `New updates signup: ${em}${interests.length ? ` (${interests.join(', ')})` : ''}`,
      html: shell(`<p style="margin:0 0 10px">Someone joined the Draw Your MOS updates list.</p>
        <p style="margin:0">Email: <b>${esc(em)}</b><br>First name: <b>${esc(name || '—')}</b><br>Role: <b>${esc(role || '—')}</b><br>Interests: <b>${esc(interests.join(', ') || '—')}</b><br>Source: ${esc(d.src)}<br>Joined: ${new Date().toISOString().slice(0, 10)}</p>`),
      text: `New updates signup\nEmail: ${em}\nName: ${name}\nRole: ${role}\nInterests: ${interests.join(', ')}\nSource: ${d.src || ''}`,
    });
    if (!r || !r.ok) return json({ error: 'Email failed.' }, 502);
    await send({
      from, to: [em], reply_to: team[0],
      subject: 'You’re on the Draw Your MOS updates list',
      html: shell(`<p style="margin:0 0 12px">${name ? `Hi ${esc(name.split(/\s+/)[0])},` : 'Hi,'}</p>
        <p style="margin:0 0 12px">Thanks for joining. We’ll send a short email when something changes${interests.length ? `: ${esc(interests.join(', ').toLowerCase())}` : ''}. Not often, and never spam.</p>
        <p style="margin:0 0 12px">While you’re here: <a href="https://drawyourmos.com/#assess" style="color:#477C80">take the Butter Bar Compass™</a>, or if you’re a captain or above, <a href="https://drawyourmos.com/share-your-story/?src=welcome_email" style="color:#477C80">build your mentor card</a>.</p>
        <p style="margin:0 0 12px">To unsubscribe, just reply to this email and say so.</p>
        <p style="margin:0">Tim Gick, the Colonel of Cards</p>`),
      text: `Thanks for joining the Draw Your MOS updates list. Reply to this email any time to unsubscribe.`,
    });
    return json({ ok: true });
  }

  const topic = String(d.topic || 'General question').slice(0, 80);
  const joined = d['join-list'] === 'yes';
  const r = await send({
    from, to: team, reply_to: em,
    subject: `Contact form: ${topic}${name ? ` (${name})` : ''}${joined ? ' + joined updates list' : ''}`,
    html: shell(`<p style="margin:0 0 10px">New message from the drawyourmos.com contact page. Reply to this email to answer them.</p>
      <p style="margin:0 0 10px"><b>${esc(name || 'No name given')}</b> · ${esc(em)}<br>Topic: <b>${esc(topic)}</b> · Updates list: <b>${joined ? 'yes, add them' : 'no'}</b> · Source: ${esc(d.src)}</p>
      <div style="background:#fff;border-left:4px solid #C4AB70;padding:14px 16px;white-space:pre-wrap">${esc(msg)}</div>`),
    text: `From: ${name || 'No name'} <${em}>\nTopic: ${topic}\nJoin updates list: ${joined ? 'yes' : 'no'}\n\n${msg}`,
  });
  if (!r || !r.ok) return json({ error: 'Email failed.' }, 502);
  return json({ ok: true });
};

export const config = {
  path: '/api/contact',
  rateLimit: { windowLimit: 5, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};
