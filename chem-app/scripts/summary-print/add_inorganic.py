#!/usr/bin/env python3
"""「２年生 ２学期 期末テスト 化学 完全対策まとめプリント」（docx・無機化学）を、まとめプリントの単元にする。

  python3 scripts/summary-print/add_inorganic.py <docx を unzip したディレクトリ>

書き出すのは無機の単元(n*)の JSON と図版だけ。図版は in_ を付けて、ほかのプリントの同名画像と分ける。
"""
import json, os, sys
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, '..', '..', 'src', 'chemistry', 'summaryPrint')
DOCX = sys.argv[1]
OUT = os.path.join(DOCX, 'doc.json')
sys.argv = ['extract_docx.py', DOCX, OUT]
sys.path.insert(0, HERE)
import extract_docx as ex  # noqa: E402

# body 直下の要素番号（部の見出し・各「重要事項」の段落）。0〜10 の表紙と使い方は含めない
ex.UNIT_STARTS = list(zip(
    ('n1-1', 'n1-2', 'n1-3', 'n2-1', 'n2-2', 'n3-1', 'n3-2', 'n3-3', 'n4-1', 'n4-2', 'n4-3', 'n4-4',
     'n5-1', 'n5-2', 'n5-3', 'n5-4', 'n5-5', 'n5-6'),
    (11, 17, 35, 76, 105, 137, 178, 225, 288, 304, 327, 349, 357, 400, 407, 427, 455, 478),
))
ex.main()
d = json.load(open(OUT))

rename = {}
for name in d['media']:
    stem, ext = os.path.splitext(name)
    out = f'in_{stem}.webp' if ext == '.png' else f'in_{name}'
    src = f'{DOCX}/word/media/{name}'
    if ext == '.png':
        Image.open(src).save(f'{ROOT}/media/{out}', 'WEBP', lossless=True, quality=100, method=6)
    else:
        open(f'{ROOT}/media/{out}', 'wb').write(open(src, 'rb').read())
    rename[name] = out


def fix(b):
    if isinstance(b, dict):
        if b.get('src') in rename:
            b['src'] = rename[b['src']]
        b = b.values()
    for v in b:
        if isinstance(v, (list, dict)):
            fix(v)


for uid, u in d['units'].items():
    fix(u)
    # 単元の題名（無機化学～…～）は大見出しにする（題名だけのページを作らない）
    for b in u['blocks']:
        if b.get('t') == 'p' and ''.join(r.get('t', '') for r in b['r']).strip().startswith('無機化学～'):
            b['h'] = 'part'
    json.dump(u, open(f'{ROOT}/units/{uid}.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print('added', list(d['units']), 'media', sorted(rename.values()))
