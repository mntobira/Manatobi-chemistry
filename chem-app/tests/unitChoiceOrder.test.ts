import { describe, expect, it } from 'vitest';
import { ALL_CHEM_CHAPTER_SPECS, chemOriginalSubQuestion, chemProblemToCurriculum } from '../src/chemistry/curriculumAdapter';
import { applyUnitChoiceOrder, commentaryMarks } from '../src/chemistry/unitChoiceOrder';
import { UNIT_CHOICE_SWAPS } from '../src/chemistry/unitChoiceOrder.table';
import { currentNumbers, migrateUnitChoiceStorage } from '../src/chemistry/unitChoiceSaved';

import { REMOVED_QUESTIONS } from '../src/chemistry/removedQuestions.data';
const problems = ALL_CHEM_CHAPTER_SPECS.flatMap(c => c.problems);
const subs = problems.flatMap(p => p.subItems);
const swapped = subs.filter(s => UNIT_CHOICE_SWAPS[s.id.replace(/^chem_/, '')]);
const sample = swapped[0]!;
const [from, to] = [...UNIT_CHOICE_SWAPS[sample.id.replace(/^chem_/, '')]!].map(Number) as [number, number];

describe('単元問題の選択肢の並び替え', () => {
  it('表のすべての行が、いまの問題の正解と対応している', () => {
    // 重複として非表示にした小問の行は、復元できるよう表に残している
    const shown = Object.keys(UNIT_CHOICE_SWAPS).filter(k => !(`chem_${k}` in REMOVED_QUESTIONS));
    expect(swapped.length).toBe(shown.length);
    for (const s of swapped) {
      const [a, b] = [...UNIT_CHOICE_SWAPS[s.id.replace(/^chem_/, '')]!].map(Number);
      expect(s.multiAnswer, s.id).toBeUndefined();
      expect(a, s.id).toBe(s.answer);
      expect(b, s.id).toBeLessThan(s.choices.length);
    }
  });

  it('正解の文と、選択肢ごとの理由の対応は変わらない', () => {
    for (const s of swapped) {
      const next = applyUnitChoiceOrder(s);
      expect(next.answer, s.id).not.toBe(s.answer);
      expect(next.choices[next.answer], s.id).toBe(s.choices[s.answer]);
      expect([...next.choices].sort(), s.id).toEqual([...s.choices].sort());
      for (const [i, choice] of next.choices.entries()) {
        const before = s.choices.indexOf(choice);
        expect(next.reasons[i]!.replace(/[①-⑥]/g, ''), s.id).toBe(s.reasons[before]!.replace(/[①-⑥]/g, ''));
      }
    }
  });

  it('「①×」のような選択肢ごとの判定が書かれた問題は並び替えない', () => {
    const bad = swapped.filter(s => [s.explanation, ...(s.steps ?? [])].some(t => /[①-⑥]\s*[○◯×✕△]/.test(t)));
    expect(bad.map(s => s.id)).toEqual([]);
  });

  it('並び替える問題の解説に、判断できない丸数字や正解と食い違う番号がない', () => {
    for (const s of swapped) {
      const marks = commentaryMarks(s).flat();
      expect(marks.filter(m => m.kind === 'unknown'), s.id).toEqual([]);
      expect(marks.filter(m => m.kind === 'answer' && m.n !== s.answer), s.id).toEqual([]);
    }
  });

  it('4択の正解番号が1か所に偏らない', () => {
    const count = [0, 0, 0, 0];
    for (const s of subs) if (!s.multiAnswer && s.choices.length === 4) count[applyUnitChoiceOrder(s).answer]!++;
    const total = count.reduce((a, b) => a + b);
    for (const n of count) {
      expect(n / total).toBeGreaterThan(0.2);
      expect(n / total).toBeLessThan(0.3);
    }
  });

  it('学習画面は並び替え後、対戦の振り返りは元の並び', () => {
    const problem = problems.find(p => p.subItems.includes(sample))!;
    const view = chemProblemToCurriculum(problem).subQuestions.find(q => q.id === sample.id)!;
    expect(view.correctAnswer).toBe(String(to + 1));
    expect(view.optionTexts![to]).toBe(sample.choices[from]);
    expect(chemOriginalSubQuestion(sample.id)!.correctAnswer).toBe(String(from + 1));
  });

  it('正解番号を持つ記録は1回だけ直り、番号以外の記録は変えない', () => {
    const n = currentNumbers(sample.id, String(from + 1), String(to + 1))!;
    expect(n).toEqual({ correct: String(to + 1), picked: String(from + 1) });
    expect(currentNumbers(sample.id, n.correct, n.picked)).toBeNull();
    expect(currentNumbers(sample.id, sample.choices[from])).toBeNull();
    expect(currentNumbers(undefined, '1')).toBeNull();
  });

  it('保存した解答と消去の印を1回だけ移す', () => {
    const data = new Map<string, string>([
      ['quiz_answers_x_practice', JSON.stringify({ [sample.id]: String(from + 1), other: '2' })],
      ['quiz_elim_x_practice', JSON.stringify({ [sample.id]: [String(to + 1)] })],
    ]);
    const store = {
      get length() { return data.size; },
      key: (i: number) => [...data.keys()][i] ?? null,
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => { data.set(k, v); },
    } as Storage;
    migrateUnitChoiceStorage(store);
    migrateUnitChoiceStorage(store);
    expect(JSON.parse(data.get('quiz_answers_x_practice')!)).toEqual({ [sample.id]: String(to + 1), other: '2' });
    expect(JSON.parse(data.get('quiz_elim_x_practice')!)).toEqual({ [sample.id]: [String(from + 1)] });
  });
});
