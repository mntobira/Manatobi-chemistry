import type { ChemProblemSpec } from './types';
import { REMOVED_QUESTIONS } from './removedQuestions.data';

/** 同じ考え方で解ける問題がほかにある小問を外し、残りの「問N」を詰め直す */
export function withoutRemoved(problems: readonly ChemProblemSpec[]): ChemProblemSpec[] {
  return problems.flatMap(prob => {
    const kept = prob.subItems.filter(s => !(s.id in REMOVED_QUESTIONS));
    if (kept.length === prob.subItems.length) return [prob];
    if (kept.length === 0) return [];
    let n = 0;
    const subItems = kept.map(s => (/^問\d+$/.test(s.label) ? { ...s, label: `問${++n}` } : s));
    const range = kept.length > 1 ? `問1〜${kept.length}` : '問1';
    const stem = prob.stem.replace(/問[1１]\s*[〜～~-]\s*(?:問)?[0-9０-９]+/g, range);
    return [{ ...prob, stem, subItems }];
  });
}
