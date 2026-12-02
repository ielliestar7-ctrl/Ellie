// POST /api/save {state, base, force} — يحفظ المحتوى. يتطلب رمز جلسة صالحًا.
import { send, allow, readJson, fail } from '../lib/http.js';
import { backend, KEYS } from '../lib/store.js';
import { authed, pinSet } from '../lib/auth.js';
import { validateState } from '../lib/validate.js';

const LIMIT = 4 * 1024 * 1024; // حد Vercel لجسم الطلب ٤٫٥ ميغابايت

export default async function handler(req, res) {
  if (!allow(req, res, ['POST'])) return;
  const nostore = { 'Cache-Control': 'no-store' };
  try {
    const store = backend();
    if (!store || !pinSet()) return send(res, 503, { ok: false, error: 'not_configured' }, nostore);
    if (!authed(req)) return send(res, 401, { ok: false, error: 'unauthorized' }, nostore);

    const body = await readJson(req, LIMIT);
    const v = validateState(body && body.state);
    if (!v.ok) return send(res, 400, { ok: false, error: 'invalid_state', why: v.why }, nostore);

    const current = await store.getJson(KEYS.content);
    if (current && !body.force && Number(body.base || 0) !== Number(current.savedAt || 0)) {
      return send(res, 409, { ok: false, error: 'conflict', savedAt: current.savedAt }, nostore);
    }

    // نحتفظ بالنسخة السابقة قبل الاستبدال
    if (current) await store.putJson(KEYS.prev, current);

    const savedAt = Math.max(Date.now(), (current && current.savedAt ? current.savedAt + 1 : 0));
    await store.putJson(KEYS.content, { v: 1, savedAt, state: body.state });
    return send(res, 200, { ok: true, savedAt }, nostore);
  } catch (e) {
    return fail(res, e);
  }
}
