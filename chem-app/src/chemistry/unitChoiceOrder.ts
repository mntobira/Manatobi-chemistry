/**
 * 単元問題の選択肢の並び替え（非破壊）
 * ------------------------------------------------------------
 * 元の問題データは変えず、学習画面へ渡すときだけ「正解」と別の1つを入れ替える。
 * 対戦（FLAT_CHEM_QUESTIONS）と印刷は元の並びのまま。
 * 表の値 "ab" は「元の正解 a と b を入れ替える」（0始まり）。表を変えると保存済みの解答がずれる。
 */
import type { ChemSubItem } from './types';
import { numberingIn, stepNumbering } from './mockChoiceOrder';
import { swapIndex, swapOf } from './unitChoiceSaved';

const MARKS = '①②③④⑤⑥';
const RANGE = /[①-⑥]\s*[〜～~]\s*[①-⑥]|①\s*→\s*[③-⑥]/g;

export interface MarkRef { at: number; n: number; kind: 'ref' | 'answer' | 'keep' | 'unknown' }

/** 解説中の丸数字が、選択肢の番号か手順の番号かを分ける。分からないものは unknown */
export function classifyMarks(text: string, numbered: ReadonlySet<number>): MarkRef[] {
  const ranges = [...text.matchAll(RANGE)].map(m => [m.index, m.index + m[0].length] as const);
  const marks = [...text.matchAll(/[①-⑥]/g)].map(m => ({ at: m.index, n: MARKS.indexOf(m[0]) }))
    .filter(m => !ranges.some(([a, b]) => m.at >= a && m.at < b));
  // 文中の「① … → ② …」という列挙
  const listed = new Set<number>();
  let run: number[] = [];
  const flush = () => { if (run.length >= 2) run.forEach(at => listed.add(at)); run = []; };
  for (const { at, n } of marks) {
    if (!/(^|[\n。、→】：:！!（(\s　])$/.test(text.slice(0, at)) || /^[がをはとのこで・、。〜～）)」』！!×＝]/.test(text.slice(at + 1))) continue;
    if (n === 0) flush();
    if (n === run.length) run.push(at);
  }
  flush();
  return marks.map(({ at, n }) => {
    const before = text.slice(0, at);
    const after = text.slice(at + 1);
    const kind = ((): MarkRef['kind'] => {
      if (/^\s*(が|こそ)?(正解|完全|完璧|確定|即決)/.test(after) || /^(で|を)(確定|即決|選ぶ|選び)/.test(after)) return 'answer';
      if (/(正解は|答えは|⇒)\s*$/.test(before) && /^([！!。）]|が|$|\n)/.test(after)) return 'answer';
      if (/よって(、)?$/.test(before) && /^([！!。]|が|で|$)/.test(after)) return 'answer';
      if (/^(・[①-⑥])*(を)?(即)?カット/.test(after) || /[①-⑥]・$/.test(before) && /^(を)?(即)?カット/.test(after)) return 'ref';
      if (/^と[①-⑥]に絞る/.test(after) || /[①-⑥]と$/.test(before) && /^に絞る/.test(after)) return 'ref';
      if (/^(は|が)(誤り|誤答|×|不適)/.test(after) || /^と答える/.test(after) || /誤答$/.test(before)) return 'ref';
      if (/[（(]$/.test(before) && /^[）)]/.test(after) && !/(式|反応|経路|曲線|実験|操作|手順|図|表)[（(]$/.test(before)) return 'ref';
      if (/^\s*[○◯×✕△]/.test(after)) return 'unknown';
      if (numbered.has(at)) {
        const line = after.split('\n')[0]!;
        return /正しい|誤り|誤っ|適当|不適|◯|○$|×$|✕/.test(line) ? 'unknown' : 'keep';
      }
      return listed.has(at) ? 'keep' : 'unknown';
    })();
    return { at, n, kind };
  });
}

/** 解説・手順・理由・鉄則の丸数字（並び替えの対象を調べる） */
export function commentaryMarks(sub: ChemSubItem): MarkRef[][] {
  return [
    classifyMarks(sub.explanation, numberingIn(sub.explanation)),
    ...(sub.steps ?? []).map((s, i) => classifyMarks(s, stepNumbering(s, i))),
    ...sub.reasons.map(r => classifyMarks(r, new Set())),
    classifyMarks(sub.printRule ?? '', new Set()),
  ];
}

export function reorderUnitItem(sub: ChemSubItem, a: number, b: number): ChemSubItem {
  const to = (i: number) => swapIndex(i, a, b);
  const fix = (text: string, keep: ReadonlySet<number>) => {
    const refs = new Set(classifyMarks(text, keep).filter(m => m.kind === 'ref' || m.kind === 'answer').map(m => m.at));
    return text.replace(/[①-⑥]/g, (mark, at: number) => (refs.has(at) ? MARKS[to(MARKS.indexOf(mark))]! : mark));
  };
  // 並び替えると「先頭の baseChoiceCount 個が元の4択」は成り立たないので外す
  const { baseChoiceCount: _unused, ...rest } = sub;
  return {
    ...rest,
    choices: sub.choices.map((_, i) => sub.choices[to(i)]!),
    reasons: sub.choices.map((_, i) => fix(sub.reasons[to(i)]!, new Set())),
    answer: to(sub.answer),
    explanation: fix(sub.explanation, numberingIn(sub.explanation)),
    ...(sub.steps ? { steps: sub.steps.map((s, i) => fix(s, stepNumbering(s, i))) } : {}),
    ...(sub.printRule ? { printRule: fix(sub.printRule, new Set()) } : {}),
  };
}

export function applyUnitChoiceOrder(sub: ChemSubItem): ChemSubItem {
  const s = swapOf(sub.id);
  return s && !sub.multiAnswer && sub.answer === s[0] ? reorderUnitItem(sub, s[0], s[1]) : sub;
}
