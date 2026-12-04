// POST /api/mentor-submit  { email, code, token, card }  ->  { ok: true }
// Checks the emailed code (same signed token as /api/send-code), then:
//  1. emails the mentor a confirmation with a copy of their card
//  2. emails the full card to NOTIFY_EMAIL, with JSON and CSV attachments for building cards later
import crypto from 'node:crypto';

const json = (o, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json' } });
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nl = (v) => esc(v).replace(/\n/g, '<br>');

// Field order and labels: one place, used for both emails, the CSV and the JSON.
const SECTIONS = [
  ['About you', [['name', 'Name'], ['email', 'Email'], ['rank', 'Rank'], ['years', 'Years of service'], ['status', 'Status'], ['primary-mos', 'Primary MOS'], ['persona', 'Persona'], ['other-mos', 'Other MOSs or tracks']]],
  ['First tour', [['first-billet', 'First billet'], ['billet-detail', 'Billet and who they worked for'], ['marines-led', 'Marines led'], ['typical-week', 'A typical week']]],
  ['Schools and duty stations', [['pipeline', 'School pipeline'], ['hardest-and-prep', 'Hardest part and how to prepare'], ['stations', 'Where they served']]],
  ['Stories', [['sea-story', 'Sea Story'], ['misconceptions', 'What people get wrong'], ['tbs-list', 'MOS on TBS list'], ['not-my-top-10', 'Not My Top 10'], ['who-thrives', 'Who thrives here'], ['think-twice', 'Who should think twice']]],
  ['Advice', [['stand-out', 'How to stand out'], ['wish-i-knew', 'Wish I had known'], ['ask-me-about', 'Questions to ask them']]],
  ['Mentoring and consent', [['milmentor', 'On MilMentor'], ['match-intro', 'Introductions'], ['credit', 'Card shows'], ['ok-to-follow-up', 'OK to follow up'], ['publish-consent', 'Publish consent'], ['opsec', 'OPSEC confirmation'], ['src', 'Source']]],
];
const KEYS = SECTIONS.flatMap(([, f]) => f.map(([k]) => k));
const LABEL = Object.fromEntries(SECTIONS.flatMap(([, f]) => f));

const clean = (raw, em) => {
  const c = {};
  for (const k of KEYS) {
    let v = raw?.[k];
    if (Array.isArray(v)) v = v.map((x) => String(x).slice(0, 60)).slice(0, 20).join('; ');
    c[k] = String(v ?? '').trim().slice(0, 4000);
  }
  c.email = em;
  return c;
};
const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
const b64 = (s) => Buffer.from(s, 'utf8').toString('base64');
const shell = (inner) => `<div style="font-family:Inter,Arial,sans-serif;max-width:620px;margin:auto;color:#151D21">
  <div style="background:#151D21;color:#C4AB70;padding:18px 22px;border-bottom:4px solid #C4AB70;font-weight:700;font-size:18px">Draw Your MOS™ · Mentor cards</div>
  <div style="padding:22px;background:#EDF0E9">${inner}</div>
  <p style="font-size:11px;color:#7b878b;padding:0 22px">Draw Your MOS · Colonel of Cards · Adigeni LLC · independent and unofficial<br>Neither the United States Marine Corps nor any other component of the Department of War has approved, endorsed, or authorized this service.</p></div>`;
const table = (c, { skip = [] } = {}) => SECTIONS.map(([title, f]) => {
  const rows = f.filter(([k]) => !skip.includes(k) && c[k]).map(([k, l]) =>
    `<tr><td style="padding:6px 10px;color:#4d5a60;vertical-align:top;width:34%">${l}</td><td style="padding:6px 10px">${nl(c[k])}</td></tr>`).join('');
  return rows ? `<h3 style="margin:18px 0 6px;font-size:15px;color:#477C80;text-transform:uppercase;letter-spacing:.05em">${title}</h3><table style="width:100%;border-collapse:collapse;background:#fff;border-radius:8px">${rows}</table>` : '';
}).join('');

const send = (key, body) => fetch('https://api.resend.com/emails', {
  method: 'POST',
  headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405);
  const { email, code, token, card } = await req.json().catch(() => ({}));
  const em = String(email || '').trim().toLowerCase();
  const cd = String(code || '').replace(/\D/g, '');
  const [expStr, sig] = String(token || '').split('.');
  const exp = Number(expStr);
  const key = process.env.RESEND_API_KEY;
  const secret = process.env.CODE_SECRET || (key && crypto.createHash('sha256').update('dym-code|' + key).digest('hex'));
  if (!secret || !key) return json({ error: 'Email confirmation is not configured yet.' }, 503);
  if (!em || cd.length !== 6 || !exp || !sig) return json({ error: 'Enter the 6 digits from the email.' }, 400);
  if (Date.now() > exp) return json({ error: 'That code has expired. Send a new one.' }, 400);
  const expect = crypto.createHmac('sha256', secret).update(`${em}|${cd}|${exp}`).digest('hex');
  const a = Buffer.from(expect, 'hex'), b = Buffer.from(sig, 'hex');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return json({ error: 'That code didn’t work. Check it, or resend a new one.' }, 400);

  const c = clean(card, em);
  const from = process.env.FROM_EMAIL || 'Draw Your MOS <report@drawyourmos.com>';
  const team = (process.env.NOTIFY_EMAIL || '').split(',').map((s) => s.trim()).filter(Boolean);
  const replyTo = team[0] || 'info@adigenigroup.com';
  const submitted = new Date().toISOString();
  const first = c.name.split(/\s+/)[0] || '';
  const mosCode = (c['primary-mos'].match(/^[0-9X]{4}/i) || ['MOS'])[0].toUpperCase();
  const title = [c.rank, c['primary-mos']].filter(Boolean).join(', ');
  const last = c.name.split(/\s+/).slice(-1)[0] || '';
  const greet = /^(1stLt|Capt|Maj|LtCol|Col)$/.test(c.rank) && last ? `${c.rank} ${last}` : (first ? `Hi ${first}` : 'Hi');

  // 1. Confirmation to the mentor, with a copy of their answers
  const intro = /^Yes/.test(c['match-intro']) ? 'When a lieutenant is weighing your field, we’ll make the introduction through MilMentor.'
    : /^Ask/.test(c['match-intro']) ? 'When a lieutenant is weighing your field, we’ll check with you before making an introduction through MilMentor.'
    : 'You chose story only, so we won’t send introductions. You can change that any time by replying to this email.';
  const mm = /^Yes/.test(c.milmentor) ? '' : `<li style="margin-bottom:8px"><b>Finish your MilMentor sign-up</b> at <a href="https://milmentor.com" style="color:#477C80">milmentor.com</a>. It’s free for the military community, and it’s where the introductions happen.</li>`;
  const mentorHtml = shell(`
    <p style="margin:0 0 12px">${esc(greet)},</p>
    <p style="margin:0 0 12px"><b>Your mentor card is in. Thank you.</b> A lieutenant picking a field with almost no inside view is going to read what you wrote.</p>
    <p style="margin:0 0 6px"><b>What happens next</b></p>
    <ol style="margin:0 0 14px;padding-left:20px">
      <li style="margin-bottom:8px"><b>We review it.</b> We read every card and edit for length, clarity and OPSEC before it goes up${c.credit === 'Persona plus my name' ? ', with your persona and your name' : ', under your MOS persona, not your name'}.</li>
      <li style="margin-bottom:8px"><b>Introductions.</b> ${intro}</li>
      ${mm}
      <li style="margin-bottom:8px"><b>Change or remove it any time.</b> Just reply to this email.</li>
    </ol>
    <p style="margin:0 0 6px"><b>Your answers</b></p>
    ${table(c, { skip: ['email', 'src', 'publish-consent', 'opsec'] })}
    <p style="margin:18px 0 0">Know another officer whose story a lieutenant needs to hear? Send them <a href="https://drawyourmos.com/share-your-story/?src=mentor_email" style="color:#477C80">drawyourmos.com/share-your-story</a>.</p>
    <p style="margin:12px 0 0">Semper Fidelis,<br>Tim Gick, the Colonel of Cards</p>`);
  const mentorRes = await send(key, {
    from, to: [em], reply_to: replyTo,
    subject: `Your ${mosCode} mentor card is in. Thank you.`,
    html: mentorHtml,
    text: `Your mentor card is in. Thank you. We review every card before it goes up. ${intro.replace(/’/g, "'")} Reply to this email to change or remove it.`,
  }).catch(() => null);

  // 2. Full card to the team, with JSON + CSV for building the published cards
  if (team.length) {
    const rec = { submitted, verified: true, ...c };
    const cols = ['submitted', 'verified', ...KEYS];
    const csv = cols.map(csvCell).join(',') + '\r\n' + cols.map((k) => csvCell(rec[k])).join(',') + '\r\n';
    const slug = `${mosCode}-${(c.name.split(/\s+/).slice(-1)[0] || 'mentor').replace(/[^a-z0-9]/gi, '').toLowerCase()}-${submitted.slice(0, 10)}`;
    await send(key, {
      from, to: team, reply_to: em,
      subject: `New verified mentor card: ${title || em}${/^Yes|^Ask/.test(c['match-intro']) ? ' (open to intros)' : ''}`,
      html: shell(`<p style="margin:0 0 10px">A mentor confirmed their email and sent a card. Reply to this email to reach them directly.</p>
        <p style="margin:0 0 10px"><b>${esc(c.name)}</b> · ${esc(em)} · ${esc(c.status)}<br>Intros: <b>${esc(c['match-intro'])}</b> · MilMentor: <b>${esc(c.milmentor)}</b> · Follow-up OK: <b>${esc(c['ok-to-follow-up'] || 'no')}</b></p>
        <p style="margin:0 0 10px;font-size:13px;color:#4d5a60">Attached: <b>${slug}.json</b> (the card data) and <b>${slug}.csv</b> (one row, same columns every time, so the files stack into one sheet). The same submission is also in Netlify Forms under <b>sea-story</b>, marked verified = yes.</p>
        ${table(c)}`),
      attachments: [
        { filename: `${slug}.json`, content: b64(JSON.stringify(rec, null, 2)) },
        { filename: `${slug}.csv`, content: b64(csv) },
      ],
    }).catch(() => {});
  }
  return json({ ok: true, emailed: !!(mentorRes && mentorRes.ok) });
};

export const config = {
  path: '/api/mentor-submit',
  rateLimit: { windowLimit: 10, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};
