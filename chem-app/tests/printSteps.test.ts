import { describe, expect, it } from 'vitest';
import { ALL_CHEM_CHAPTER_SPECS } from '../src/chemistry/curriculumAdapter';
import { REMOVED_QUESTIONS } from '../src/chemistry/removedQuestions.data';
import { PRINT_STEPS } from '../src/chemistry/materials/units/printSteps';
import { diagramOf } from '../src/components/explanation/explainDiagram';

const unit = ALL_CHEM_CHAPTER_SPECS.flatMap(c => c.problems).flatMap(p => p.subItems);

describe('設問ごとの解き方の流れ', () => {
  it('定型の「使う知識を決める」が残っていない', () => {
    const left = unit.filter(s => `${s.explanation}${(s.steps ?? []).join('')}`.includes('使う知識を決める'));
    expect(left.map(s => s.id)).toEqual([]);
  });

  it('書いた解き方は、すべて実在する設問に使われている', () => {
    const unused = Object.entries(PRINT_STEPS)
      .filter(([id, steps]) => !(id in REMOVED_QUESTIONS) && unit.find(s => s.id === id)?.steps?.join() !== steps.join())
      .map(([id]) => id);
    expect(unused).toEqual([]);
  });

  it('並べ替わる選択肢を番号で指さない', () => {
    const bad = Object.entries(PRINT_STEPS).filter(([, steps]) => /[①-⑥]/.test(steps.join('')));
    expect(bad.map(([id]) => id)).toEqual([]);
  });
});

describe('解説の図で、比の「：」を見出しの区切りにしない', () => {
  it.each([
    ['比は2：1。', '2：1'],
    ['5x＝2yより、x：y＝2：5。', 'x：y＝2：5'],
    ['M：(M＋16)＝1：1.4より40。', 'M：(M＋16)＝1：1.4'],
  ])('%s', (text, ratio) => {
    expect(JSON.stringify(diagramOf(text))).toContain(ratio);
  });

  it('見出しの「：」はこれまでどおり分ける', () => {
    expect(diagramOf('酸化剤：相手から電子を奪う。')[0]).toMatchObject({ head: '酸化剤' });
  });
});
