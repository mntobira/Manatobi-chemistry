/*
 * 基本の段階問題の道具。1問ごとに「問題」と「番号つきの解説（型）」をいっしょに書く。
 * 誤りの選択肢は、[値, その値になる間違い] で書く。数値の選択肢は小さい順に並べる。
 */
import type { ChemProblemSpec } from '../../types';
import type { SolutionFrame, UnitFrame } from '../../solutionFrames';
import { p, q } from './qk';

export const STEP_FRAMES: Record<string, SolutionFrame> = {};
export const STEP_IDS: string[] = [];
export const STEP_UNIT_FRAMES: Record<string, UnitFrame> = {};

/** 単元の「解き方の型」を登録する */
export function unitFrame(chapter: string, title: string, steps: UnitFrame['steps']): void {
  STEP_UNIT_FRAMES[chapter] = { title, steps };
}

export interface Basic {
  ask: string;
  ok: string;
  because: string;
  ng: readonly (readonly [choice: string, mistake: string])[];
  rule: string;
  plan: string;
  steps: SolutionFrame['steps'];
  /** 知識を問う問い（指定がなければ技能） */
  know?: boolean;
}

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
function valueOf(choice: string): number | null {
  const m = choice.match(/^([0-9.]+)(?:×10(⁻?)([⁰¹²³⁴⁵⁶⁷⁸⁹]+))?(?![：0-9.])/);
  if (!m) return null;
  const exp = m[3] ? Number([...m[3]].map((c) => SUP.indexOf(c)).join('')) * (m[2] ? -1 : 1) : 0;
  return Number(m[1]) * 10 ** exp;
}

export function stepSet(chapter: string, suffix: string, title: string, stem: string, list: readonly Basic[]): ChemProblemSpec {
  list.forEach((b, i) => {
    const id = `${chapter}_${suffix}_q${i + 1}`;
    STEP_FRAMES[id] = { plan: b.plan, steps: b.steps };
    if (!b.know) STEP_IDS.push(id);
  });
  return p(chapter, suffix, title, stem, list.map((b) => {
    const all: (readonly [string, string])[] = [[`*${b.ok}`, b.because], ...b.ng];
    const key = (c: string) => valueOf(c.replace(/^\*/, ''));
    if (all.every(([c]) => key(c) !== null)) all.sort((x, y) => key(x[0])! - key(y[0])!);
    // 比（2：3）は回転されないので、正解が先頭に固まらないように文字順にする
    else if (all.every(([c]) => /^\*?[0-9]+：/.test(c))) all.sort((x, y) => x[0].replace('*', '').localeCompare(y[0].replace('*', '')));
    const lines = b.steps.map(([head, ...body]) => `${head}：${body.join(' ')}`);
    return { ...q(b.ask, all, b.rule, `${b.plan}。${lines.join('。')}。`, lines), difficulty: 'foundation' as const };
  }), undefined, 'calculation');
}
