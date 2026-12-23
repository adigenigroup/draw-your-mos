// POST /api/contact  ->  { ok: true }
// kind 'message'   { name, email, topic, message, 'join-list', src }   emails the team; reply goes to the sender
// kind 'subscribe' { name, email, interests[], role, src }             emails that address a confirm link, nothing else
// kind 'confirm'   { token }                                           the person confirmed: emails the team + a welcome note
// Nobody is added, and the team isn't told, until the owner of the address presses Confirm on /contact/.
import { json, readBody, validEmail, getSecret, allowSend, sealSignup, openSignup, markJoined, safeFirst, esc, TEAM, sendEmail } from '../lib/guard.mjs';

// Confirm links go to the live site, or to the same deploy preview when testing one.
const siteOrigin = (req) => {
  const h = new URL(req.url).hostname;
  return /^deploy-preview-\d+--drawyourmos\.netlify\.app$/.test(h) ? `https://${h}` : 'https://drawyourmos.com';
};
const shell = (inner) => `<div style="font-family:Inter,Arial,sans-serif;max-width:620px;margin:auto;color:#151D21">
  <div style="background:#151D21;color:#C4AB70;padding:18px 22px;border-bottom:4px solid #C4AB70;font-weight:700;font-size:18px">Draw Your MOS™</div>
  <div style="padding:22px;background:#EDF0E9">${inner}</div>
  <p style="font-size:11px;color:#7b878b;padding:0 22px">Draw Your MOS is a publication of Adigeni LLC · Colonel of Cards · independent and unofficial<br>Neither the United States Marine Corps nor any other component of the Department of War has approved, endorsed, or authorized this service.</p></div>`;

export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405);
  const d = await readBody(req);
  if (d['bot-field']) return json({ ok: true });
  const team = TEAM();
  if (!process.env.RESEND_API_KEY || !getSecret() || !team.length) return json({ error: 'Email is not configured.' }, 503);

  if (d.kind === 'confirm') {
    const s = openSignup(d.token);
    if (!s) return json({ error: 'That link has expired or isn’t complete. Sign up again below and we’ll send a new one.' }, 400);
    const signup = { name: s.name, email: s.email, role: s.role, interests: s.interests, src: s.src };
    const list = s.interests.join(', ');
    if ((await markJoined(s.email)) === 'again') return json({ ok: true, again: true });
    const r = await sendEmail('contact: signup', {
      to: team, reply_to: s.email,
      subject: `New updates signup: ${s.email}${list ? ` (${list})` : ''}`,
      html: shell(`<p style="margin:0 0 10px">Someone confirmed their email and joined the Draw Your MOS updates list.</p>
        <p style="margin:0">Email: <b>${esc(s.email)}</b><br>First name: <b>${esc(s.name || '—')}</b><br>Role: <b>${esc(s.role || '—')}</b><br>Interests: <b>${esc(list || '—')}</b><br>Source: ${esc(s.src)}<br>Joined: ${new Date().toISOString().slice(0, 10)}</p>`),
      text: `New updates signup (confirmed)\nEmail: ${s.email}\nName: ${s.name}\nRole: ${s.role}\nInterests: ${list}\nSource: ${s.src}`,
    });
    const first = safeFirst(s.name);
    await sendEmail('contact: welcome', {
      to: [s.email], reply_to: team[0],
      subject: 'You’re on the Draw Your MOS updates list',
      html: shell(`<p style="margin:0 0 12px">${first ? `Hi ${esc(first)},` : 'Hi,'}</p>
        <p style="margin:0 0 12px">Thanks for joining. We’ll send a short email when something changes. Not often, and never spam.</p>
        <p style="margin:0 0 12px">While you’re here: take the <a href="https://drawyourmos.com/#assess" style="color:#477C80">Butter Bar Compass™</a>, or if you’re a field grade officer, <a href="https://drawyourmos.com/share-your-story/?src=welcome_email" style="color:#477C80">build your mentor card</a>.</p>
        <p style="margin:0 0 12px">To unsubscribe, just reply to this email and say so.</p>
        <p style="margin:0">Timothy Gick, the Colonel of Cards</p>`),
      text: 'Thanks for joining the Draw Your MOS updates list. Reply to this email any time to unsubscribe.',
    });
    // The page saves the signup to Netlify Forms too, so it isn't lost if the team email failed.
    return json({ ok: true, signup, emailed: r.ok });
  }

  const em = String(d.email || '').trim().toLowerCase();
  const name = String(d.name || '').trim().slice(0, 120);
  const src = String(d.src || '').slice(0, 120);
  if (!validEmail(em)) return json({ error: 'That email doesn’t look right. Use the format name@example.com.' }, 400);

  if (d.kind === 'subscribe') {
    const interests = (Array.isArray(d.interests) ? d.interests : [d.interests]).filter(Boolean).map((x) => String(x).slice(0, 60)).slice(0, 8);
    if (!(await allowSend(em, 'confirm'))) return json({ error: 'We’ve already sent that address a confirmation link. Check the inbox and spam folder.' }, 429);
    const link = `${siteOrigin(req)}/contact/#confirm=${sealSignup({ name, email: em, role: String(d.role || '').slice(0, 60), interests, src })}`;
    // No visitor-typed text in this email: the address hasn't been confirmed yet.
    const r = await sendEmail('contact: confirm', {
      to: [em], reply_to: team[0],
      subject: 'Confirm your Draw Your MOS updates signup',
      html: shell(`<p style="margin:0 0 14px">Someone asked for Draw Your MOS updates at this address. If that was you, confirm it here:</p>
        <p style="margin:0 0 16px"><a href="${link}" style="display:inline-block;background:#C4AB70;color:#151D21;font-weight:700;padding:12px 20px;border-radius:8px;text-decoration:none">Confirm my signup</a></p>
        <p style="margin:0;font-size:13px;color:#4d5a60">The link works for 7 days. If you didn’t ask for this, ignore this email and you won’t hear from us again.</p>`),
      text: `Someone asked for Draw Your MOS updates at this address. If that was you, confirm here (works for 7 days):\n${link}\n\nIf you didn't ask for this, ignore this email.`,
    });
    if (!r.ok) return json({ error: 'Email failed.' }, 502);
    return json({ ok: true, confirm: true });
  }

  const msg = String(d.message || '').trim().slice(0, 5000);
  if (!msg) return json({ error: 'Write a message.' }, 400);
  const topic = String(d.topic || 'General question').replace(/\s+/g, ' ').slice(0, 80);
  const joined = d['join-list'] === 'yes';
  const r = await sendEmail('contact: message', {
    to: team, reply_to: em,
    subject: `Contact form: ${topic}${name ? ` (${name})` : ''}${joined ? ' + joined updates list' : ''}`,
    html: shell(`<p style="margin:0 0 10px">New message from the drawyourmos.com contact page. Reply to this email to answer them.</p>
      <p style="margin:0 0 10px"><b>${esc(name || 'No name given')}</b> · ${esc(em)}<br>Topic: <b>${esc(topic)}</b> · Updates list: <b>${joined ? 'yes, add them' : 'no'}</b> · Source: ${esc(src)}</p>
      <div style="background:#fff;border-left:4px solid #C4AB70;padding:14px 16px;white-space:pre-wrap">${esc(msg)}</div>`),
    text: `From: ${name || 'No name'} <${em}>\nTopic: ${topic}\nJoin updates list: ${joined ? 'yes' : 'no'}\n\n${msg}`,
  });
  if (!r.ok) return json({ error: 'Email failed.' }, 502);
  return json({ ok: true });
};

export const config = {
  path: '/api/contact',
  rateLimit: { windowLimit: 5, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};
