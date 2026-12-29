/**
 * 模試の選択肢の並び替え（非破壊）
 * ------------------------------------------------------------
 * 正解が①に偏ると、解かなくても点が取れてしまう。元の問題データは変えず、
 * 下の表に載せた設問だけ選択肢と理由を並び替え、解説中の「（①）」などの番号も合わせる。
 * 手順の番号（①②③…）は選択肢の番号ではないので、そのまま残す。
 *
 * 表を変えると保存済みの解答がずれる。変えるときは MOCK_CHOICE_REV を上げ、移し替えも足すこと。
 */
import type { ChemMockItem } from './types';

export const MOCK_CHOICE_REV = 1;

const MARKS = '①②③④⑤⑥';
const RANGE = /[①-⑥]\s*[〜～]\s*[①-⑥]/g;
/** 行頭の丸数字でも、直後がこれらなら手順の番号ではなく選択肢を指している */
const POINTS_AT_CHOICE = /^[がをはとの・、〜～）)」』]/;

/** 解説の行頭にある ①②③… の手順番号の位置 */
export function numberingIn(text: string): Set<number> {
  const found = new Set<number>();
  let run: number[] = [];
  const flush = () => {
    if (run.length >= 2) run.forEach(at => found.add(at));
    run = [];
  };
  for (const m of text.matchAll(/(^|\n)([ \t\u3000]*)([①-⑥])/g)) {
    const at = m.index + m[1]!.length + m[2]!.length;
    if (POINTS_AT_CHOICE.test(text.slice(at + 1))) continue;
    const n = MARKS.indexOf(m[3]!);
    if (n === 0) flush();
    if (n === run.length) run.push(at);
  }
  flush();
  return found;
}

/** 解き方の手順は、先頭が順番どおりの丸数字ならそれが手順番号 */
export const stepNumbering = (step: string, i: number) =>
  new Set(step.startsWith(MARKS[i] ?? '?') && !POINTS_AT_CHOICE.test(step.slice(1)) ? [0] : []);

function renumber(text: string, to: (from: number) => number, keep: ReadonlySet<number>): string {
  const ranges = [...text.matchAll(RANGE)].map(m => [m.index, m.index + m[0].length] as const);
  return text.replace(/[①-⑥]/g, (mark, at: number) => {
    if (keep.has(at) || ranges.some(([a, b]) => at >= a && at < b)) return mark;
    return MARKS[to(MARKS.indexOf(mark))] ?? mark;
  });
}

/** 解説が番号で指している選択肢（手順番号と「①〜④」は除く） */
export function referencedChoices(item: ChemMockItem & { explanation: string }): Set<number> {
  const out = new Set<number>();
  const collect = (text: string, keep: ReadonlySet<number>) => {
    renumber(text, from => { out.add(from); return from; }, keep);
  };
  collect(item.explanation, numberingIn(item.explanation));
  item.steps?.forEach((s, i) => collect(s, stepNumbering(s, i)));
  item.reasons.forEach(r => collect(r, new Set()));
  return out;
}

/** order[新しい位置] = 元の位置 */
export function reorderMockItem(item: ChemMockItem, order: readonly number[]): ChemMockItem {
  if (item.multiAnswer || order.length !== item.choices.length) return item;
  const to = (from: number) => (order.includes(from) ? order.indexOf(from) : from);
  const { baseChoiceCount: _unused, ...rest } = item;
  return {
    ...rest,
    choices: order.map(i => item.choices[i]!),
    reasons: order.map(i => renumber(item.reasons[i]!, to, new Set())),
    answer: to(item.answer),
    explanation: renumber(item.explanation, to, numberingIn(item.explanation)),
    ...(item.steps ? { steps: item.steps.map((s, i) => renumber(s, to, stepNumbering(s, i))) } : {}),
  };
}

export function applyMockChoiceOrder(item: ChemMockItem): ChemMockItem {
  const order = MOCK_CHOICE_ORDER[item.id];
  return order ? reorderMockItem(item, order) : item;
}

/** 並び替え前に保存した解答を、今の位置へ移す */
export function migrateMockAnswers(answers: Record<string, number>): Record<string, number> {
  return Object.fromEntries(Object.entries(answers).map(([id, picked]) => {
    const at = MOCK_CHOICE_ORDER[id]?.indexOf(picked) ?? -1;
    return [id, at >= 0 ? at : picked];
  }));
}

export const MOCK_CHOICE_ORDER: Readonly<Record<string, readonly number[]>> = {
  chem_mock_basic_01_q9: [1, 2, 3, 0],
  chem_mock_basic_01_q6: [0, 3, 1, 2],
  chem_mock_basic_02_q7: [3, 2, 1, 0],
  chem_mock_basic_02_q2: [0, 2, 1, 3],
  chem_mock_adv_01_q4b: [3, 2, 1, 0],
  chem_mock_adv_01_q9: [3, 2, 1, 0],
  chem_mock_adv_01_q10: [3, 2, 1, 0],
  chem_mock_adv_01_q7: [0, 2, 3, 1],
  chem_mock_adv_01_q4: [1, 2, 3, 0],
  chem_mock_adv_02_q5: [2, 0, 1, 3],
  chem_mock_adv_02_q8: [0, 2, 3, 1],
  chem_mock_adv_02_q8b: [1, 2, 3, 4, 0, 5],
  chem_mock_basic_03_q8: [0, 2, 3, 4, 5, 1],
  chem_mock_adv_03_q8b: [1, 0, 2, 3],
  chem_mock_adv_03_q3: [0, 1, 3, 2],
  chem_mock_adv_03_q2b: [1, 2, 3, 0],
  chem_mock_adv_03_q5: [0, 2, 1, 3],
  chem_mock_adv_03_q10: [0, 2, 3, 1, 4, 5],
  chem_mock_basic_04_q9: [1, 2, 3, 0],
  chem_mock_basic_04_q1: [2, 0, 1, 3],
  chem_mock_basic_04_q7: [0, 2, 1, 3],
  chem_mock_basic_04_q6: [1, 2, 0, 3, 4, 5],
  chem_mock_basic_04_q2: [1, 2, 3, 4, 0, 5],
  chem_mock_adv_04_q3: [1, 2, 3, 0],
  chem_mock_adv_04_q1: [0, 1, 3, 2],
  chem_mock_adv_04_q7: [0, 2, 1, 3],
  chem_mock_adv_04_q8: [1, 0, 2, 3],
  chem_mock_adv_04_q6: [1, 2, 3, 0],
  chem_mock_adv_04_q14: [1, 2, 0, 3],
  chem_mock_adv_04_q10: [2, 0, 1, 3],
  chem_mock_adv_04_q12: [1, 2, 3, 4, 5, 0],
  chem_mock_basic_05_q2: [0, 2, 3, 1],
  chem_mock_basic_05_q5: [1, 2, 3, 0],
  chem_mock_basic_05_q10: [3, 0, 1, 2],
  chem_mock_adv_05_q4: [0, 2, 3, 1],
  chem_mock_adv_05_q11: [1, 2, 0, 3],
  chem_mock_adv_05_q5: [1, 2, 3, 0],
  chem_mock_adv_05_q7: [0, 1, 3, 2],
  chem_mock_adv_05_q12: [0, 2, 1, 3],
  chem_mock_adv_05_q14: [1, 2, 0, 3, 4, 5],
  chem_mock_adv_05_q10: [1, 2, 3, 0, 4, 5],
  chem_mock_basic_06_q10: [1, 2, 0, 3],
  chem_mock_basic_06_q1: [1, 0, 2, 3],
  chem_mock_basic_06_q2: [0, 2, 3, 1],
  chem_mock_basic_06_q5: [0, 1, 3, 2],
  chem_mock_basic_06_q9: [1, 0, 2, 3],
  chem_mock_basic_06_q4: [1, 2, 3, 4, 5, 0],
  chem_mock_adv_06_q6: [1, 0, 2, 3],
  chem_mock_adv_06_q9: [1, 2, 3, 0],
  chem_mock_adv_06_q11: [0, 3, 1, 2],
  chem_mock_adv_06_q12: [0, 1, 3, 2],
  chem_mock_adv_06_q8: [0, 1, 3, 2],
  chem_mock_adv_06_q4: [1, 2, 0, 3],
  chem_mock_adv_06_q5: [1, 2, 3, 4, 0, 5],
  chem_mock_adv_06_q10: [1, 0, 2, 3, 4, 5],
  chem_mock_basic_07_q8: [1, 0, 2, 3],
  chem_mock_basic_07_q10: [1, 2, 3, 0],
  chem_mock_basic_07_q2: [1, 0, 2, 3],
  chem_mock_basic_07_q1: [1, 2, 0, 3],
  chem_mock_basic_07_q7: [1, 2, 3, 0, 4, 5],
  chem_mock_adv_07_q4: [1, 2, 3, 0],
  chem_mock_adv_07_q9: [1, 0, 2, 3],
  chem_mock_adv_07_q3: [1, 0, 2, 3],
  chem_mock_adv_07_q1: [1, 2, 3, 0],
  chem_mock_adv_07_q2: [1, 2, 3, 0],
  chem_mock_adv_07_q13: [1, 0, 2, 3],
  chem_mock_basic_08_q10: [1, 2, 3, 0],
  chem_mock_basic_08_q1: [1, 0, 2, 3],
  chem_mock_basic_08_q4: [1, 2, 3, 0],
  chem_mock_adv_08_q9: [0, 1, 3, 2],
  chem_mock_adv_08_q8: [1, 0, 2, 3],
  chem_mock_adv_08_q7: [1, 2, 3, 0],
  chem_mock_adv_08_q12: [1, 0, 2, 3],
  chem_mock_adv_08_q14: [1, 2, 3, 0],
  chem_mock_adv_08_q13: [1, 2, 3, 0],
  chem_mock_adv_08_q11: [1, 2, 0, 3, 4, 5],
  chem_mock_adv_08_q10: [1, 2, 3, 4, 0, 5],
  chem_mock_basic_09_q1: [0, 2, 1, 3],
  chem_mock_basic_09_q9: [1, 2, 3, 0],
  chem_mock_basic_09_q10: [1, 2, 0, 3],
  chem_mock_basic_09_q5: [0, 2, 3, 1],
  chem_mock_basic_09_q2: [1, 2, 3, 4, 5, 0],
  chem_mock_basic_09_q3: [1, 2, 0, 3, 4, 5],
  chem_mock_adv_09_q9: [1, 2, 3, 0],
  chem_mock_adv_09_q12: [0, 1, 3, 2],
  chem_mock_adv_09_q10: [1, 2, 0, 3],
  chem_mock_adv_09_q6: [1, 2, 3, 0],
  chem_mock_adv_09_q14: [1, 2, 3, 0, 4, 5],
  chem_mock_adv_09_q15: [1, 0, 2, 3, 4, 5],
  chem_mock_adv_09_q4: [1, 2, 3, 4, 0, 5],
  chem_mock_basic_10_q8: [0, 2, 3, 1],
  chem_mock_basic_10_q3: [1, 2, 3, 4, 5, 0],
  chem_mock_basic_10_q4: [1, 2, 3, 0, 4, 5],
  chem_mock_basic_10_q1: [1, 0, 2, 3, 4, 5],
  chem_mock_basic_10_q6: [1, 0, 2, 3, 4, 5],
  chem_mock_adv_10_q6: [1, 2, 3, 0],
  chem_mock_adv_10_q15: [3, 0, 1, 2],
  chem_mock_adv_10_q1: [1, 2, 3, 0],
  chem_mock_adv_10_q14: [1, 2, 0, 3],
  chem_mock_adv_10_q5: [0, 2, 3, 1],
  chem_mock_adv_10_q9: [0, 1, 3, 2],
  chem_mock_adv_10_q8: [1, 2, 0, 3, 4, 5],
};
