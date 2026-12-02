// POST /api/upload — رفع صورة أو PDF أو فيديو (حتى ٤٫٣ ميغابايت). يتطلب رمز جلسة صالحًا.
// الجسم هو الملف نفسه، والنوع في Content-Type، والاسم في x-file-name (مُرمَّز بـ encodeURIComponent).
import { send, allow, readBody, fail } from '../lib/http.js';
import { backend } from '../lib/store.js';
import { authed, pinSet } from '../lib/auth.js';
import { UPLOAD_TYPES } from '../lib/validate.js';

const LIMIT = 4.3 * 1024 * 1024;

function safeName(raw, ext) {
  let n = '';
  try {
    n = decodeURIComponent(String(raw || ''));
  } catch (e) {
    n = '';
  }
  // أسماء ASCII فقط في المسار؛ الاسم الأصلي يبقى محفوظًا في بيانات الصفحة
  n = n.replace(/\.[^.]*$/, '').replace(/[^A-Za-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
  return (n || 'file') + '.' + ext;
}

export default async function handler(req, res) {
  if (!allow(req, res, ['POST'])) return;
  const nostore = { 'Cache-Control': 'no-store' };
  try {
    const store = backend();
    if (!store || !pinSet()) return send(res, 503, { ok: false, error: 'not_configured' }, nostore);
    if (!authed(req)) return send(res, 401, { ok: false, error: 'unauthorized' }, nostore);

    const type = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
    const ext = UPLOAD_TYPES[type];
    if (!ext) return send(res, 415, { ok: false, error: 'unsupported_type' }, nostore);

    const buf = await readBody(req, LIMIT);
    if (!buf.length) return send(res, 400, { ok: false, error: 'empty' }, nostore);

    const name = safeName(req.headers['x-file-name'], ext);
    const url = await store.putFile('uploads/' + name, buf, type);
    return send(res, 200, { ok: true, url, name, type, size: buf.length }, nostore);
  } catch (e) {
    return fail(res, e);
  }
}
