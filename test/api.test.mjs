// اختبارات الباك اند: تعمل محليًا بمخزن على القرص بدل Vercel Blob.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { start } from '../dev-server.mjs';

const dir = mkdtempSync(path.join(tmpdir(), 'hs-test-'));
process.env.LOCAL_STORE_DIR = dir;
process.env.ADMIN_PIN = '1111';
delete process.env.BLOB_READ_WRITE_TOKEN;

const server = await start(0);
const base = 'http://127.0.0.1:' + server.address().port;
test.after(() => {
  server.close();
  rmSync(dir, { recursive: true, force: true });
});

const J = async (p, o = {}) => {
  const r = await fetch(base + p, o);
  let b = null;
  try {
    b = await r.json();
  } catch (e) {}
  return { s: r.status, b, h: r.headers };
};
const post = (p, body, tok, extra) =>
  J(p, {
    method: 'POST',
    headers: Object.assign({ 'content-type': 'application/json' }, tok ? { authorization: 'Bearer ' + tok } : {}, extra || {}),
    body: JSON.stringify(body),
  });

const goodState = (txt = 'مرحبا') => ({
  theme: { primary: '#4F7F78' },
  hero: { img: 'pose_smile' },
  footer: { note: 'x' },
  sems: [{ id: 's1', tabs: [{ id: 't1', blocks: [{ id: 'b1', t: 'p', html: txt }] }] }],
  media: {},
});

let token;

test('content: يعمل قبل أي حفظ ويبيّن أن الخادم مهيأ', async () => {
  const r = await J('/api/content');
  assert.equal(r.s, 200);
  assert.equal(r.b.ok, true);
  assert.equal(r.b.configured, true);
  assert.equal(r.b.savedAt, 0);
  assert.equal(r.b.state, null);
});

test('login: رمز خاطئ يُرفض', async () => {
  const r = await post('/api/login', { pin: '0000' });
  assert.equal(r.s, 401);
  assert.equal(r.b.error, 'bad_pin');
});

test('login: رمز صحيح (بأرقام عربية) يعطي رمز جلسة', async () => {
  const r = await post('/api/login', { pin: '١١١١' });
  assert.equal(r.s, 200);
  assert.ok(r.b.token.includes('.'));
  assert.ok(r.b.exp > Date.now());
  token = r.b.token;
});

test('save: بلا رمز جلسة أو برمز مزوّر يُرفض', async () => {
  assert.equal((await post('/api/save', { state: goodState(), base: 0 })).s, 401);
  assert.equal((await post('/api/save', { state: goodState(), base: 0 }, token.slice(0, -3) + 'abc')).s, 401);
  const [p] = token.split('.');
  const forged = Buffer.from(JSON.stringify({ exp: Date.now() + 1e9 })).toString('base64url') + '.' + token.split('.')[1];
  assert.notEqual(p, forged.split('.')[0]);
  assert.equal((await post('/api/save', { state: goodState(), base: 0 }, forged)).s, 401);
});

test('save: حفظ صحيح ثم قراءته', async () => {
  const r = await post('/api/save', { state: goodState('نص أول'), base: 0 }, token);
  assert.equal(r.s, 200);
  assert.ok(r.b.savedAt > 0);
  const c = await J('/api/content');
  assert.equal(c.b.savedAt, r.b.savedAt);
  assert.equal(c.b.state.sems[0].tabs[0].blocks[0].html, 'نص أول');
  assert.match(c.h.get('cache-control'), /s-maxage=10/);
  const f = await J('/api/content?fresh=1');
  assert.equal(f.h.get('cache-control'), 'no-store');
});

test('save: تعارض إذا كانت النسخة الأساس قديمة، ويمكن الفرض', async () => {
  const cur = (await J('/api/content')).b.savedAt;
  const stale = await post('/api/save', { state: goodState('قديم'), base: cur - 5 }, token);
  assert.equal(stale.s, 409);
  assert.equal(stale.b.error, 'conflict');
  const ok = await post('/api/save', { state: goodState('نص ثانٍ'), base: cur }, token);
  assert.equal(ok.s, 200);
  assert.ok(ok.b.savedAt > cur);
  const forced = await post('/api/save', { state: goodState('نص ثالث'), base: 1, force: true }, token);
  assert.equal(forced.s, 200);
  assert.equal((await J('/api/content')).b.state.sems[0].tabs[0].blocks[0].html, 'نص ثالث');
});

test('save: يحتفظ بالنسخة السابقة', async () => {
  const { readFileSync } = await import('node:fs');
  const prev = JSON.parse(readFileSync(path.join(dir, 'site/content.prev.json'), 'utf8'));
  assert.equal(prev.state.sems[0].tabs[0].blocks[0].html, 'نص ثانٍ');
});

test('save: يرفض الروابط الخطرة والمفاتيح الغريبة والألوان غير الصالحة', async () => {
  const cur = (await J('/api/content')).b.savedAt;
  const withUrl = goodState();
  withUrl.sems[0].tabs[0].blocks.push({ id: 'b2', t: 'file', url: 'javascript:alert(1)' });
  assert.equal((await post('/api/save', { state: withUrl, base: cur }, token)).b.why, 'url');

  const withMedia = goodState();
  withMedia.media = { m1: { k: 'pdf', src: 'javascript:alert(1)', name: 'x' } };
  assert.equal((await post('/api/save', { state: withMedia, base: cur }, token)).b.why, 'media_src');

  const withData = goodState();
  withData.media = { m1: { k: 'img', src: 'data:text/html;base64,AAAA' } };
  assert.equal((await post('/api/save', { state: withData, base: cur }, token)).b.why, 'media_src');

  const extra = goodState();
  extra.evil = 1;
  assert.equal((await post('/api/save', { state: extra, base: cur }, token)).b.why, 'key_evil');

  const theme = goodState();
  theme.theme.primary = 'red;background:url(x)';
  assert.equal((await post('/api/save', { state: theme, base: cur }, token)).b.why, 'theme_primary');

  const ok = goodState();
  ok.media = { m1: { k: 'img', src: 'https://abc.public.blob.vercel-storage.com/x.webp', name: 'x.webp' } };
  ok.sems[0].tabs[0].blocks.push({ id: 'b3', t: 'vid', url: 'https://youtu.be/x' }, { id: 'b4', t: 'vid', url: '' });
  assert.equal((await post('/api/save', { state: ok, base: cur }, token)).s, 200);
});

test('save: حد الحجم', async () => {
  const cur = (await J('/api/content')).b.savedAt;
  const big = goodState('x'.repeat(4.2 * 1024 * 1024));
  const r = await post('/api/save', { state: big, base: cur }, token);
  assert.equal(r.s, 413);
});

test('upload: يتطلب جلسة، ويقبل الأنواع المسموحة فقط، ويحدّ الحجم', async () => {
  const up = (tok, type, body, name = 'صورة جميلة.png') =>
    J('/api/upload', {
      method: 'POST',
      headers: Object.assign({ 'content-type': type, 'x-file-name': encodeURIComponent(name) }, tok ? { authorization: 'Bearer ' + tok } : {}),
      body,
    });
  assert.equal((await up(null, 'image/png', Buffer.from('abc'))).s, 401);
  assert.equal((await up(token, 'text/html', Buffer.from('<script>'))).s, 415);
  const ok = await up(token, 'image/png', Buffer.from('PNGDATA'));
  assert.equal(ok.s, 200);
  assert.equal(ok.b.size, 7);
  assert.match(ok.b.url, /uploads\/file-[a-z0-9]+\.png/);
  const named = await up(token, 'application/pdf', Buffer.from('%PDF'), 'Report 2026 (final).pdf');
  assert.match(named.b.url, /uploads\/Report-2026-final-[a-z0-9]+\.pdf/);
  assert.equal((await up(token, 'image/png', Buffer.alloc(0))).s, 400);
  const big = await up(token, 'video/mp4', Buffer.alloc(4.5 * 1024 * 1024), 'v.mp4');
  assert.equal(big.s, 413);
});

test('login: قفل بعد ٨ محاولات خاطئة', async () => {
  // تنظيف حالة الحماية من محاولة الدخول الأولى الخاطئة
  const { rmSync: rm } = await import('node:fs');
  rm(path.join(dir, 'site/login-guard.json'), { force: true });
  let last;
  for (let i = 0; i < 8; i++) last = await post('/api/login', { pin: '9' + i });
  assert.equal(last.s, 401);
  const locked = await post('/api/login', { pin: '1111' });
  assert.equal(locked.s, 429);
  assert.equal(locked.b.error, 'locked');
  assert.ok(locked.b.retryAfter > 800);
});

test('الخادم غير مهيأ: لا رمز سري → login وsave يعيدان 503 وcontent يبيّن ذلك', async () => {
  const keep = process.env.ADMIN_PIN;
  delete process.env.ADMIN_PIN;
  try {
    assert.equal((await post('/api/login', { pin: '1111' })).s, 503);
    assert.equal((await post('/api/save', { state: goodState(), base: 0 }, token)).s, 503);
    const c = await J('/api/content');
    assert.equal(c.b.configured, false);
    assert.equal(c.b.storage, true);
  } finally {
    process.env.ADMIN_PIN = keep;
  }
});

test('أساليب غير مسموحة', async () => {
  assert.equal((await J('/api/save')).s, 405);
  assert.equal((await J('/api/login')).s, 405);
  assert.equal((await post('/api/content', {})).s, 405);
});
