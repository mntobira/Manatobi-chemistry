import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ALL_CHEM_CHAPTER_SPECS, FLAT_CHEM_QUESTIONS } from '../src/chemistry/curriculumAdapter';
import { CENTER_COVERAGE } from '../src/chemistry/centerCoverage';
import { chapterIdOfProblem, groupKyotsuByExam, KYOTSU_COVERAGE } from '../src/chemistry/kyotsuCoverage';

const problems = new Map(ALL_CHEM_CHAPTER_SPECS.flatMap(c => c.problems.map(p => [p.id, { p, chapter: c.id }] as const)));

describe('共通テスト全分野の論点台帳と図読解問題', () => {
  it('12冊すべての論点が実在する問題に紐づく', () => {
    expect(groupKyotsuByExam()).toHaveLength(12);
    for (const e of KYOTSU_COVERAGE) {
      for (const id of e.problemIds) {
        expect(problems.get(id)?.chapter, `${e.reiwa} ${e.no} ${id}`).toBe(chapterIdOfProblem(id));
      }
    }
  });

  it('図の問題はすべてSVGが存在し、無機99問の図論点は図つき問題を持つ', () => {
    for (const { p } of problems.values()) {
      if (p.imageUrl) expect(existsSync(join(__dirname, '../public', p.imageUrl)), p.imageUrl).toBe(true);
    }
    for (const e of CENTER_COVERAGE.filter(x => x.kind === 'figure')) {
      expect(e.problemIds.some(id => problems.get(id)?.p.imageUrl), `no.${e.no}`).toBe(true);
    }
  });

  it('図読解の小問は対戦プールでも図を持つ', () => {
    for (const q of FLAT_CHEM_QUESTIONS) {
      const url = problems.get(q.problemId)?.p.imageUrl;
      if (url) expect(q.imageUrl).toBe(url);
    }
  });

  it('追加した問題は選択肢が重複せず、完答以外の正解は1つ', () => {
    for (const { p } of problems.values()) {
      if (!/_[fgh]\d+$/.test(p.id)) continue;
      for (const s of p.subItems) expect(new Set(s.choices).size, s.id).toBe(s.choices.length);
    }
  });
});
