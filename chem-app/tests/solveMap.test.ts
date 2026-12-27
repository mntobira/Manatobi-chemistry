import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { parseRule, parseStep, splitTop } from '../src/components/explanation/solveMap';
import { FIGURE_NAMES, pickFigure } from '../src/components/explanation/solveFig';
import { Figure, FIGURE_IDS } from '../src/components/summary/figures/registry';

describe('解き方の図の部品分け（文は変えない）', () => {
  it('かっこの中の区切りでは分けない', () => {
    expect(splitTop('A（x／y）／B', '／')).toEqual(['A（x／y）', 'B']);
  });
  it('／で行に分け、→は流れ、＞は順位にする', () => {
    const r = parseRule('pH＜pI → 陽イオン（陰極へ）／pH＝pI → 双性イオン（動かない）');
    expect(r.rows).toEqual([
      { kind: 'chain', head: undefined, nodes: ['pH＜pI', '陽イオン（陰極へ）'] },
      { kind: 'chain', head: undefined, nodes: ['pH＝pI', '双性イオン（動かない）'] },
    ]);
    expect(parseRule('地殻：O ＞ Si ＞ Al').rows[0]).toEqual({ kind: 'rank', head: '地殻', nodes: ['O', 'Si', 'Al'] });
  });
  it('化学反応式は式のまま見せる', () => {
    expect(parseRule('2H₂ + O₂ → 2H₂O').rows[0]).toMatchObject({ kind: 'text' });
  });
  it('手順の「見出し：「…」」は見出しと中身に分ける', () => {
    const s = parseStep('① 等電点の導出：「2行で書ける！」');
    expect(s.head).toBe('等電点の導出');
    expect(s.rows).toEqual([{ kind: 'text', body: '2行で書ける！' }]);
  });
  it('文を削らない', () => {
    const src = '陽極(+)へ行くのは陰イオン！陰極(−)へ行くのは陽イオン！';
    const rows = parseStep(src).rows.map((r) => (r.kind === 'text' ? r.body : ''));
    expect(rows.join('')).toBe(src);
  });
});

describe('流れ図にしない矢印', () => {
  it('範囲と化学反応式は分断しない', () => {
    expect(parseRule('選択肢を①→④の順に判定する').rows[0]).toMatchObject({ kind: 'text' });
    expect(parseRule('ここで C₆H₅NH₃Cl + NaOH → C₆H₅NH₂ + NaCl + H₂O が起こる').rows[0]).toMatchObject({ kind: 'text' });
  });
  it('並んだ対応は1組ずつ、状態変化は見出しにする', () => {
    expect(parseRule('濃硝酸 → NO₂、希硝酸 → NO').rows).toHaveLength(2);
    expect(parseRule('凝縮＝気 → 液').rows[0]).toEqual({ kind: 'chain', head: '凝縮', nodes: ['気', '液'] });
  });
});

describe('解き方に添える図', () => {
  it('言葉が出てくる単元の図だけを選ぶ', () => {
    expect(pickFigure('電気泳動と等電点', '', 'chem_polymer_ch03')).toBe('Electrophoresis');
    expect(pickFigure('ろ過の操作', '', 'chem_basic_matter_ch02')).toBe('Filtration');
    expect(pickFigure('沈殿をろ過する', '', 'chem_inorganic_ch12')).toBeUndefined();
  });
  it('大問の題だけが合う図は、小問が同じ話題のときだけ出す', () => {
    expect(pickFigure('収率の計算', '塩素の発生と精製の装置', 'chem_inorganic_ch02')).toBeUndefined();
    expect(pickFigure('塩素の精製は水から濃硫酸', '塩素の発生と精製の装置', 'chem_inorganic_ch02')).toBe('ApparatusChlorine');
  });
  it('指定する図はすべて存在する', () => {
    for (const id of FIGURE_NAMES) expect(FIGURE_IDS.has(id), id).toBe(true);
  });
});

it('解き方に出す図は、どれも単体で描画できる', () => {
  for (const id of new Set(FIGURE_NAMES)) {
    expect(renderToStaticMarkup(createElement(Figure, { id })).length, id).toBeGreaterThan(200);
  }
});
