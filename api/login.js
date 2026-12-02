// POST /api/login {pin} — يتحقق من الرمز السري على الخادم ويُصدر رمز جلسة.
// قفل عام: ٨ محاولات خاطئة خلال ١٥ دقيقة يوقف الدخول ١٥ دقيقة (الرمز من ٤ أرقام فيحتاج حماية من التخمين).
import { send, allow, readJson, fail } from '../lib/http.js';
import { backend, KEYS } from '../lib/store.js';
import { checkPin, issue, pinSet } from '../lib/auth.js';

const WINDOW = 15 * 60 * 1000;
const MAX_FAILS = 8;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export default async function handler(req, res) {
  if (!allow(req, res, ['POST'])) return;
  try {
    const store = backend();
    if (!store || !pinSet()) return send(res, 503, { ok: false, error: 'not_configured' }, { 'Cache-Control': 'no-store' });

    const body = await readJson(req, 2048);
    const now = Date.now();
    const guard = (await store.getJson(KEYS.guard)) || { fails: 0, since: 0, until: 0 };

    if (guard.until && now < guard.until) {
      return send(res, 429, { ok: false, error: 'locked', retryAfter: Math.ceil((guard.until - now) / 1000) }, { 'Cache-Control': 'no-store' });
    }

    if (!checkPin(body && body.pin)) {
      const fresh = now - (guard.since || 0) > WINDOW;
      const fails = (fresh ? 0 : guard.fails || 0) + 1;
      const next = { fails, since: fresh ? now : guard.since, until: 0 };
      if (fails >= MAX_FAILS) {
        next.until = now + WINDOW;
        next.fails = 0;
      }
      await store.putJson(KEYS.guard, next);
      await sleep(600);
      return send(res, 401, { ok: false, error: 'bad_pin' }, { 'Cache-Control': 'no-store' });
    }

    if (guard.fails || guard.until) await store.putJson(KEYS.guard, { fails: 0, since: 0, until: 0 });
    const t = issue(now);
    return send(res, 200, { ok: true, token: t.token, exp: t.exp }, { 'Cache-Control': 'no-store' });
  } catch (e) {
    return fail(res, e);
  }
}
