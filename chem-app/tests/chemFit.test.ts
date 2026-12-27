import { describe, expect, it } from 'vitest';
import { optionSplits, splitUnits, transposeWide } from '../src/components/chemFit';

describe('splitUnits', () => {
  it('文と行で区切り、つなげると元の文になる', () => {
    const text = '水を加えた。次に加熱した。\n結果を示す。';
    expect(splitUnits(text)).toEqual([['水を加えた。', '次に加熱した。'], ['結果を示す。']]);
  });
  it('かっこ・数式・太字・タグの途中では切らない', () => {
    for (const s of ['「これは。そうだ」とする', '$a。b$ を使う', '**重要。必須**の点', '<u>下線。部</u>を問う']) {
      expect(splitUnits(s)).toEqual([[s]]);
    }
  });
});

describe('transposeWide', () => {
  it('列が多く行が少ない表は、中身を変えずに縦横を入れ替える', () => {
    const t = { caption: '表1', headers: ['時刻', '1', '2', '3', '4', '5'], rows: [['温度', '20', '21', '22', '23', '24']] };
    expect(transposeWide(t)).toEqual({
      caption: '表1',
      headers: ['時刻', '温度'],
      rows: [['1', '20'], ['2', '21'], ['3', '22'], ['4', '23'], ['5', '24']],
    });
  });
  it('列の少ない表や行の多い表はそのまま', () => {
    const t = { headers: ['a', 'b', 'c', 'd', 'e', 'f'], rows: [['1'], ['2'], ['3'], ['4']] };
    expect(transposeWide(t)).toBe(t);
  });
});

describe('optionSplits', () => {
  it('選択肢のタブは2つまで。1個だけのタブは作らない', () => {
    expect(optionSplits(4)).toEqual([[4], [2, 2]]);
    expect(optionSplits(5)).toEqual([[5], [3, 2], [2, 3]]);
    expect(optionSplits(6).every(s => s.length <= 2 && s.every(k => k >= 2))).toBe(true);
    expect(optionSplits(6, 3).at(-1)).toEqual([2, 2, 2]);
  });
});
