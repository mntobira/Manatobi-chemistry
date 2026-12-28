import type { ChemProblemSpec, ChemQuestionFormat, ChemSubItem } from '../../types';

/**
 * 旧「実験考察ラボ」の40テーマを、通常の単元の4択にするための部品。
 * 中身は labTasks.ts の模範解答を小問に分けたもの。
 */
export interface LabQ {
  /** 「…として最も適当なものを」まで */
  p: string;
  /** [選択肢, 理由]。`a` がないときは先頭が正解で、並びは問題IDから決める */
  o: readonly (readonly [string, string])[];
  /** 数値を小さい順に書いたときの正解位置 */
  a?: number;
  /** 急所（解き方の図の先頭に出る一文） */
  r: string;
  /** 解説 */
  e: string;
  /** 解き方の手順 */
  s: readonly string[];
}

export interface LabProblem {
  chapter: string;
  problem: ChemProblemSpec;
}

function slotOf(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619) >>> 0;
  return (h >>> 7) % 4;
}

export function lab(
  chapter: string,
  no: number,
  format: ChemQuestionFormat,
  title: string,
  stem: string,
  questions: readonly LabQ[],
  knowledge: readonly string[] = [],
): LabProblem {
  const id = `${chapter}_lab${no}`;
  const subItems: ChemSubItem[] = questions.map((q, i) => {
    const subId = `${id}_q${i + 1}`;
    const options = [...q.o];
    let answer = q.a ?? 0;
    if (q.a === undefined) {
      answer = slotOf(subId);
      const [right] = options.splice(0, 1);
      options.splice(answer, 0, right!);
    }
    return {
      id: subId,
      label: `問${i + 1}`,
      prompt: `${q.p}、次の①〜④のうちから一つ選べ。`,
      choices: options.map(x => x[0]),
      answer,
      reasons: options.map(x => x[1]),
      skill: `実験考察｜${title}`,
      printRule: q.r,
      explanation: q.e,
      steps: q.s,
      points: 4,
    };
  });
  return { chapter, problem: { id, title, format, stem, subItems, surroundingKnowledge: knowledge } };
}
