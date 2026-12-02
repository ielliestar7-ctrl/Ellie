// أدوات مشتركة للدوال: ردود JSON، قراءة الجسم، حدود الحجم.

export function send(res, status, obj, headers) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (headers) for (const k of Object.keys(headers)) res.setHeader(k, headers[k]);
  res.end(JSON.stringify(obj));
}

export function noStore(res) {
  res.setHeader('Cache-Control', 'no-store');
}

export function allow(req, res, methods) {
  if (methods.includes(req.method)) return true;
  res.setHeader('Allow', methods.join(', '));
  send(res, 405, { ok: false, error: 'method_not_allowed' }, { 'Cache-Control': 'no-store' });
  return false;
}

/** يقرأ جسم الطلب كاملًا ويرفض ما يتجاوز الحد. */
export async function readBody(req, limit) {
  // في بعض بيئات التشغيل يكون الجسم قد قُرئ مسبقًا
  if (req.readableEnded && req.body !== undefined) {
    if (Buffer.isBuffer(req.body)) return req.body;
    if (typeof req.body === 'string') return Buffer.from(req.body);
    return Buffer.from(JSON.stringify(req.body));
  }
  const declared = Number(req.headers['content-length'] || 0);
  if (declared > limit) {
    const e = new Error('too_large');
    e.status = 413;
    throw e;
  }
  const chunks = [];
  let size = 0;
  for await (const c of req) {
    size += c.length;
    if (size > limit) {
      const e = new Error('too_large');
      e.status = 413;
      throw e;
    }
    chunks.push(c);
  }
  return Buffer.concat(chunks);
}

export async function readJson(req, limit) {
  const buf = await readBody(req, limit);
  try {
    return JSON.parse(buf.toString('utf8') || 'null');
  } catch (e) {
    const err = new Error('bad_json');
    err.status = 400;
    throw err;
  }
}

export function fail(res, e) {
  const status = e && e.status ? e.status : 500;
  if (status >= 500) console.error('[api]', e && e.stack ? e.stack : e);
  send(res, status, { ok: false, error: (e && e.status && e.message) || 'server_error' }, { 'Cache-Control': 'no-store' });
}
