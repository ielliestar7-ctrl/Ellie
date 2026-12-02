# اختبار شامل في متصفح حقيقي: الدخول بالرمز، التعديل، الحفظ على الخادم، الرفع، ثم فتح الصفحة من زائر جديد.
import asyncio, json, os, subprocess, sys, tempfile, time, urllib.request, struct, zlib
from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
store = tempfile.mkdtemp(prefix='hs-e2e-')
env = dict(os.environ, LOCAL_STORE_DIR=store, ADMIN_PIN='1111')
env.pop('BLOB_READ_WRITE_TOKEN', None)
srv = subprocess.Popen(['node', 'dev-server.mjs', '3977'], cwd=ROOT, env=env, stdout=subprocess.PIPE, text=True)
srv.stdout.readline()
URL = 'http://127.0.0.1:3977/'

def png(path):
    def chunk(t, d):
        c = struct.pack('>I', len(d)) + t + d
        return c + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    raw = b''.join(b'\x00' + b'\xe0\x40\x40' * 40 for _ in range(40))
    open(path, 'wb').write(b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', 40, 40, 8, 2, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(raw)) + chunk(b'IEND', b''))

ok = True
def check(name, cond, extra=''):
    global ok
    print(('PASS ' if cond else 'FAIL ') + name, extra)
    ok = ok and bool(cond)

async def main():
    img = os.path.join(store, 'pic.png'); png(img)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 1280, 'height': 1800})
        pg = await ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        reqs = []
        pg.on('request', lambda r: reqs.append((r.method, r.url.replace(URL, '/'))) if '/api/' in r.url else None)

        await pg.goto(URL); await pg.wait_for_selector('.lockbtn')
        check('الصفحة تُحمَّل ويُطلب /api/content', ('GET', '/api/content') in reqs)

        # رمز خاطئ
        await pg.click('.lockbtn'); await pg.fill('.pin', '2222'); await pg.press('.pin', 'Enter')
        await pg.wait_for_selector('.err:has-text("غير صحيح")', timeout=5000)
        check('رمز خاطئ يظهر خطأ ولا يدخل', await pg.locator('#ebar').count() == 0)

        # رمز صحيح بأرقام عربية
        await pg.fill('.pin', '١١١١'); await pg.press('.pin', 'Enter')
        await pg.wait_for_selector('#ebar', timeout=8000)
        check('الدخول بالرمز الصحيح يفتح واجهة التحرير', True)
        check('أُرسل /api/login', ('POST', '/api/login') in reqs)

        # تعديل نص
        marker = 'نص-تجريبي-' + str(int(time.time()))
        t = pg.locator('#main [contenteditable]:visible').first
        await t.click(); await pg.keyboard.press('Control+a'); await pg.keyboard.type(marker)
        await pg.wait_for_timeout(900)
        await pg.click('#ebar .eb.pri')
        await pg.wait_for_selector('.toast:has-text("تم الحفظ")', timeout=8000)
        check('الحفظ ينجح ويظهر إشعار', True)
        check('الحالة: كل التعديلات منشورة', 'منشورة' in await pg.inner_text('#estat'))

        saved = json.load(urllib.request.urlopen(URL + 'api/content?fresh=1'))
        check('المحتوى محفوظ على الخادم', marker in json.dumps(saved['state'], ensure_ascii=False), 'savedAt=%s' % saved['savedAt'])

        # رفع صورة الواجهة
        await pg.click('#ebar .eb:has-text("الألوان والصور")')
        async with pg.expect_file_chooser() as fc:
            await pg.click('button:has-text("تغيير صورة الواجهة")'); await pg.wait_for_selector('.ov .btn.pri:has-text("رفع صورة")'); await pg.click('.ov .btn.pri:has-text("رفع صورة")')
        await (await fc.value).set_files(img)
        await pg.wait_for_timeout(1200)
        check('رُفعت الصورة عبر /api/upload', ('POST', '/api/upload') in reqs)
        await pg.keyboard.press('Escape')
        await pg.evaluate("document.querySelectorAll('.ov').forEach(o=>o.remove())")
        await pg.click('#ebar .eb.pri')
        for _ in range(40):
            saved2 = json.load(urllib.request.urlopen(URL + 'api/content?fresh=1'))
            if saved2['savedAt'] > saved['savedAt']: break
            await pg.wait_for_timeout(200)
        med = saved2['state']['media']
        check('الصورة المرفوعة محفوظة كرابط (لا base64)', len(med) == 1 and list(med.values())[0]['src'].startswith('https://local.test/uploads/'), json.dumps(med)[:120])
        check('حجم المحتوى المحفوظ صغير', len(json.dumps(saved2)) < 200000, str(len(json.dumps(saved2))))

        # زائر جديد
        ctx2 = await b.new_context(viewport={'width': 1280, 'height': 1800})
        pg2 = await ctx2.new_page(); await pg2.goto(URL); await pg2.wait_for_selector('.lockbtn')
        body = await pg2.inner_text('#main')
        check('زائر جديد يرى التعديل المحفوظ', marker in body)
        check('زائر جديد لا يرى واجهة التحرير', await pg2.locator('#ebar').count() == 0)
        hero_img = await pg2.evaluate("(()=>{const i=document.querySelector('.hero img, .hero-art img');return i?i.src:''})()")
        check('صورة الواجهة الجديدة ظاهرة للزائر', 'local.test/uploads' in hero_img, hero_img[:80])

        # إعادة تحميل نفس الجلسة تعيد التحرير دون طلب الرمز، وتقرأ آخر نسخة
        await pg.reload(); await pg.wait_for_selector('#ebar', timeout=8000)
        check('إعادة التحميل تبقي جلسة التحرير', True)

        # تعارض: حفظ من جلسة ثانية ثم حفظ من الأولى بنسخة أساس قديمة
        await pg2.click('.lockbtn'); await pg2.fill('.pin', '1111'); await pg2.press('.pin', 'Enter'); await pg2.wait_for_selector('#ebar', timeout=8000)
        t2 = pg2.locator('#main [contenteditable]:visible').first
        await t2.click(); await pg2.keyboard.press('Control+a'); await pg2.keyboard.type('من-الجلسة-الثانية'); await pg2.wait_for_timeout(900)
        before = json.load(urllib.request.urlopen(URL + 'api/content?fresh=1'))['savedAt']
        await pg2.click('#ebar .eb.pri')
        for _ in range(40):
            if json.load(urllib.request.urlopen(URL + 'api/content?fresh=1'))['savedAt'] > before: break
            await pg2.wait_for_timeout(200)
        t1 = pg.locator('#main [contenteditable]:visible').first
        await t1.click(); await pg.keyboard.press('Control+a'); await pg.keyboard.type('من-الجلسة-الأولى'); await pg.wait_for_timeout(900)
        await pg.click('#ebar .eb.pri')
        await pg.wait_for_selector('.toast:has-text("نسخة أحدث")', timeout=8000)
        check('التعارض يُكتشف ويُعرض زر الاستبدال', True)
        await pg.click('.toast button:has-text("استبدالها")')
        for _ in range(40):
            final = json.load(urllib.request.urlopen(URL + 'api/content?fresh=1'))
            if 'من-الجلسة-الأولى' in json.dumps(final['state'], ensure_ascii=False): break
            await pg.wait_for_timeout(200)
        final = json.load(urllib.request.urlopen(URL + 'api/content?fresh=1'))
        check('الاستبدال يحفظ نسخة الجلسة الأولى', 'من-الجلسة-الأولى' in json.dumps(final['state'], ensure_ascii=False))

        check('لا أخطاء جافاسكربت في الصفحة', not errs, str(errs[:3]))
        await b.close()
    srv.terminate()
    print('ALL PASS' if ok else 'SOME FAILED')
    sys.exit(0 if ok else 1)

try:
    asyncio.run(main())
finally:
    srv.kill()
