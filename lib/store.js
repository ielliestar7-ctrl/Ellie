// طبقة التخزين:
//  - على Vercel: Vercel Blob (متغير BLOB_READ_WRITE_TOKEN يُضاف تلقائيًا عند ربط المخزن بالمشروع).
//  - للتجربة المحلية فقط: مجلد على القرص (LOCAL_STORE_DIR).
import { promises as fs } from 'node:fs';
import path from 'node:path';

export const KEYS = {
  content: 'site/content.json',
  prev: 'site/content.prev.json',
  guard: 'site/login-guard.json',
};

function notFound(e) {
  return !!e && (e.name === 'BlobNotFoundError' || /does not exist|not found|404/i.test(String(e.message || '')));
}

function fsBackend(dir) {
  const file = (name) => path.join(dir, name.replace(/[^a-zA-Z0-9._/-]/g, '_'));
  return {
    kind: 'fs',
    async getJson(name) {
      try {
        return JSON.parse(await fs.readFile(file(name), 'utf8'));
      } catch (e) {
        if (e.code === 'ENOENT') return null;
        throw e;
      }
    },
    async putJson(name, obj) {
      const f = file(name);
      await fs.mkdir(path.dirname(f), { recursive: true });
      await fs.writeFile(f, JSON.stringify(obj));
    },
    async putFile(name, buf, type) {
      const ext = path.extname(name);
      const f = file(name.slice(0, name.length - ext.length) + '-' + Math.random().toString(36).slice(2, 8) + ext);
      await fs.mkdir(path.dirname(f), { recursive: true });
      await fs.writeFile(f, buf);
      return 'https://local.test/' + path.relative(dir, f).split(path.sep).join('/') + '?type=' + encodeURIComponent(type);
    },
  };
}

function blobBackend() {
  return {
    kind: 'blob',
    async getJson(name) {
      const { head } = await import('@vercel/blob');
      let meta;
      try {
        meta = await head(name);
      } catch (e) {
        if (notFound(e)) return null;
        throw e;
      }
      const u = new URL(meta.url);
      // رقم النسخة يمنع قراءة نسخة قديمة من ذاكرة CDN المؤقتة بعد الحفظ
      u.searchParams.set('v', String(new Date(meta.uploadedAt).getTime()));
      const r = await fetch(u);
      if (!r.ok) throw new Error('blob_read_' + r.status);
      return await r.json();
    },
    async putJson(name, obj) {
      const { put } = await import('@vercel/blob');
      await put(name, JSON.stringify(obj), {
        access: 'public',
        allowOverwrite: true,
        addRandomSuffix: false,
        contentType: 'application/json',
        cacheControlMaxAge: 60,
      });
    },
    async putFile(name, buf, type) {
      const { put } = await import('@vercel/blob');
      const r = await put(name, buf, { access: 'public', addRandomSuffix: true, contentType: type });
      return r.url;
    },
  };
}

export function backend() {
  if (process.env.LOCAL_STORE_DIR) return fsBackend(process.env.LOCAL_STORE_DIR);
  if (process.env.BLOB_READ_WRITE_TOKEN) return blobBackend();
  return null;
}

export const storageReady = () => !!backend();
