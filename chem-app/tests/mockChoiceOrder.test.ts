import { describe, expect, it } from 'vitest';
import { CHEM_MOCK_EXAMS } from '../src/chemistry/materials/mockExams';
import { MOCK_CHOICE_ORDER, reorderMockItem } from '../src/chemistry/mockChoiceOrder';
import { parseMockState } from '../src/chemistry/mockProgress';
import type { ChemMockItem } from '../src/chemistry/types';

const items = CHEM_MOCK_EXAMS.flatMap(e => e.sections.flatMap(s => s.items));

describe('模試の選択肢の並び替え', () => {
  it('表の設問がすべて存在し、並びは選択肢の入れ替えになっている', () => {
    for (const [id, order] of Object.entries(MOCK_CHOICE_ORDER)) {
      const item = items.find(i => i.id === id);
      expect(item, id).toBeDefined();
      expect([...order].sort(), id).toEqual(item!.choices.map((_, i) => i));
      expect(item!.multiAnswer, id).toBeUndefined();
    }
  });

  it('正解と理由が一緒に動き、手順番号と「①〜④」は変えない', () => {
    const before = {
      id: 'x', stem: '', points: 1, answer: 0,
      choices: ['a', 'b', 'c', 'd'], reasons: ['A', 'B', 'C', 'D'],
      explanation: '① ①〜④を比べる。\n② よって ① が正解（①）。',
      steps: ['① 条件を確認する', '② ①を選ぶ'],
    } as unknown as ChemMockItem;
    const after = reorderMockItem(before, [1, 0, 2, 3]) as ChemMockItem & { explanation: string };
    expect(after.choices[after.answer]).toBe('a');
    expect(after.reasons[after.answer]).toBe('A');
    expect(after.explanation).toBe('① ①〜④を比べる。\n② よって ② が正解（②）。');
    expect(after.steps).toEqual(['① 条件を確認する', '② ②を選ぶ']);
  });

  it('どの模試も、同じ番号を選び続けて半分を超える点は取れない', () => {
    for (const exam of CHEM_MOCK_EXAMS) {
      const list = exam.sections.flatMap(s => s.items);
      const total = list.reduce((sum, i) => sum + i.points, 0);
      for (let pos = 0; pos < 6; pos++) {
        const got = list.filter(i => !i.multiAnswer && i.answer === pos).reduce((sum, i) => sum + i.points, 0);
        expect(got / total, `${exam.id} の ${pos + 1} 番`).toBeLessThanOrEqual(0.5);
      }
    }
  });

  it('6択の正解が特定の番号に集まらない', () => {
    const six = items.filter(i => !i.multiAnswer && i.choices.length === 6);
    for (let pos = 0; pos < 6; pos++) {
      expect(six.filter(i => i.answer === pos).length / six.length, `${pos + 1} 番`).toBeLessThanOrEqual(0.3);
    }
  });

  it('並び替え前に保存した解答は、一度だけ今の位置へ移す', () => {
    const [id, order] = Object.entries(MOCK_CHOICE_ORDER).find(([, o]) => o[0] !== 0)!;
    const answers = { [id]: order[0]! };
    const legacy = JSON.stringify({
      version: 1,
      sessions: { e: { examId: 'e', answers, writing: {}, flags: [], elapsedSec: 0, timed: false, limitSec: 1800, currentIndex: 0, updatedAt: 1 } },
      history: { e: [{ examId: 'e', answers }] },
    });
    const once = parseMockState(legacy);
    expect(once.sessions.e!.answers[id]).toBe(0);
    expect(once.history.e![0]!.answers[id]).toBe(0);
    expect(parseMockState(JSON.stringify(once))).toEqual(once);
  });
});
