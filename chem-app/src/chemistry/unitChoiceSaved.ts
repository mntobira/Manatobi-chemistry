/**
 * 単元問題の並び替えに合わせて、端末に残っている「選択肢の番号」を今の番号へそろえる。
 */
import { chemStorage } from './storage';
import { UNIT_CHOICE_SWAPS } from './unitChoiceOrder.table';

/** この小問で入れ替える2つの位置（0始まり）。並びを変えない小問は null */
export function swapOf(subId: unknown): [number, number] | null {
  if (typeof subId !== 'string') return null;
  const v = UNIT_CHOICE_SWAPS[subId.replace(/^chem_/, '')];
  return v ? [Number(v[0]), Number(v[1])] : null;
}

export const swapIndex = (i: number, a: number, b: number) => (i === a ? b : i === b ? a : i);

/** 古い番号（\"1\"〜）を今の番号へ */
function mapNumber(value: string, a: number, b: number): string {
  return /^[1-6]$/.test(value) ? String(swapIndex(Number(value) - 1, a, b) + 1) : value;
}

/**
 * 正解の番号を持つ記録（復習ノート・学習記録）用。
 * 保存された正解が古い番号のときだけ直すので、何度通しても同じ結果になる。
 */
export function currentNumbers(subId: unknown, correct: string | undefined, picked?: string) {
  const s = swapOf(subId);
  if (!s || correct !== String(s[0] + 1)) return null;
  return { correct: String(s[1] + 1), picked: picked === undefined ? undefined : mapNumber(picked, ...s) };
}

const DONE_KEY = 'unit_choice_rev';

/** 並び替え前に端末へ保存した解答と消去の印を、1回だけ今の位置へ移す */
export function migrateUnitChoiceStorage(store: Storage = chemStorage): void {
  try {
    if (store.getItem(DONE_KEY) === '1') return;
    const keys = Array.from({ length: store.length }, (_, i) => store.key(i)!);
    for (const key of keys.filter(k => /^quiz_(answers|elim)_/.test(k))) {
      let data: unknown;
      try { data = JSON.parse(store.getItem(key) ?? ''); } catch { continue; }
      if (!data || typeof data !== 'object') continue;
      const next = Object.fromEntries(Object.entries(data).map(([id, v]) => {
        const s = swapOf(id);
        if (!s) return [id, v];
        if (typeof v === 'string') return [id, mapNumber(v, ...s)];
        return [id, Array.isArray(v) ? v.map(x => mapNumber(String(x), ...s)) : v];
      }));
      store.setItem(key, JSON.stringify(next));
    }
    store.setItem(DONE_KEY, '1');
  } catch { /* 保存領域が使えないときは何もしない */ }
}
