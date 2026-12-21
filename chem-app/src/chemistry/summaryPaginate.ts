import type { SummaryBlock } from './summaryPrint.types';

/** 見出しは次のブロックと同じ「かたまり」にして、ページ末尾に見出しだけ残らないようにする */
export function groupBlocks(blocks: readonly SummaryBlock[]): number[][] {
  const groups: number[][] = [];
  let cur: number[] = [];
  blocks.forEach((b, i) => {
    cur.push(i);
    const isHead = b.t === 'p' && Boolean(b.h) && !(b.sh && b.sh.length) && b.r.length > 0;
    if (!isHead) {
      groups.push(cur);
      cur = [];
    }
  });
  if (cur.length) groups.push(cur);
  return groups;
}

/** かたまりの高さ(px)を順に詰めて、1画面に収まるページ（かたまり番号の配列）に分ける。高すぎる 1 かたまりは単独ページ。 */
export function paginate(heights: readonly number[], budget: number, tolerance = 1.05): number[][] {
  const pages: number[][] = [];
  let cur: number[] = [];
  let used = 0;
  heights.forEach((h, i) => {
    if (cur.length && used + h > budget * tolerance) {
      pages.push(cur);
      cur = [];
      used = 0;
    }
    cur.push(i);
    used += h;
  });
  if (cur.length) pages.push(cur);
  return pages;
}
