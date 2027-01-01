#!/usr/bin/env python3
"""大学別 化学2次予想問題の PDF・表紙・見本画像・登録データを作る。

使い方（chem-app で）:  python3 scripts/niji-chem/build.py [大学id ...]   # 省略時は全部
必要なもの: XeLaTeX（mhchem・chemgreek・simplekv）、Noto CJK フォント、pymupdf、Pillow
新しい大学を足すとき: <id>.tex を置いて SETS に1行足すだけ。
"""
import os, re, shutil, subprocess, sys, tempfile
from pathlib import Path
import pymupdf
from PIL import Image

HERE = Path(__file__).resolve().parent
APP = HERE.parent.parent
PRINTS = APP / 'public' / 'prints'
# id: (定数名の接頭辞, 大学名)。id は printShelves.ts の UNIV_REGION にあるもの
SETS = {
    'hokudai': ('HOKUDAI', '北海道大学'),
    'tohoku': ('TOHOKU', '東北大学'),
    'hirosaki': ('HIROSAKI', '弘前大学'),
    'iwate': ('IWATE', '岩手大学'),
    'akita': ('AKITA', '秋田大学'),
    'yamagata': ('YAMAGATA', '山形大学'),
    'fukushima': ('FUKUSHIMA', '福島大学'),
    'utsunomiya': ('UTSUNOMIYA', '宇都宮大学'),
    'gunma': ('GUNMA', '群馬大学'),
    'kobe': ('KOBE', '神戸大学'),
    'osaka': ('OSAKA', '大阪大学'),
    'ritsu': ('RITSU', '立命館大学'),
    'nagoya': ('NAGOYA', '名古屋大学'),
    'kyushu': ('KYUSHU', '九州大学'),
    'hiroshima': ('HIROSHIMA', '広島大学'),
    'okayama': ('OKAYAMA', '岡山大学'),
    'kanazawa': ('KANAZAWA', '金沢大学'),
    'omu': ('OMU', '大阪公立大学'),
    'shizuoka': ('SHIZUOKA', '静岡大学'),
    'kumamoto': ('KUMAMOTO', '熊本大学'),
    'yamaguchi': ('YAMAGUCHI', '山口大学'),
    'toyama': ('TOYAMA', '富山大学'), 'gifu': ('GIFU', '岐阜大学'), 'mie': ('MIE', '三重大学'), 'kagoshima': ('KAGOSHIMA', '鹿児島大学'),
    'tokushima': ('TOKUSHIMA', '徳島大学'),
    'ibaraki': ('IBARAKI', '茨城大学'),
    'ehimeh': ('EHIMEH', '愛媛大学'),
    'kagawa': ('KAGAWA', '香川大学'),
    'wakayama': ('WAKAYAMA', '和歌山大学'),
    'tokyo': ('TOKYO', '東京大学'),
    'kyoto': ('KYOTO', '京都大学'),
    'isct': ('ISCT', '東京科学大学'),
    'tsukuba': ('TSUKUBA', '筑波大学'),
    'chiba': ('CHIBA', '千葉大学'),
    'ynu': ('YNU', '横浜国立大学'),
    'niigata': ('NIIGATA', '新潟大学'),
    'shinshu': ('SHINSHU', '信州大学'),
    'tottori': ('TOTTORI', '鳥取大学'),
    'shimaneh': ('SHIMANEH', '島根大学'),
    'kochi': ('KOCHI', '高知大学'),
    'saga': ('SAGA', '佐賀大学'),
    'nagasaki': ('NAGASAKI', '長崎大学'),
    'oita': ('OITA', '大分大学'),
    'miyazaki': ('MIYAZAKI', '宮崎大学'),
    'ryukyu': ('RYUKYU', '琉球大学'),
    'fukui': ('FUKUI', '福井大学'),
    'ncu': ('NCU', '名古屋市立大学'),
    'nit': ('NIT', '名古屋工業大学'),
    'wakayamamed': ('WAKAYAMAMED', '和歌山県立医科大学'),
    'fwu': ('FWU', '福岡女子大学'),
    'uec': ('UEC', '電気通信大学'),
    'ocha': ('OCHA', 'お茶の水女子大学'),
    'ycu': ('YCU', '横浜市立大学'),
    'kyutech': ('KYUTECH', '九州工業大学'),
    'tmu': ('TMU', '東京都立大学'),
    'kaiyodai': ('KAIYODAI', '東京海洋大学'),
    'gakugei': ('GAKUGEI', '東京学芸大学'),
    'fpu': ('FPU', '福井県立大学'),
    'kankyo': ('KANKYO', '公立鳥取環境大学'),
    'aue': ('AUE', '愛知教育大学'),
    'tuat': ('TUAT', '東京農工大学'),
    'saitama': ('SAITAMA', '埼玉大学'),
}
# 国公立の前期日程ではない大学の (原稿ファイル冒頭の試験名, ガチャの表示名)
OVERRIDES = {
    'saitama': ('2次・後期日程', '埼玉大学 化学2次 予想問題 第1回'),
    'ritsu': ('一般選抜・全学統一方式（理系）', '立命館大学 化学 予想問題 第1回'),
    'wakayama': ('2次・後期日程 選択問題', '和歌山大学 化学2次 予想問題 第1回'),
}
PREVIEW_PAGES = (2, 3)  # 問題の最初の2ページの「上半分」だけを見せる


def compile_tex(uid: str) -> None:
    with tempfile.TemporaryDirectory() as tmp:
        env = dict(os.environ, SOURCE_DATE_EPOCH='1798243200', TEXINPUTS=f'{HERE}:')
        cmd = ['xelatex', '-interaction=nonstopmode', '-halt-on-error', f'-output-directory={tmp}', f'{uid}.tex']
        for _ in range(2):
            run = subprocess.run(cmd, cwd=HERE, env=env, capture_output=True, text=True, errors='replace')
        log = (Path(tmp) / f'{uid}.log').read_text(errors='replace')
        if run.returncode or 'Missing character' in log:
            bad = [l for l in log.splitlines() if l.startswith('!') or 'Missing character' in l]
            raise SystemExit(f'{uid}: 組版に失敗\n' + '\n'.join(bad[:10]))
        # 右余白へのはみ出し（2pt超）は知らせる
        for line in log.splitlines():
            over = re.match(r'Overfull \\hbox \(([\d.]+)pt', line)
            if over and float(over.group(1)) > 2:
                print(f'{uid}: 注意 {line}')
        shutil.copy(Path(tmp) / f'{uid}.pdf', PRINTS / f'print_lr_{uid}_1.pdf')


def render(page, width: int) -> Image.Image:
    zoom = width / page.rect.width
    pix = page.get_pixmap(matrix=pymupdf.Matrix(zoom, zoom), alpha=False)
    return Image.frombytes('RGB', (pix.width, pix.height), pix.samples)


def images(uid: str) -> None:
    pid = f'print_lr_{uid}_1'
    doc = pymupdf.open(PRINTS / f'{pid}.pdf')
    (PRINTS / 'thumbs').mkdir(exist_ok=True)
    (PRINTS / 'previews').mkdir(exist_ok=True)
    render(doc[0], 910).save(PRINTS / 'thumbs' / f'{pid}.webp', quality=82)
    for n in PREVIEW_PAGES:
        img = render(doc[n - 1], 620)
        img.crop((0, 0, img.width, img.height // 2)).save(PRINTS / 'previews' / f'{pid}_p{n}.webp', quality=80)


def register() -> None:
    previews = []
    for uid, (const, name) in SETS.items():
        pid = f'print_lr_{uid}_1'
        pdf = PRINTS / f'{pid}.pdf'
        if not pdf.exists():
            continue
        pages = pymupdf.open(pdf).page_count
        kb = (pdf.stat().st_size + 512) // 1024
        exam, label = OVERRIDES.get(uid, ('2次・前期日程', f'{name} 化学2次 予想問題 第1回'))
        (APP / 'src' / 'data' / f'{uid}MockPrints.ts').write_text(f"""/**
 * LR：{name} 化学（{exam}）予想問題。化学ガチャの大当たり。
 *   問題・解答用紙・解答解説・出題分析を1冊にまとめた白黒・B5判の書き下ろし。大学の過去問・公式問題ではない。
 * このファイルは scripts/niji-chem/build.py が作る（手で直さない）。原稿は scripts/niji-chem/{uid}.tex。
 */
import type {{ GachaPrintDef }} from './gachaPrints.generated';

export const {const}_MOCK_PRINTS: readonly GachaPrintDef[] = [
  {{
    id: '{pid}',
    label: '{label}',
    subject: 'chem_theory',
    category: '演習プリント',
    file: '/prints/{pid}.pdf',
    thumb: '/prints/thumbs/{pid}.webp',
    pages: {pages},
    kb: {kb},
    description: '本番と同じ白黒の冊子形式。問題・解答用紙・解答解説・出題分析つきのオリジナル予想問題です。{name}の公式問題ではありません。',
  }},
];
""")
        previews.append(f"  {pid}: [{', '.join(repr(f'/prints/previews/{pid}_p{n}.webp') for n in PREVIEW_PAGES)}],")
    (APP / 'src' / 'data' / 'gachaPreviews.generated.ts').write_text(
        '// scripts/niji-chem/build.py が作る。ガチャの詳細画面で見せるPDFの一部。\n'
        'export const GACHA_PREVIEWS: Readonly<Record<string, readonly string[]>> = {\n' + '\n'.join(previews) + '\n};\n')


if __name__ == '__main__':
    for uid in sys.argv[1:] or list(SETS):
        compile_tex(uid)
        images(uid)
        print('built', uid)
    register()
