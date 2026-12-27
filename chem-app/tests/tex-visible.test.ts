import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { formatText } from '../src/utils/textFormatter';
import { plainMath } from '../src/chemistry/summaryText';
import { ALL_CHEM_CHAPTER_SPECS } from '../src/chemistry/curriculumAdapter';
import { CHEM_MOCK_EXAMS } from '../src/chemistry/materials/mockExams';

/** TeX の命令や ^{ } _{ } が、そのまま画面の文字になっていないかを全教材で調べる */
const RAW_TEX = /\\[A-Za-z]{2,}|[_^]\{/;

const visibleText = (source: string) =>
  renderToStaticMarkup(createElement('div', null, formatText(source)))
    .replace(/<math[\s\S]*?<\/math>/g, '') // KaTeX の読み上げ用 MathML は元の式を持つので除く
    .replace(/<[^>]*>/g, '');

function rawStrings(value: unknown, path: string, out: string[]) {
  if (typeof value === 'string') {
    if (RAW_TEX.test(value) && RAW_TEX.test(visibleText(value))) out.push(`${path}: ${value.slice(0, 80)}`);
  } else if (Array.isArray(value)) value.forEach((v, i) => rawStrings(v, `${path}[${i}]`, out));
  else if (value && typeof value === 'object') for (const [k, v] of Object.entries(value)) rawStrings(v, `${path}.${k}`, out);
}

describe('数式の表示', () => {
  it('単元と模試のどの文章にも、生の TeX が出ない', () => {
    const out: string[] = [];
    for (const chapter of ALL_CHEM_CHAPTER_SPECS) rawStrings(chapter, chapter.id, out);
    for (const exam of CHEM_MOCK_EXAMS) rawStrings(exam, exam.id, out);
    expect(out).toEqual([]);
  }, 60_000);

  it('検索の抜粋でも、ln や矢印などの記号が消えない', () => {
    expect(plainMath(String.raw`$\ln 2 \approx 0.693$, $A \rightarrow B$, $\Delta M$`)).toBe('ln 2 ≈ 0.693, A → B, Δ M');
  });
});
