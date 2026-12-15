import type { ChemProblemSpec } from '../../types';
import { KYOTSU_NEW_A } from './kyotsuNewA';
import { KYOTSU_NEW_B } from './kyotsuNewB';

/** 共通テスト型の新作問題（章ID → 問題配列）。集約側で各章の末尾に追加される。 */
export const KYOTSU_NEW_PROBLEMS: Readonly<Record<string, readonly ChemProblemSpec[]>> = (() => {
  const out: Record<string, ChemProblemSpec[]> = {};
  for (const src of [KYOTSU_NEW_A, KYOTSU_NEW_B]) {
    for (const [ch, ps] of Object.entries(src)) (out[ch] ??= []).push(...ps);
  }
  return out;
})();
