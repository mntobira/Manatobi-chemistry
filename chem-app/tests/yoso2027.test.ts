import { describe, expect, it } from 'vitest';
import { ALL_CHEM_CHAPTER_SPECS } from '../src/chemistry/curriculumAdapter';
import {
  TOPIC_CHAPTERS,
  YOSO_DAIMON,
  YOSO_PRIORITY,
  YOSO_TOPICS,
  YOSO_UNITS,
  courseOfChapter,
} from '../src/chemistry/yoso2027';

describe('共通テスト2027予想データ', () => {
  it('単元は19、細目は38で、順位が1から連番', () => {
    expect(YOSO_UNITS).toHaveLength(19);
    expect(YOSO_TOPICS).toHaveLength(38);
    expect(YOSO_TOPICS.map(t => t.rank)).toEqual(YOSO_TOPICS.map((_, i) => i + 1));
  });

  it('大問は1〜5で、各8行', () => {
    expect(YOSO_DAIMON.map(d => d.no)).toEqual([1, 2, 3, 4, 5]);
    for (const d of YOSO_DAIMON) expect(d.rows).toHaveLength(8);
  });

  it('単元への対応づけは、実在する章だけを指す', () => {
    const ids = new Set(ALL_CHEM_CHAPTER_SPECS.map(c => c.id));
    for (const [topic, links] of Object.entries(TOPIC_CHAPTERS)) {
      expect(links.length, topic).toBeGreaterThan(0);
      for (const l of links) {
        expect(ids.has(l.chapterId), `${topic}: ${l.chapterId}`).toBe(true);
        expect(courseOfChapter(l.chapterId)).toMatch(/^chem_/);
      }
    }
  });

  it('優先順位ブロックA〜Dが揃っている', () => {
    expect(YOSO_PRIORITY.map(b => b.id)).toEqual(['A', 'B', 'C', 'D']);
  });
});
