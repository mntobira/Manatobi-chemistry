#!/usr/bin/env python3
"""「２学期 化学基礎 期末テスト対策プリント」（docx）で、酸と塩基の8単元(c2-1〜c2-8)だけを差し替える。

  python3 scripts/summary-print/replace_acid_base.py <docx を unzip したディレクトリ>

他の単元の JSON と図版は触らない。図版は ab_ を付けて、元プリントの同名画像と分ける。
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

# body 直下の要素番号（各「重要事項」の段落。c2-1 は部の見出し「酸と塩基」から）
ex.UNIT_STARTS = [(f'c2-{i + 1}', s) for i, s in enumerate((9, 22, 70, 144, 154, 199, 222, 280))]
ex.main()
d = json.load(open(OUT))

rename = {}
for name in d['media']:
    stem, ext = os.path.splitext(name)
    out = f'ab_{stem}.webp' if ext == '.png' else f'ab_{name}'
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
    json.dump(u, open(f'{ROOT}/units/{uid}.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print('replaced', list(d['units']), 'media', sorted(rename.values()))
