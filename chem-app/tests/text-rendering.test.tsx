import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { ALL_CHEM_CHAPTER_SPECS } from '../src/chemistry/curriculumAdapter';
import { formatText } from '../src/utils/textFormatter';

const html = (text: string) => renderToStaticMarkup(<>{formatText(text)}</>);
/** 画面に文字として見える部分だけを取り出す（KaTeX の読み上げ属性などは除く） */
const visible = (text: string) => html(text).replace(/<[^>]*>/g, '');

const allStrings = () => ALL_CHEM_CHAPTER_SPECS.flatMap((chapter) => chapter.problems.flatMap((problem) => [
  problem.stem,
  ...problem.surroundingKnowledge,
  ...problem.subItems.flatMap((sub) => [
    sub.prompt ?? '', sub.explanation, sub.printRule ?? '', ...sub.choices, ...sub.reasons, ...(sub.steps ?? []),
  ]),
]));

describe('問題文の組版', () => {
  it('英字・日本語の添字が「_」のまま表示されない', () => {
    const left = allStrings().filter((text) => text.includes('_') && /_/.test(visible(text).replace(/_{2,}/g, '')));
    expect(left.slice(0, 5)).toEqual([]);
  });

  it('添字を下付きにしても分数は崩れない', () => {
    expect(visible('V_A/T_A')).toBe('VATA');
    expect(html('V_A/T_A')).toContain('border-b');
    expect(html('C_nH_{2n+2}')).not.toContain('_{');
    expect(visible('pass_cnt')).toContain('_');
  });

  it('原子量の但し書きだけを囲み、U = 1 や pH = 7 は本文のまま', () => {
    const pill = 'rounded-lg inline-block';
    expect(html('（H=1.0, C=12, O=16）')).toContain(pill);
    expect(html('(Na = 23)')).toContain(pill);
    for (const note of ['（U = 1）', '（pH = 7）', '(Z=12)', '（x = 1）', '（M=17）']) {
      expect(html(note)).not.toContain(pill);
    }
  });

  it('組合せ問題の自動の誤答理由に、別の項目が混ざらない', () => {
    const broken = ALL_CHEM_CHAPTER_SPECS.flatMap((chapter) => chapter.problems.flatMap((problem) => (
      problem.subItems.flatMap((sub) => sub.reasons.slice(sub.baseChoiceCount ?? sub.reasons.length).filter((reason) => (
        /「[^」]*：[^」]*」(?:ではなく|が正しい)/.test(reason)
      )))
    )));
    expect(broken).toEqual([]);
  });
});
