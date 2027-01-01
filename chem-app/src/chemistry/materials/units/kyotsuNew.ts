import type { ChemProblemSpec } from '../../types';
import { KYOTSU_NEW_A } from './kyotsuNewA';
import { KYOTSU_NEW_B } from './kyotsuNewB';
import { KYOTSU_NEW_C } from './kyotsuNewC';
import { KYOTSU_NEW_D } from './kyotsuNewD';
import { KYOTSU_NEW_E } from './kyotsuNewE';
import { KYOTSU_NEW_F } from './kyotsuNewF';
import { KYOTSU_NEW_G } from './kyotsuNewG';
import { KYOTSU_NEW_H } from './kyotsuNewH';
import { KYOTSU_NEW_I } from './kyotsuNewI';
import { KYOTSU_NEW_J } from './kyotsuNewJ';
import { KYOTSU_NEW_K } from './kyotsuNewK';
import { KYOTSU_NEW_L } from './kyotsuNewL';
import { KYOTSU_NEW_M } from './kyotsuNewM';
import { KYOTSU_NEW_N } from './kyotsuNewN';
import { KYOTSU_NEW_O } from './kyotsuNewO';
import { KYOTSU_NEW_P } from './kyotsuNewP';
import { KYOTSU_NEW_Q } from './kyotsuNewQ';
import { KYOTSU_NEW_R } from './kyotsuNewR';
import { KYOTSU_NEW_S } from './kyotsuNewS';
import { KYOTSU_NEW_T } from './kyotsuNewT';
import { KYOTSU_NEW_U } from './kyotsuNewU';
import { KYOTSU_NEW_V } from './kyotsuNewV';
import { KYOTSU_NEW_W } from './kyotsuNewW';
import { KYOTSU_NEW_X } from './kyotsuNewX';
import { PRINT_MATTER_A } from './printMatterA';
import { PRINT_MATTER_B } from './printMatterB';
import { PRINT_CHANGE_A } from './printChangeA';
import { PRINT_CHANGE_B } from './printChangeB';
import { PRINT_MORE } from './printMore';

/** 共通テスト型の新作問題（章ID → 問題配列）。集約側で各章の末尾に追加される。 */
export const KYOTSU_NEW_PROBLEMS: Readonly<Record<string, readonly ChemProblemSpec[]>> = (() => {
  const out: Record<string, ChemProblemSpec[]> = {};
  for (const src of [KYOTSU_NEW_A, KYOTSU_NEW_B, KYOTSU_NEW_C, KYOTSU_NEW_D, KYOTSU_NEW_E, KYOTSU_NEW_F, KYOTSU_NEW_G, KYOTSU_NEW_H, KYOTSU_NEW_I, KYOTSU_NEW_J, KYOTSU_NEW_K, KYOTSU_NEW_L, KYOTSU_NEW_M, KYOTSU_NEW_N, KYOTSU_NEW_O, KYOTSU_NEW_P, KYOTSU_NEW_Q, KYOTSU_NEW_R, KYOTSU_NEW_S, KYOTSU_NEW_T, KYOTSU_NEW_U, KYOTSU_NEW_V, KYOTSU_NEW_W, KYOTSU_NEW_X, PRINT_MATTER_A, PRINT_MATTER_B, PRINT_CHANGE_A, PRINT_CHANGE_B, PRINT_MORE]) {
    for (const [ch, ps] of Object.entries(src)) (out[ch] ??= []).push(...ps);
  }
  return out;
})();
