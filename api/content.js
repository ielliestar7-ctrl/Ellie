// GET /api/content — يقرأ المحتوى المحفوظ. عام للجميع (الصفحة نفسها عامة).
import { send, allow } from '../lib/http.js';
import { backend, KEYS } from '../lib/store.js';
import { pinSet } from '../lib/auth.js';

export default async function handler(req, res) {
  if (!allow(req, res, ['GET', 'HEAD'])) return;
  const url = new URL(req.url, 'http://x');
  const fresh = url.searchParams.get('fresh') === '1';
  const store = backend();
  const configured = !!store && pinSet();

  let doc = null;
  let error = null;
  if (store) {
    try {
      doc = await store.getJson(KEYS.content);
    } catch (e) {
      console.error('[content] read failed', e && e.message);
      error = 'read_failed';
    }
  }

  const cache = fresh || error ? 'no-store' : 'public, max-age=0, s-maxage=10, stale-while-revalidate=30';
  send(
    res,
    200,
    {
      ok: true,
      configured,
      storage: !!store,
      pin: pinSet(),
      savedAt: (doc && doc.savedAt) || 0,
      state: (doc && doc.state) || null,
      error,
    },
    { 'Cache-Control': cache }
  );
}
