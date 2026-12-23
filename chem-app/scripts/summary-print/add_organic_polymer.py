#!/usr/bin/env python3
"""有機化学・高分子化合物のまとめプリントを content/*.txt から生成する。

gen_data.py は units/ を作り直すので、その後にもう一度実行すること。
  python3 scripts/summary-print/add_organic_polymer.py

書き方（1行=1段落）
  @id o1-1            単元 id（ファイルの1行目）
  # 見出し            部の見出し
  ## テーマ           重要事項①～テーマ～（番号は自動）
  ?? テーマ           定期テストや受験で聞かれること①～テーマ～（番号は自動）
  [Point] 題 … [/]    Point の囲み
  |:1,3,3|            次の表の列幅の比
  | a | b |           表（1行目は列の見出し、セル内の改行は //）
  - 文                箇条書き
  = 式                中央ぞろえの反応式
  %Name               図（components/summary/figures の部品名）
  文                  ふつうの段落（「例題1）」「解答　」はラベル表示になる）
文中の記号: {語}=赤シートで隠す語  **語**=太字  $..$=数式  _(x) ^(x)=下付き・上付き
数字は元素記号や括弧の直後なら自動で下付き（~ を挟むと下付きにしない）。^2+ はイオンの価数。
"""
from __future__ import annotations

import json
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
CONTENT = HERE / 'content'
UNITS = HERE.parents[1] / 'src/chemistry/summaryPrint/units'
WIDTH = 519.5
CIRCLED = '①②③④⑤⑥⑦⑧⑨⑩'
SIZE = 10.5

TOKEN = re.compile(r'\$([^$]+)\$|([{}])|(\*\*)|([_^])\(([^()]*(?:\([^()]*\))?[^()]*)\)|\^(\d*[+−-])|(?<!Step)(?<=[A-Za-z)\]])(\d+)|(~)')


def runs(text: str, size: float = SIZE, bold: bool = False) -> list[dict]:
    out: list[dict] = []
    hidden = strong = False
    pos = 0

    def push(t: str, v: str | None = None) -> None:
        if not t:
            return
        run: dict = {'sz': size, 't': t}
        if hidden:
            run.update(b=1, u='t', h=1)
        elif strong or bold:
            run['b'] = 1
        if v:
            run['v'] = v
        prev = out[-1] if out else None
        if prev and 't' in prev and {k: x for k, x in prev.items() if k != 't'} == {k: x for k, x in run.items() if k != 't'}:
            prev['t'] += t
        else:
            out.append(run)

    for m in TOKEN.finditer(text):
        push(text[pos:m.start()])
        pos = m.end()
        math, brace, star, mark, inner, charge, digits, _tilde = m.groups()
        if math:
            out.append({'m': math, 'sz': size})
        elif brace:
            hidden = brace == '{'
        elif star:
            strong = not strong
        elif mark:
            push(inner, 'sub' if mark == '_' else 'sup')
        elif charge:
            push(charge, 'sup')
        elif digits:
            push(digits, 'sub')
    push(text[pos:])
    assert not hidden and not strong, f'閉じ忘れ: {text}'
    return out


def para(text: str, size: float = SIZE, **extra) -> dict:
    bold = extra.pop('bold', False)
    return {'t': 'p', 'r': runs(text, size, bold), 'msz': SIZE, **extra}


def cell_paras(text: str, header: bool, first: bool) -> list[dict]:
    lines = [x.strip() for x in text.split('//')]
    extra: dict = {'sa': 0.3, 'sb': 0.3}
    if header or first:
        extra['al'] = 'c'
    return [para(x, 10.0, bold=header or first, **extra) for x in lines]


def table(rows: list[list[str]], ratio: list[float] | None) -> dict:
    n = len(rows[0])
    assert all(len(r) == n for r in rows), f'列の数がそろっていない: {rows}'
    ratio = ratio or ([1.0] + [2.2] * (n - 1) if n > 1 else [1.0])
    assert len(ratio) == n, f'列幅の指定と列の数が違う: {rows[0]}'
    cols = [round(WIDTH * r / sum(ratio), 1) for r in ratio]
    body = []
    for i, r in enumerate(rows):
        cells = []
        for j, text in enumerate(r):
            cell = {'gi': j, 'cs': 1, 'va': 'center', 'bl': cell_paras(text, i == 0, j == 0)}
            if i == 0:
                cell['bg'] = 'D1D1D1'
            cells.append(cell)
        body.append({'cells': cells})
    return {'t': 'tbl', 'cols': cols, 'bd': 'all', 'rows': body}


def point_box(title: str, lines: list[str]) -> dict:
    bl = [para(title, 10.5, bold=True, al='c', sa=0.6, sb=0.3)]
    bl += [para(x, 10.0, sa=0.6, li=14, fi=-14) for x in lines]
    edge = {'top': 1, 'left': 1, 'bottom': 1, 'right': 1}
    return {'t': 'tbl', 'cols': [WIDTH], 'bd': 'all', 'rows': [{'cells': [{'gi': 0, 'cs': 1, 'bd': edge, 'bl': bl}]}]}


def build(src: str) -> tuple[str, list[dict]]:
    unit_id = ''
    blocks: list[dict] = []
    sec = ask = 0
    ratio: list[float] | None = None
    rows: list[list[str]] = []
    box: tuple[str, list[str]] | None = None

    def flush() -> None:
        nonlocal rows, ratio
        if rows:
            blocks.append(table(rows, ratio))
            rows, ratio = [], None

    for raw in src.splitlines():
        line = raw.rstrip()
        if box is not None:
            if line == '[/]':
                blocks.append(point_box(*box))
                box = None
            elif line:
                box[1].append(line.strip())
            continue
        if line.startswith('|:'):
            flush()
            ratio = [float(x) for x in line[2:].strip('| ').split(',')]
            continue
        if line.startswith('|'):
            rows.append([c.strip() for c in line.strip().strip('|').split('|')])
            continue
        flush()
        if not line:
            continue
        if line.startswith('@id '):
            unit_id = line[4:].strip()
        elif line.startswith('## '):
            sec += 1
            blocks.append(para(f'重要事項{CIRCLED[sec - 1]}～{line[3:]}～', 12.0, sa=4.0, sb=6.0, h='sec'))
        elif line.startswith('# '):
            blocks.append(para(line[2:], 16.0, al='c', sa=8.0, bb=1, h='part'))
        elif line.startswith('?? '):
            ask += 1
            blocks.append(para(f'定期テストや受験で聞かれること{CIRCLED[ask - 1]}～{line[3:]}～', 11.0, sa=4.0, sb=6.0, h='sub'))
        elif line.startswith('[Point] '):
            box = (line[8:], [])
        elif line.startswith('- '):
            blocks.append(para('・' + line[2:], sa=2.0, li=11, fi=-11))
        elif line.startswith('= '):
            blocks.append(para(line[2:], al='c', bold=True, sa=3.0, sb=1.0))
        elif line.startswith('%'):
            blocks.append({'t': 'p', 'r': [], 'msz': SIZE, 'fig': line[1:].strip()})
        else:
            blocks.append(para(line, sa=3.0))
    flush()
    assert unit_id and box is None, f'@id がないか [/] がない: {unit_id}'
    return unit_id, blocks


def main() -> None:
    n = 0
    for f in sorted(CONTENT.glob('*.txt')):
        unit_id, blocks = build(f.read_text(encoding='utf-8'))
        assert unit_id == f.stem, f'{f.name}: @id が違う'
        (UNITS / f'{unit_id}.json').write_text(json.dumps({'blocks': blocks}, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
        n += 1
    print(f'{n} 単元を書き出しました')


if __name__ == '__main__':
    main()
