import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { STUDY_CATALOG } from '../src/data/studyCatalog';

const css = readFileSync(new URL('../src/components/study-catalog.css', import.meta.url), 'utf8');

describe('教材カタログの下段カード', () => {
  const lower = STUDY_CATALOG[0]!.contents.filter(c => c.section === 'memorize');

  it('下段は通し模試と用語・反応式帳の2つだけ', () => {
    expect(lower.map(c => c.id)).toEqual(['chem_mock', 'chem_wordbook']);
    expect(STUDY_CATALOG[0]!.contents.some(c => ['pastAnalysis', 'writing', 'vocabQuiz'].includes(c.action.kind))).toBe(false);
  });

  it('2枚はスマホで全幅・PCで半分ずつ', () => {
    const tail = css.slice(css.lastIndexOf('/* 下段は'));
    expect(tail).toContain('grid-column: 1 / -1');
    expect(tail).toContain('grid-column-end: span 6');
  });
});
