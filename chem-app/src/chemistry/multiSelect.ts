/**
 * 「正しいものをすべて選べ」形式の解答ヘルパー（模試・演習共通）
 * ----------------------------------------------------------------
 * 模試の解答は Record<itemId, number> のまま保存している（保存データ互換のため型は変えない）。
 *   ・単一選択 : 選んだ選択肢の index（0..5）
 *   ・複数選択 : 選んだ選択肢のビットマスク（①=1, ②=2, ③=4, ④=8, ⑤=16, ⑥=32）。0 は未解答として扱う
 */
import type { ChemSubItem } from './types';

type MultiLike = Pick<ChemSubItem, 'answer' | 'multiAnswer'> & { choices: readonly string[] };

export function isMultiItem(item: Pick<ChemSubItem, 'multiAnswer'>): boolean {
  return !!item.multiAnswer && item.multiAnswer.length >= 2;
}

export function maskOf(indices: readonly number[]): number {
  return indices.reduce((m, i) => m | (1 << i), 0);
}

export function indicesOfMask(mask: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < 6; i++) if (mask & (1 << i)) out.push(i);
  return out;
}

/** 解答済みか（未解答 = undefined / 範囲外 / 複数選択で 0） */
export function isAnswered(item: MultiLike, picked: number | undefined): boolean {
  if (!Number.isInteger(picked)) return false;
  const p = picked as number;
  if (isMultiItem(item)) return p >= 1 && p < (1 << item.choices.length);
  return p >= 0 && p < item.choices.length;
}

/** 完答で正解か（複数選択は正解の組と完全一致のときだけ true） */
export function isPickedCorrect(item: MultiLike, picked: number | undefined): boolean {
  if (!isAnswered(item, picked)) return false;
  return isMultiItem(item) ? picked === maskOf(item.multiAnswer!) : picked === item.answer;
}

/** 選択肢 idx が選ばれているか */
export function isChoiceSelected(item: MultiLike, picked: number | undefined, idx: number): boolean {
  if (!Number.isInteger(picked)) return false;
  return isMultiItem(item) ? ((picked as number) & (1 << idx)) !== 0 : picked === idx;
}

/** 選択肢 idx をタップしたときの次の解答値（複数選択はトグル。全部外したら undefined） */
export function nextPicked(item: MultiLike, picked: number | undefined, idx: number): number | undefined {
  if (!isMultiItem(item)) return idx;
  const cur = Number.isInteger(picked) ? (picked as number) : 0;
  const next = cur ^ (1 << idx);
  return next === 0 ? undefined : next;
}

const CIRCLED = ['①', '②', '③', '④', '⑤', '⑥'];

/** 解答の表示用文字列（例: ①・③ ／ 未マーク） */
export function pickedText(item: MultiLike, picked: number | undefined): string {
  if (!isAnswered(item, picked)) return '未マーク';
  return isMultiItem(item)
    ? indicesOfMask(picked as number).map(i => CIRCLED[i]).join('・')
    : CIRCLED[picked as number];
}

/** 正解の表示用文字列 */
export function correctText(item: MultiLike): string {
  return isMultiItem(item) ? item.multiAnswer!.map(i => CIRCLED[i]).join('・') : CIRCLED[item.answer];
}

/** 選択肢 idx が正解の1つか */
export function isCorrectChoice(item: MultiLike, idx: number): boolean {
  return isMultiItem(item) ? item.multiAnswer!.includes(idx) : idx === item.answer;
}

/** 設問文の末尾に付ける指示（「すべて選べ」形式の見落とし防止バッジ用） */
export function multiBadgeText(item: Pick<ChemSubItem, 'multiAnswer'>): string | null {
  return isMultiItem(item) ? `正しいものを ${item.multiAnswer!.length} つ選べ（完答）` : null;
}
