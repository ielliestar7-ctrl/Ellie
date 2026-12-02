// الرمز السري يُحفظ في متغير بيئة على الخادم (ADMIN_PIN) ولا يوجد في ملفات الموقع.
// عند الدخول الصحيح يُصدر الخادم رمز جلسة موقّعًا (HMAC) صالحًا ١٢ ساعة.
import crypto from 'node:crypto';

const TTL_MS = 12 * 60 * 60 * 1000;

const sha = (s) => crypto.createHash('sha256').update(String(s)).digest();

/** يحوّل الأرقام العربية والفارسية إلى لاتينية، ويحذف المسافات. */
export function normPin(s) {
  return String(s == null ? '' : s)
    .replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    .replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
    .trim();
}

export const pinSet = () => !!normPin(process.env.ADMIN_PIN);

export function checkPin(input) {
  if (!pinSet()) return false;
  return crypto.timingSafeEqual(sha(normPin(input)), sha(normPin(process.env.ADMIN_PIN)));
}

function key() {
  // تغيير الرمز السري أو مفتاح التخزين يُبطل كل الجلسات القائمة
  return sha('hs-session-v1|' + normPin(process.env.ADMIN_PIN) + '|' + (process.env.SESSION_SECRET || process.env.BLOB_READ_WRITE_TOKEN || ''));
}

export function issue(now = Date.now()) {
  const exp = now + TTL_MS;
  const payload = Buffer.from(JSON.stringify({ exp, n: crypto.randomBytes(6).toString('hex') })).toString('base64url');
  const sig = crypto.createHmac('sha256', key()).update(payload).digest('base64url');
  return { token: payload + '.' + sig, exp };
}

export function verify(token, now = Date.now()) {
  if (!pinSet() || typeof token !== 'string') return false;
  const i = token.indexOf('.');
  if (i < 1) return false;
  const payload = token.slice(0, i);
  const sig = token.slice(i + 1);
  const good = crypto.createHmac('sha256', key()).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(good);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try {
    const p = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return typeof p.exp === 'number' && p.exp > now;
  } catch (e) {
    return false;
  }
}

export function authed(req) {
  const h = String(req.headers.authorization || '');
  return h.startsWith('Bearer ') && verify(h.slice(7).trim());
}
