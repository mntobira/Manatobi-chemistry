import { describe, expect, it } from 'vitest';
import { ALL_CHEM_CHAPTER_SPECS } from '../src/chemistry/curriculumAdapter';
import { CHEM_MOCK_EXAMS } from '../src/chemistry/materials/mockExams';
import { THINKING_QUESTION_IDS, questionKindOf } from '../src/chemistry/questionKind';

const allIds = new Set<string>([
  ...ALL_CHEM_CHAPTER_SPECS.flatMap(c => c.problems.flatMap(p => p.subItems.map(s => s.id))),
  ...CHEM_MOCK_EXAMS.flatMap(e => e.sections.flatMap(s => s.items.map(i => i.id))),
]);

describe('問題の分類', () => {
  it('思考力に指定した番号はすべて実在する', () => {
    expect([...THINKING_QUESTION_IDS].filter(id => !allIds.has(id))).toEqual([]);
  });
  it('指定の無い問題は知識', () => {
    expect(questionKindOf('chem_unknown')).toBe('knowledge');
  });
});
