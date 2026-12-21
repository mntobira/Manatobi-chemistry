import type { SummaryBlock, SummaryTable } from './summaryPrint.types';

/** 見出しだけの段落（次のブロックと同じページに置く） */
function isHeadBlock(b: SummaryBlock): boolean {
  if (b.t === 'tbl' && b.box === undefined && !b.card && b.seg === 'first') return true;
  if (b.t === 'tbl' && b.card && b.cpart && (b.cpart.i === 0 || b.cpart.k === -2)) return true;
  if (b.t === 'p') return Boolean(b.h) && !(b.sh && b.sh.length) && b.r.length > 0;
  if (b.t === 'tbl' && b.box !== undefined) {
    const inner = b.rows[0]?.cells[0]?.bl ?? [];
    return inner.length === 1 && isHeadBlock(inner[0]);
  }
  return false;
}

/**
 * 1列だけの罫線つき表（Point 枠・まとめ枠）は、中の段落ごとの断片に分ける。
 * 枠が1画面より大きくても、断片単位でページに分けられる（スクロールさせないため）。
 */
export function splitBoxes(blocks: readonly SummaryBlock[]): SummaryBlock[] {
  const out: SummaryBlock[] = [];
  let boxId = 0;
  for (const b0 of blocks) {
    // 語呂合わせの枠は高さがあるので、本文の段落から切り離して単独のブロックにする
    if (b0.t === 'p' && b0.fl?.some(f => f.src === 'image6.png') && b0.r.length > 0) {
      const goroh = b0.fl.filter(f => f.src === 'image6.png');
      out.push({ ...b0, fl: b0.fl.filter(f => f.src !== 'image6.png') });
      out.push({ t: 'p', r: [], msz: b0.msz, fl: goroh });
      continue;
    }
    const b = b0;
    // 1列だけの枠。行が複数あっても、各行が1セルなら中身をつなげて1つの枠として扱う
    const cell =
      b.t === 'tbl' && b.cols.length === 1 && b.bd === 'all' && b.rows.length >= 1 && b.rows.every(r => r.cells.length === 1)
        ? { ...b.rows[0].cells[0], bl: b.rows.flatMap(r => r.cells[0].bl) }
        : null;
    if (!cell || b.t !== 'tbl' || cell.bl.length < 2) {
      out.push(b);
      continue;
    }
    const id = boxId++;
    // 枠の中の表も、行ごとの断片に分ける（高い表でもページをまたげるように）
    const parts = splitTableRows(cell.bl.filter(x => x.t !== 'sp'));
    parts.forEach((x, i) => {
      const piece: SummaryTable = {
        ...b,
        box: id,
        seg: i === 0 ? 'first' : i === parts.length - 1 ? 'last' : 'mid',
        rows: [{ ...b.rows[0], cells: [{ ...cell, bl: [x] }] }],
      };
      out.push(piece);
    });
  }
  return out;
}

/**
 * 複数列の罫線つき表は、行ごとの断片に分ける（結合セルがない表だけ）。
 * 表が1画面より高くても、行の切れ目でページをまたげる（スクロールさせないため）。
 */
export function splitTableRows(blocks: readonly SummaryBlock[]): SummaryBlock[] {
  const out: SummaryBlock[] = [];
  for (const b of blocks) {
    const ok =
      b.t === 'tbl' &&
      !b.card &&
      b.box === undefined &&
      b.cols.length >= 2 &&
      b.rows.length >= 3 &&
      b.rows.every(r => r.cells.every(c => (c.rs ?? 1) === 1));
    if (!ok || b.t !== 'tbl') {
      out.push(b);
      continue;
    }
    b.rows.forEach((row, i) => {
      const seg = i === 0 ? 'first' : i === b.rows.length - 1 ? 'last' : 'mid';
      out.push({ ...b, seg, rows: [row] });
    });
  }
  return out;
}

/** 見出しは次のブロックと同じ「かたまり」にして、ページ末尾に見出しだけ残らないようにする */
export function groupBlocks(blocks: readonly SummaryBlock[]): number[][] {
  const groups: number[][] = [];
  let cur: number[] = [];
  blocks.forEach((b, i) => {
    cur.push(i);
    if (!isHeadBlock(b)) {
      groups.push(cur);
      cur = [];
    }
  });
  if (cur.length) groups.push(cur);
  return groups;
}

/**
 * かたまりの高さ(px)を順に詰めて、1画面に収まるページ（かたまり番号の配列）に分ける。
 * ページ内スクロールはさせない：収まらなければ必ず次のページへ送る（1かたまりが画面より大きい場合だけ単独ページ）。
 */
export function paginate(heights: readonly number[], budget: number, tolerance = 1): number[][] {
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
