import { describe, expect, it } from 'vitest';
import { ALL_CHEM_CHAPTER_SPECS } from '../src/chemistry/curriculumAdapter';
import { CHEM_MOCK_EXAMS } from '../src/chemistry/materials/mockExams';
import type { ChemSubItem } from '../src/chemistry/types';

const unit: ChemSubItem[] = ALL_CHEM_CHAPTER_SPECS.flatMap(c => c.problems).flatMap(p => p.subItems);
const mock = CHEM_MOCK_EXAMS.flatMap(e => e.sections.flatMap(s => s.items)) as unknown as ChemSubItem[];

/** 後ろの（補足）が片方にだけ付いた値は、同じ内容とみなす */
const sameValue = (a: string, b: string) => a === b || a.startsWith(`${b}（`) || b.startsWith(`${a}（`);
const columns = (choice: string) => choice.split('／').map(s => s.trim());
const length = (s: string) => [...s.replace(/\$|\\ce|\\text|[{}\\^_\s]/g, '')].length;

describe('選択肢の整合', () => {
  const all = [...unit, ...mock];

  it('同じ設問に同じ選択肢が2つない', () => {
    expect(all.filter(s => new Set(s.choices).size !== s.choices.length).map(s => s.id)).toEqual([]);
  });

  it('自動で足した組合せ選択肢が、正解と同じ内容にならない', () => {
    const bad = all.filter(s => !s.multiAnswer && s.choices.some((choice, i) => {
      if (i === s.answer || !s.reasons[i]?.includes('組合せ問題は要素が')) return false;
      const wrong = columns(choice);
      const right = columns(s.choices[s.answer]!);
      return wrong.length === right.length && wrong.every((v, k) => sameValue(v, right[k]!));
    }));
    expect(bad.map(s => s.id)).toEqual([]);
  });

  it.each([['単元', unit], ['模試', mock]])('%s: 目立って長い選択肢が正解に偏らない', (_name, items) => {
    let outliers = 0;
    let correct = 0;
    for (const s of items) {
      if (s.multiAnswer) continue;
      const lengths = s.choices.map(length);
      const [first, second] = [...lengths].sort((a, b) => b - a) as [number, number];
      if (first < second * 1.2 || first - second < 6) continue;
      outliers++;
      if (lengths[s.answer] === first) correct++;
    }
    expect(correct / outliers).toBeLessThan(0.4);
  });
});
