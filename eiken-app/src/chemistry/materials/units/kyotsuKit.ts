import type {
  ChemDifficultyLevel,
  ChemProblemSpec,
  ChemQuestionFormat,
  ChemSubItem,
} from '../../types';

/**
 * 共通テスト本番の型で新作する問題の部品。
 *   ・組合せ表（a × b の全パターン＝5〜6択）
 *   ・並べ替え（3つの操作・3つの対応 → 全 6 通りの順列）
 *   ・数値5択（昇順）
 *   ・二つ選べ（完答）
 * どの選択肢にも「なぜ成立しないか」の理由を自動で付ける。
 */

export interface KItem {
  label: string;
  prompt: string;
  choices: readonly string[];
  /** 単一選択の正解 index */
  answer?: number;
  /** 完答（2つ選べ等）の正解 index 配列 */
  multi?: readonly number[];
  reasons: readonly string[];
  skill: string;
  printRule: string;
  explanation: string;
  steps: readonly string[];
  points: number;
  difficulty?: ChemDifficultyLevel;
}

export interface KDef {
  id: string;
  chapter: string;
  title: string;
  format: ChemQuestionFormat;
  stem: string;
  imageUrl?: string;
  imageCaption?: string;
  items: readonly KItem[];
  knowledge?: readonly string[];
}

export function kProblem(d: KDef): ChemProblemSpec {
  const subItems: ChemSubItem[] = d.items.map((it, i) => ({
    id: `${d.id}_q${i + 1}`,
    label: it.label,
    prompt: it.prompt,
    choices: it.choices,
    answer: it.multi ? it.multi[0]! : it.answer!,
    ...(it.multi ? { multiAnswer: it.multi } : {}),
    skill: it.skill,
    printRule: it.printRule,
    explanation:
      it.explanation.length >= 130
        ? it.explanation
        : `${it.explanation}\n【解き方の流れ】${it.steps.map((t, k) => `(${k + 1}) ${t}`).join(' ／ ')}`,
    reasons: it.reasons,
    steps: it.steps,
    points: it.points,
    difficulty: it.difficulty ?? 'kyotsu_standard',
  }));
  return {
    id: d.id,
    title: d.title,
    format: d.format,
    stem: d.stem,
    ...(d.imageUrl ? { imageUrl: d.imageUrl, imageCaption: d.imageCaption } : {}),
    subItems,
    surroundingKnowledge: d.knowledge ?? [],
  };
}

const SEP = '　／　';

/** a(列1) × b(列2) の全組合せ（a を外側ループ）。 */
export function grid(args: {
  la: string;
  lb: string;
  aVals: readonly string[];
  bVals: readonly string[];
  correct: readonly [number, number];
  whyA: readonly string[];
  whyB: readonly string[];
}): { choices: string[]; answer: number; reasons: string[] } {
  const { la, lb, aVals, bVals, correct, whyA, whyB } = args;
  const choices: string[] = [];
  const reasons: string[] = [];
  aVals.forEach((a, i) => {
    bVals.forEach((b, j) => {
      choices.push(`${la}：${a}${SEP}${lb}：${b}`);
      const okA = i === correct[0];
      const okB = j === correct[1];
      if (okA && okB) {
        reasons.push(`正しい組合せ。${whyA[i]}${whyB[j]}`);
      } else {
        const parts: string[] = [];
        if (!okA) parts.push(`【${la}が誤り】${whyA[i]}`);
        if (!okB) parts.push(`【${lb}が誤り】${whyB[j]}`);
        reasons.push(`誤り。${parts.join('')}（組合せ問題は要素が1つでも違えば不正解）`);
      }
    });
  });
  return { choices, answer: correct[0] * bVals.length + correct[1], reasons };
}

function permutations(n: number): number[][] {
  const out: number[][] = [];
  const rec = (cur: number[], rest: number[]) => {
    if (rest.length === 0) {
      out.push(cur);
      return;
    }
    rest.forEach((v, i) => rec([...cur, v], [...rest.slice(0, i), ...rest.slice(i + 1)]));
  };
  rec([], Array.from({ length: n }, (_, i) => i));
  return out;
}

/** スロット（A・B・C など）に things を 1 対 1 で割り当てる全 6 通り */
export function assign(args: {
  slots: readonly string[];
  things: readonly string[];
  correct: readonly number[];
  truth: readonly string[];
}): { choices: string[]; answer: number; reasons: string[] } {
  const { slots, things, correct, truth } = args;
  const perms = permutations(slots.length);
  const choices = perms.map(p => slots.map((s, k) => `${s}：${things[p[k]!]}`).join(SEP));
  const answer = perms.findIndex(p => p.every((v, k) => v === correct[k]));
  const reasons = perms.map((p, idx) => {
    if (idx === answer) return `正しい対応。${truth.join('')}`;
    const bad = slots
      .map((s, k) => (p[k] !== correct[k] ? `${s}は「${things[correct[k]!]}」（${truth[k]}）であり、「${things[p[k]!]}」ではない。` : ''))
      .filter(Boolean)
      .join('');
    return `誤り。${bad}`;
  });
  return { choices, answer, reasons };
}

/** 操作の並べ替え（全 6 通り）。things[correct[k]] が k 番目 */
export function order(args: {
  things: readonly string[];
  correct: readonly number[];
  truth: readonly string[];
}): { choices: string[]; answer: number; reasons: string[] } {
  const { things, correct, truth } = args;
  const perms = permutations(things.length);
  const choices = perms.map(p => p.map(i => things[i]).join(' → '));
  const answer = perms.findIndex(p => p.every((v, k) => v === correct[k]));
  const reasons = perms.map((p, idx) => {
    if (idx === answer) return `正しい手順。${truth.join('')}`;
    const k = p.findIndex((v, i) => v !== correct[i]);
    return `誤り。${k + 1}番目に「${things[p[k]!]}」を置いているが、ここは「${things[correct[k]!]}」でなければならない。${truth[k]}`;
  });
  return { choices, answer, reasons };
}
