// خادم محلي للتجربة: يقدّم public/ ويشغّل ملفات api/ بالطريقة نفسها التي تعمل بها على Vercel.
// الاستخدام: LOCAL_STORE_DIR=.local-store ADMIN_PIN=1111 node dev-server.mjs [port]
import http from 'node:http';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json' };

export function start(port = 0) {
  const server = http.createServer(async (req, res) => {
    try {
      const u = new URL(req.url, 'http://localhost');
      if (u.pathname.startsWith('/api/')) {
        const name = u.pathname.slice(5).replace(/[^a-z0-9_-]/gi, '');
        const mod = await import(pathToFileURL(path.join(root, 'api', name + '.js')).href).catch(() => null);
        if (!mod) {
          res.statusCode = 404;
          return res.end('{"ok":false,"error":"not_found"}');
        }
        return await mod.default(req, res);
      }
      let p = u.pathname === '/' ? '/index.html' : u.pathname;
      const file = path.join(root, 'public', path.normalize(p).replace(/^(\.\.[/\\])+/, ''));
      const buf = await fs.readFile(file);
      res.setHeader('Content-Type', MIME[path.extname(file)] || 'application/octet-stream');
      res.end(buf);
    } catch (e) {
      res.statusCode = e.code === 'ENOENT' ? 404 : 500;
      res.end(e.code === 'ENOENT' ? 'Not found' : String(e));
    }
  });
  return new Promise((resolve) => server.listen(port, '127.0.0.1', () => resolve(server)));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const s = await start(Number(process.argv[2] || 3000));
  console.log('http://127.0.0.1:' + s.address().port);
}
