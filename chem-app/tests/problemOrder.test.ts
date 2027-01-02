import { describe, expect, it } from 'vitest';
import { ALL_CHEM_CHAPTER_SPECS } from '../src/chemistry/curriculumAdapter';
import { PROBLEM_ORDER, orderKeyOf } from '../src/chemistry/problemOrder';

describe('大問の基礎→発展順', () => {
  it('全単元の大問が順序表と一対一で、その順に並ぶ（段階問題は先頭）', () => {
    for (const ch of ALL_CHEM_CHAPTER_SPECS) {
      const suffixes = ch.problems.map(p => p.id.slice(ch.id.length + 1));
      const steps = suffixes.filter(s => /^s\d+$/.test(s));
      const listed = PROBLEM_ORDER[orderKeyOf(ch.id)]?.split(' ') ?? [];
      expect(suffixes, ch.id).toEqual([...steps, ...listed]);
    }
  });
});
