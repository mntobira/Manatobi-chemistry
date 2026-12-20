import { describe, expect, it } from 'vitest';
import {
  columnTones,
  prettify,
  splitFormulaLines,
  splitSteps,
  subscriptize,
} from '../src/chemistry/summaryFormat';

describe('summaryFormat（表示だけの整形）', () => {
  it('下付き記法を <sub> にする／LaTeX は触らない', () => {
    expect(subscriptize('P_全 = P_A + P_B')).toBe('P<sub>全</sub> = P<sub>A</sub> + P<sub>B</sub>');
    expect(subscriptize('C_nH_{2n+2}')).toBe('C<sub>n</sub>H<sub>2n+2</sub>');
    expect(subscriptize('H_2O')).toBe('H<sub>2</sub>O');
    expect(subscriptize('$P_全$')).toBe('$P_全$');
  });

  it('矢印をそろえる', () => {
    expect(prettify('A->B')).toBe('A → B');
  });

  it('／ は括弧の外で、空白が隣り合うときだけ分ける', () => {
    expect(splitFormulaLines('PV = nRT ／ M = wRT/(PV)')).toEqual(['PV = nRT', 'M = wRT/(PV)']);
    expect(splitFormulaLines('A（x ／ y） ／ B')).toEqual(['A（x ／ y）', 'B']);
    expect(splitFormulaLines('A／B')).toEqual(['A／B']);
  });

  it('⇒ でステップに分ける', () => {
    expect(splitSteps('a ⇒ b ⇒ c')).toEqual(['a', 'b', 'c']);
  });

  it('列見出しから色を決める（1列目は常に neutral）', () => {
    expect(columnTones(['誤答', '正しい考え方', '誤答パターン', '補足'])).toEqual([
      'neutral',
      'good',
      'bad',
      'neutral',
    ]);
  });

  it('表現のゆれ（トラップ／誤操作／つまずき／推奨 など）でも色分けする', () => {
    expect(columnTones(['場面', '正しい物理的処理', '絶対に避けるべき誤答パターン'])).toEqual(['neutral', 'good', 'bad']);
    expect(columnTones(['チェック項目', '正しい操作・選択', '誤操作がダメな理由（共テ頻出！）'])).toEqual(['neutral', 'good', 'bad']);
    expect(columnTones(['反応名', '加える試薬', '★反応する構造部位と超重要トラップ！'])).toEqual(['neutral', 'neutral', 'bad']);
    expect(columnTones(['パターン', '代表反応式', 'つまずきやすい急所'])).toEqual(['neutral', 'neutral', 'bad']);
    expect(columnTones(['器具名', '主な役割', 'もし洗浄を逆にしたらどう狂うか？'])).toEqual(['neutral', 'neutral', 'bad']);
    expect(columnTones(['元素', '単体', 'ハロゲン化水素 HX'])).toEqual(['neutral', 'neutral', 'neutral']);
  });
});
