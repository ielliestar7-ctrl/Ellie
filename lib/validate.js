// فحص بنية المحتوى قبل حفظه: يمنع الروابط الخطرة ويحدّ الحجم.
const HEX = /^#[0-9a-fA-F]{3,8}$/;
const HTTP = /^https?:\/\/[^\s]+$/i;
const MEDIA_KINDS = new Set(['img', 'pdf', 'vid']);

export function validateState(st) {
  const bad = (why) => ({ ok: false, why });
  if (!st || typeof st !== 'object' || Array.isArray(st)) return bad('state');
  for (const k of Object.keys(st)) {
    if (!['theme', 'hero', 'footer', 'sems', 'media'].includes(k)) return bad('key_' + k);
  }
  if (!Array.isArray(st.sems) || st.sems.length < 1 || st.sems.length > 6) return bad('sems');
  for (const s of st.sems) {
    if (!s || typeof s !== 'object' || !Array.isArray(s.tabs)) return bad('tabs');
  }
  if (!st.theme || typeof st.theme !== 'object') return bad('theme');
  for (const k of Object.keys(st.theme)) {
    if (typeof st.theme[k] !== 'string' || !HEX.test(st.theme[k])) return bad('theme_' + k);
  }
  if (!st.hero || typeof st.hero !== 'object') return bad('hero');
  if (st.footer != null && typeof st.footer !== 'object') return bad('footer');

  const media = st.media || {};
  if (typeof media !== 'object' || Array.isArray(media)) return bad('media');
  for (const id of Object.keys(media)) {
    const m = media[id];
    if (!m || typeof m !== 'object' || !MEDIA_KINDS.has(m.k)) return bad('media_kind');
    if (typeof m.src !== 'string' || m.src.length > 2000 || !/^https:\/\//i.test(m.src) || /\s/.test(m.src)) return bad('media_src');
    if (m.name != null && (typeof m.name !== 'string' || m.name.length > 300)) return bad('media_name');
  }

  // أي حقل اسمه url يجب أن يكون فارغًا أو رابط http(s)
  let nodes = 0;
  let badUrl = false;
  (function walk(v, depth) {
    if (badUrl || depth > 40) {
      if (depth > 40) badUrl = true;
      return;
    }
    if (++nodes > 200000) {
      badUrl = true;
      return;
    }
    if (Array.isArray(v)) {
      for (const x of v) walk(x, depth + 1);
    } else if (v && typeof v === 'object') {
      for (const k of Object.keys(v)) {
        if (k === 'url' && typeof v[k] === 'string' && v[k] !== '' && !HTTP.test(v[k])) badUrl = true;
        else walk(v[k], depth + 1);
      }
    }
  })([st.sems, st.hero, st.footer], 0);
  if (badUrl) return bad('url');
  return { ok: true };
}

export const UPLOAD_TYPES = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/svg+xml': 'svg',
  'application/pdf': 'pdf',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/quicktime': 'mov',
};
