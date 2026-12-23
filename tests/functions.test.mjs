import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { _setStore, csvCell, safeFirst } from '../netlify/lib/guard.mjs';

process.env.RESEND_API_KEY = 'test';
process.env.NOTIFY_EMAIL = 'team@example.com';
const fn = async (n) => (await import(`../netlify/functions/${n}.mjs`)).default;
const [send, verify, mentor, contact] = await Promise.all(['send-code', 'verify-code', 'mentor-submit', 'contact'].map(fn));
const all = { send, verify, mentor, contact };

let mail;
const nativeFetch = globalThis.fetch;
globalThis.fetch = async (_u, o) => { mail.push(JSON.parse(o.body)); return new Response('{}'); };
const memory = () => {
  const m = new Map(); let v = 0;
  return {
    m,
    async getWithMetadata(k) { const e = m.get(k); return e ? { data: JSON.parse(e.s), etag: e.etag } : null; },
    async set(k, s, c) {
      const e = m.get(k);
      if (c.onlyIfNew ? e : e?.etag !== c.onlyIfMatch) return { modified: false };
      m.set(k, { s, etag: String(++v) });
      return { modified: true };
    },
  };
};
let store;
beforeEach(() => { mail = []; store = memory(); _setStore(store); });
const raw = async (h, body) => { const r = await h(new Request('https://drawyourmos.com/api/x', { method: 'POST', body })); return { status: r.status, ...(await r.json()) }; };
const call = (h, o) => raw(h, JSON.stringify(o));
const getCode = async (email) => { const r = await call(send, { email }); return { email, token: r.token, code: mail.at(-1).text.match(/\d{6}/)[0] }; };
const wrong = (c) => (c === '111111' ? '222222' : '111111');

test('empty, null and malformed bodies are refused, not crashed', async () => {
  for (const [n, h] of Object.entries(all)) for (const b of ['null', '', '{x', '[]', '5', '"a"']) assert.equal((await raw(h, b)).status, 400, `${n} ${b}`);
});
test('a code works once', async () => {
  const c = await getCode('a@example.com'); mail = [];
  assert.equal((await call(verify, c)).status, 200);
  assert.equal((await call(verify, c)).status, 400);
  assert.equal((await call(mentor, { ...c, card: { rank: 'Maj' } })).status, 400);
  assert.equal(mail.length, 1);
});
test('a code works once even when tried in parallel', async () => {
  const c = await getCode('a@example.com');
  const r = await Promise.all(Array.from({ length: 8 }, () => call(verify, c)));
  assert.equal(r.filter((x) => x.status === 200).length, 1);
});
test('a code locks after six wrong tries', async () => {
  const c = await getCode('a@example.com');
  for (let i = 0; i < 6; i++) assert.equal((await call(verify, { ...c, code: wrong(c.code) })).status, 400);
  assert.equal((await call(verify, c)).status, 429);
});
test('a typo first, then the right code, still works', async () => {
  const c = await getCode('a@example.com');
  await call(verify, { ...c, code: wrong(c.code) });
  assert.equal((await call(verify, c)).status, 200);
});
test('codes are tied to the address, and forged tokens store nothing', async () => {
  const c = await getCode('a@example.com'); const before = store.m.size;
  assert.equal((await call(verify, { ...c, email: 'b@example.com' })).status, 400);
  assert.equal((await call(verify, { ...c, token: `${Date.now() + 9e5}.${'a'.repeat(64)}.${'b'.repeat(64)}` })).status, 400);
  assert.equal(store.m.size, before);
});
test('one address gets at most five codes in 15 minutes', async () => {
  const r = [];
  for (let i = 0; i < 7; i++) r.push((await call(send, { email: 'a@example.com' })).status);
  assert.deepEqual(r, [200, 200, 200, 200, 200, 429, 429]);
  assert.equal((await call(send, { email: 'b@example.com' })).status, 200);
});
test('stored records hold no email address', async () => {
  await getCode('a@example.com');
  assert.doesNotMatch(JSON.stringify([...store.m]), /example/);
});
test('storage outage does not lock people out', async () => {
  _setStore({ getWithMetadata: async () => { throw new Error('down'); } });
  const c = await getCode('a@example.com');
  assert.equal((await call(verify, { ...c, code: wrong(c.code) })).status, 400);
  assert.equal((await call(verify, c)).status, 200);
});
test('greetings drop links and keep real names', () => {
  for (const n of ['www.evil.example/x', 'evil.com', 'http://a.b', '555-1234', '<b>']) assert.equal(safeFirst(n), '');
  for (const n of ['Tim', "D'Angelo", 'José', 'Anne-Marie']) assert.equal(safeFirst(n), n);
});
test('signup only emails the address a confirm link, with no visitor text', async () => {
  const r = await call(contact, { kind: 'subscribe', email: 'v@example.com', name: 'www.evil.example', interests: ['spam text'] });
  assert.equal(r.status, 200);
  assert.equal(mail.length, 1);
  assert.deepEqual(mail[0].to, ['v@example.com']);
  assert.doesNotMatch(JSON.stringify(mail[0]), /evil|spam text/);
});
test('confirming adds the person once', async () => {
  await call(contact, { kind: 'subscribe', email: 'v@example.com', name: 'Val', interests: ['Mentor program'] });
  const token = mail[0].text.match(/#confirm=([\w-]+)/)[1]; mail = [];
  const r = await call(contact, { kind: 'confirm', token });
  assert.equal(r.signup.email, 'v@example.com');
  assert.deepEqual(mail.map((m) => m.to[0]), ['team@example.com', 'v@example.com']);
  assert.equal((await call(contact, { kind: 'confirm', token })).again, true);
  assert.equal(mail.length, 2);
  assert.equal((await call(contact, { kind: 'confirm', token: token.slice(0, -3) + 'AAA' })).status, 400);
});
test('one address gets at most two confirm links an hour', async () => {
  const r = [];
  for (let i = 0; i < 3; i++) r.push((await call(contact, { kind: 'subscribe', email: 'v@example.com' })).status);
  assert.deepEqual(r, [200, 200, 429]);
});
test('spreadsheet cells never start a formula', () => {
  for (const v of ['=1+1', '+1', '-1', '@x', ' =1', '\t=1']) assert.match(csvCell(v), /^"'/);
  assert.equal(csvCell('He said "hi"'), '"He said ""hi"""');
});
test('mentor card: CSV is neutralised, HTML escaped, both emails sent', async () => {
  const c = await getCode('m@example.com'); mail = [];
  const r = await call(mentor, { ...c, card: { name: '=HYPERLINK("http://x")', rank: 'Maj', 'primary-mos': '0302 Infantry', 'sea-story': '<img src=x onerror=alert(1)>' } });
  assert.equal(r.status, 200);
  assert.equal(mail.length, 2);
  assert.doesNotMatch(mail[0].html + mail[1].html, /<img/);
  assert.match(Buffer.from(mail[1].attachments[1].content, 'base64').toString(), /"'=HYPERLINK/);
});
test('mentor cards take major and above only, and a refusal keeps the code', async () => {
  const c = await getCode('m@example.com');
  for (const rank of ['Capt', '1stLt', 'Other', '', undefined]) assert.equal((await call(mentor, { ...c, card: { rank } })).status, 400);
  assert.equal((await call(mentor, { ...c, card: { rank: 'LtCol' } })).status, 200);
});
test('contact message reaches the team', async () => {
  assert.equal((await call(contact, { kind: 'message', email: 'a@example.com', message: 'Hello' })).status, 200);
  assert.deepEqual(mail[0].to, ['team@example.com']);
});
test('the real storage library enforces the version check over HTTP', async () => {
  const m = new Map(); let v = 0;
  const realFetch = globalThis.fetch;
  const srv = http.createServer(async (q, s) => {
    let b = ''; for await (const c of q) b += c;
    const e = m.get(q.url);
    if (q.method === 'GET') { s.writeHead(e ? 200 : 404, e ? { etag: e.etag } : {}); return s.end(e?.b); }
    if ((q.headers['if-none-match'] === '*' && e) || (q.headers['if-match'] && q.headers['if-match'] !== e?.etag)) { s.writeHead(412); return s.end(); }
    m.set(q.url, { b, etag: `"${++v}"` }); s.writeHead(200, { etag: `"${v}"` }); s.end();
  });
  await new Promise((r) => srv.listen(0, r));
  const url = `http://localhost:${srv.address().port}`;
  process.env.NETLIFY_BLOBS_CONTEXT = Buffer.from(JSON.stringify({ edgeURL: url, uncachedEdgeURL: url, siteID: 's', token: 't' })).toString('base64');
  globalThis.fetch = (u, o) => (String(u).startsWith(url) ? nativeFetch(u, o) : realFetch(u, o));
  _setStore(null);
  try {
    const c = await getCode('a@example.com');
    const r = await Promise.all(Array.from({ length: 4 }, () => call(verify, c)));
    assert.equal(r.filter((x) => x.status === 200).length, 1);
    const sends = await Promise.all(Array.from({ length: 6 }, () => call(send, { email: 'a@example.com' })));
    assert.ok(sends.filter((x) => x.status === 200).length <= 4);
    assert.equal((await call(send, { email: 'c@example.com' })).status, 200);
  } finally { globalThis.fetch = realFetch; srv.closeAllConnections(); srv.close(); }
});
