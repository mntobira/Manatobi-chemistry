#!/usr/bin/env python3
"""extract_docx.py の出力(JSON)をアプリ用に分割して配置する。

  python3 scripts/summary-print/gen_data.py <extract の出力 json> <docx を unzip したディレクトリ>

- src/chemistry/summaryPrint/units/<unitId>.json … 単元ごとの文字起こしデータ（アプリ側で遅延読み込み）
- src/chemistry/summaryPrint/media/*              … docx に埋め込まれていた図（実際に使うものだけ。PNG は可逆 WebP に変換）
  ※ 周期表（image35）・語呂合わせ（image6）・QR（image1）は画像を使わず、アプリ側でネイティブに作り直す。
"""
import json, os, sys
from PIL import Image

SRC = sys.argv[1] if len(sys.argv) > 1 else '/tmp/ex/doc.json'
DOCX = sys.argv[2] if len(sys.argv) > 2 else '/tmp/docx'
ROOT = os.path.join(os.path.dirname(__file__), '..', '..', 'src', 'chemistry', 'summaryPrint')
NATIVE = {'image1.png', 'image6.png', 'image35.png'}

d = json.load(open(SRC))
os.makedirs(f'{ROOT}/units', exist_ok=True)
os.makedirs(f'{ROOT}/media', exist_ok=True)
for f in os.listdir(f'{ROOT}/units'):
    os.remove(f'{ROOT}/units/{f}')
for f in os.listdir(f'{ROOT}/media'):
    os.remove(f'{ROOT}/media/{f}')

rename = {}
total = 0
for name in d['media']:
    if name in NATIVE:
        continue
    stem, ext = os.path.splitext(name)
    src = f'{DOCX}/word/media/{name}'
    if ext == '.png':
        out = f'{stem}.webp'
        Image.open(src).save(f'{ROOT}/media/{out}', 'WEBP', lossless=True, quality=100, method=6)
    else:
        out = name
        open(f'{ROOT}/media/{out}', 'wb').write(open(src, 'rb').read())
    rename[name] = out
    total += os.path.getsize(f'{ROOT}/media/{out}')


def fix(b):
    if isinstance(b, list):
        for x in b:
            fix(x)
    elif isinstance(b, dict):
        if 'src' in b and b['src'] in rename:
            b['src'] = rename[b['src']]
        for v in b.values():
            if isinstance(v, (list, dict)):
                fix(v)


# 元の docx の誤字・取り違えのうち、生徒がそのまま覚えると困るものは、ここで直す
TYPOS = {
    'm3-3': [('再喝', '再掲'), ('酸素についての極性', '塩素についての極性'), ('三角推型', '三角錐型'),
             ('4つのNとHの間', '4つのCとHの間')],
}


def fix_typos(o, pairs):
    if isinstance(o, list):
        for x in o:
            fix_typos(x, pairs)
    elif isinstance(o, dict):
        runs = o.get('r')
        if isinstance(runs, list):
            methane = '正四面体型' in ''.join(x.get('t', '') for x in runs)
            for x in runs:
                for a, b in pairs:
                    if 't' in x:
                        x['t'] = x['t'].replace(a, b)
                # メタンの説明の行が「アンモニアは」になっている
                if methane and 't' in x:
                    x['t'] = x['t'].replace('⇒アンモニアは', '⇒メタンは')
        for v in o.values():
            fix_typos(v, pairs)


for uid, u in d['units'].items():
    fix(u)
    fix_typos(u, TYPOS.get(uid, []))
    json.dump(u, open(f'{ROOT}/units/{uid}.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print('units', len(d['units']), 'media', len(rename), 'media bytes', total)
