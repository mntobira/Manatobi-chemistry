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
