# -*- coding: utf-8 -*-
"""組裝單檔 index.html：把 atlas.json + 簡繁表 + css + js 注入模板"""
import io, json, os, collections

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.join(BASE, 'site')

atlas = json.load(io.open(os.path.join(BASE, 'atlas', 'atlas.json'), encoding='utf-8'))
css = io.open(os.path.join(SITE, 'style.css'), encoding='utf-8').read()
js = io.open(os.path.join(SITE, 'app.js'), encoding='utf-8').read()
tpl = io.open(os.path.join(SITE, 'index.tpl.html'), encoding='utf-8').read()

# ---- 簡→繁 輸入對照（只涵蓋資料用字；資料中本身即正字的簡體形不轉，避免「射干→射乾」這類） ----
chars = set()
def walk(x):
    if isinstance(x, str):
        chars.update(ch for ch in x)
    elif isinstance(x, dict):
        for v in x.values(): walk(v)
    elif isinstance(x, list):
        for v in x: walk(v)
walk(atlas)
chars.update(ch for ch in (css + js + tpl) if '\u4e00' <= ch <= '\u9fff')

S2T = {}
try:
    from opencc import OpenCC
    t2s = OpenCC('t2s')
    for ch in chars:
        if not ('\u4e00' <= ch <= '\u9fff'): continue
        simp = t2s.convert(ch)
        if len(simp) == 1 and simp != ch and simp not in chars:
            S2T[simp] = ch
except Exception as e:
    print('opencc 不可用：', e)

data_js = json.dumps(atlas, ensure_ascii=False, separators=(',', ':'))
s2t_js = json.dumps(S2T, ensure_ascii=False, separators=(',', ':'))

html = (tpl.replace('{{CSS}}', css)
            .replace('{{DATA}}', data_js)
            .replace('{{S2T}}', s2t_js)
            .replace('{{JS}}', js))

out = os.path.join(SITE, 'index.html')
io.open(out, 'w', encoding='utf-8').write(html)
# Pages 根目錄也要一份
io.open(os.path.join(BASE, 'index.html'), 'w', encoding='utf-8').write(html)

print('index.html %.2f MB  簡→繁對照 %d 條' % (os.path.getsize(out) / 1e6, len(S2T)))
