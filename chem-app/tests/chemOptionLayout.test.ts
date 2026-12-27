import { describe, expect, it } from 'vitest';
import { breakItems, breakSlashes, optionLayout, splitNote, splitOption } from '../src/components/chemOptionLayout';

describe('選択肢は区切り記号で並べない', () => {
  it('「／」と全角空白で続く項目を分ける', () => {
    expect(splitOption('A：黒鉛　／　C：食塩　／　D：塩化水素　F：石英')).toEqual(['A：黒鉛', 'C：食塩', 'D：塩化水素', 'F：石英']);
  });
  it('割り算の「／」は分けない', () => {
    expect(splitOption('100cVM／W')).toEqual(['100cVM／W']);
    expect(breakSlashes('純度は 100cVM／W')).toBe('純度は 100cVM／W');
  });
  it('解説の区切りは改行にする（引用の中は読点）', () => {
    expect(breakSlashes('(1) 式を立てる ／ (2) 代入する')).toBe('(1) 式を立てる\n(2) 代入する');
    expect(breakSlashes('（「x = 1　／　y = 2」は不適）')).toBe('（「x = 1、y = 2」は不適）');
  });
  it('そろった組合せは表にする', () => {
    const layout = optionLayout(['A：ア　／　B：イ', 'A：イ　／　B：ア']);
    expect(layout).toMatchObject({ kind: 'table', heads: ['A', 'B'], rows: [['ア', 'イ'], ['イ', 'ア']] });
    expect(optionLayout(['水', '氷'])).toBeNull();
  });
  it('文中の A：B：と末尾の反応式は次の行へ', () => {
    expect(breakItems('次の操作。A：加熱する。B：冷却する。')).toBe('次の操作。\nA：加熱する。\nB：冷却する。');
    expect(splitNote('硝酸が生じる（2NO₂ + H₂O → HNO₃ + HNO₂）')).toEqual(['硝酸が生じる', '（2NO₂ + H₂O → HNO₃ + HNO₂）']);
  });
});

describe('全角空白で横に並べた組合せ・式の改行（2026-12-27）', () => {
  it('かっこ付きの記号でも項目ごとに分かれる', () => {
    expect(splitOption('A（陽極側）：グルタミン酸\u3000B（原点）：アラニン\u3000C（陰極側）：リシン'))
      .toEqual(['A（陽極側）：グルタミン酸', 'B（原点）：アラニン', 'C（陰極側）：リシン']);
  });
  it('項目名つき・丸数字・(ア) の組合せを分ける', () => {
    expect(splitOption('亜鉛板：6.5 g 減少\u3000銅板：6.4 g 増加')).toEqual(['亜鉛板：6.5 g 減少', '銅板：6.4 g 増加']);
    expect(splitOption('① pH = 2.54\u3000② pH = 4.56')).toEqual(['① pH = 2.54', '② pH = 4.56']);
    expect(splitOption('(ア) 12.3\u3000(イ) 12.0\u3000(ウ) 5.0')).toEqual(['(ア) 12.3', '(イ) 12.0', '(ウ) 5.0']);
    expect(splitOption('b = 4,\u3000e = 2')).toEqual(['b = 4', 'e = 2']);
  });
  it('説明の文は分けない', () => {
    const s = 'H₂O(液) → H₂O(気)\u3000ΔH = +44 kJ のように蒸発は吸熱変化である';
    expect(splitOption(s)).toEqual([s]);
  });
  it('式の後ろの定数は次の行にし、「= 値 単位」は切らない', () => {
    expect(breakItems('第1段階：G⁺ ⇄ G± + H⁺\u3000\u3000K₁ = 4.0×10⁻³ mol/L'))
      .toBe('第1段階：G⁺ ⇄ G± + H⁺\nK₁ =\u00a04.0×10⁻³\u00a0mol/L');
  });
});
