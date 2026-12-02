# التأكد من أن وضع Claude (artifact) ما زال يعمل: لا طلبات /api، والرمز محلي، والنشر عبر art.publish.
import asyncio, os, subprocess, tempfile, sys
from playwright.async_api import async_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
srv = subprocess.Popen(['node', 'dev-server.mjs', '3979'], cwd=ROOT, env=dict(os.environ, LOCAL_STORE_DIR=tempfile.mkdtemp(), ADMIN_PIN='1111'), stdout=subprocess.PIPE, text=True); srv.stdout.readline()
async def main():
    ok = True
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await (await b.new_context(viewport={'width': 1280, 'height': 1800})).new_page()
        api = []; errs = []
        pg.on('request', lambda r: api.append(r.url) if '/api/' in r.url else None)
        pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        await pg.add_init_script("window.__pubs=[];window.claude={use:async n=>n==='artifact'?{publish:async h=>{window.__pubs.push(h.length)}}:null};")
        await pg.goto('http://127.0.0.1:3979/'); await pg.wait_for_selector('.lockbtn')
        await pg.click('.lockbtn'); await pg.fill('.pin', '1111'); await pg.press('.pin', 'Enter'); await pg.wait_for_selector('#ebar')
        t = pg.locator('#main [contenteditable]:visible').first
        await t.click(); await pg.keyboard.press('Control+a'); await pg.keyboard.type('x'); await pg.wait_for_timeout(900)
        await pg.click('#ebar .eb.pri'); await pg.wait_for_timeout(800)
        pubs = await pg.evaluate('window.__pubs')
        for name, c in [('لا طلبات /api في وضع Claude', not api), ('النشر عبر art.publish', len(pubs) == 1 and pubs[0] > 100000), ('لا أخطاء', not errs)]:
            print(('PASS ' if c else 'FAIL ') + name); ok = ok and c
        await b.close()
    print('ALL PASS' if ok else 'SOME FAILED')
try: asyncio.run(main())
finally: srv.kill()
