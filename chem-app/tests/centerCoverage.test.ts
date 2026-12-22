import { describe, expect, it } from 'vitest';
import { CENTER_COVERAGE, coverageSummary, groupCoverageByChapter } from '../src/chemistry/centerCoverage';
import { ALL_CHEM_CHAPTER_SPECS } from '../src/chemistry/curriculumAdapter';
import { CENTER_KYOTSU_TRAPS } from '../src/chemistry/pastExamAnalysis';

describe('無機 過去問99問 網羅マップ', () => {
  const chapterIds = new Set(ALL_CHEM_CHAPTER_SPECS.map(c => c.id));
  const problemIds = new Set(ALL_CHEM_CHAPTER_SPECS.flatMap(c => c.problems.map(p => p.id)));

  it('台帳は 1〜99 の連番で重複がない', () => {
    expect(CENTER_COVERAGE).toHaveLength(99);
    expect(CENTER_COVERAGE.map(e => e.no)).toEqual(Array.from({ length: 99 }, (_, i) => i + 1));
  });

  it('参照する単元・演習問題がすべて実在し、無機コースに属する', () => {
    for (const e of CENTER_COVERAGE) {
      expect(chapterIds.has(e.chapterId), `chapter ${e.chapterId} (#${e.no})`).toBe(true);
      expect(e.chapterId.startsWith('chem_inorganic_')).toBe(true);
      expect(e.problemIds.length, `#${e.no} に演習が紐づいていない`).toBeGreaterThanOrEqual(1);
      for (const pid of e.problemIds) expect(problemIds.has(pid), `problem ${pid} (#${e.no})`).toBe(true);
    }
  });

  it('図・グラフ論点には図の種別が明記され、集計が総数と一致する', () => {
    for (const e of CENTER_COVERAGE.filter(x => x.kind === 'figure')) expect(e.figureNote).toBeTruthy();
    const s = coverageSummary();
    expect(s.byKind.knowledge + s.byKind.calc + s.byKind.figure).toBe(99);
    expect(groupCoverageByChapter().reduce((n, g) => n + g.entries.length, 0)).toBe(99);
  });

  it('ひっかけ集の単元IDも実在する', () => {
    for (const t of CENTER_KYOTSU_TRAPS) expect(chapterIds.has(t.chapterId), t.id).toBe(true);
  });
});
