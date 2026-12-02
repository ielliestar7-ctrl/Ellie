# -*- coding: utf-8 -*-
import re, sys
HERE = __import__('os').path.dirname(__import__('os').path.abspath(__file__))
sys.path.insert(0, HERE)
import seed
SRC = HERE + '/../src/'
rd = lambda n: open(SRC + n, encoding='utf-8').read()
core, render, edit, css = rd('a_core.js'), rd('b_render.js'), rd('c_edit.js'), rd('style.css')
m = re.search(r"const FONT_LINK='(.*?)';\n", core)
font = m.group(1)
code = "(function(){'use strict';\n" + core + "\n" + render + "\n" + edit + "\n})();"
assert '</script' not in code.lower().replace('<\\/script', '')
html = ('<!DOCTYPE html>\n<html lang="ar" dir="rtl"><head><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width,initial-scale=1"><title>الموجه الصحي المدرسي</title>'
        + font + '<style id="app-style">' + css + '</style></head><body><div id="app"></div>'
        '<script type="application/json" id="site-data">' + seed.dump() + '</script>'
        '<script id="app-code">' + code + '</script></body></html>')
open(HERE + '/../../public/index.html', 'w', encoding='utf-8').write(html)
print(len(html), 'bytes')
