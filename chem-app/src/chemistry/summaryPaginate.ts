import type { SummaryBlock, SummaryTable } from './summaryPrint.types';
import { parseHeading, parseLead } from './summaryHeadings';

/** 見出しだけの段落（次のブロックと同じページに置く） */
function isHeadBlock(b: SummaryBlock): boolean {
  if (b.t === 'tbl' && b.box === undefined && !b.card && b.seg === 'first') return true;
  if (b.t === 'tbl' && b.card && b.cpart && (b.cpart.i === 0 || b.cpart.k === -2 || b.cpart.hd)) return true;
  // 「〈解答と解説〉」だけの行も、次の本文と同じページに置く
  if (b.t === 'p') {
    const text = b.r.map(r => ('t' in r ? r.t : 'X')).join('');
    const lead = parseLead(text);
    if (lead && lead.cut >= text.length && !b.fl?.length && !b.sh?.length) return true;
  }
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
 * 複数列の罫線つき表は、行ごとの断片に分ける（縦の結合セルは、結合が終わる行までを1まとまりにする）。
 * 表が1画面より高くても、行の切れ目でページをまたげる（スクロールさせないため）。
 */
export function splitTableRows(blocks: readonly SummaryBlock[]): SummaryBlock[] {
  const out: SummaryBlock[] = [];
  for (const b of blocks) {
    if (b.t !== 'tbl' || b.card || b.wide || b.box !== undefined || b.cols.length < 2) {
      out.push(b);
      continue;
    }
    const chunks: (typeof b.rows)[] = [];
    let until = 0;
    b.rows.forEach((row, i) => {
      if (i >= until) chunks.push([]);
      chunks[chunks.length - 1].push(row);
      for (const c of row.cells) until = Math.max(until, i + (c.rs ?? 1));
    });
    if (chunks.length < 2) {
      out.push(b);
      continue;
    }
    chunks.forEach((rows, i) => {
      const seg = i === 0 ? 'first' : i === chunks.length - 1 ? 'last' : 'mid';
      out.push({ ...b, seg, rows });
    });
  }
  return out;
}

/** 見出しは次のブロックと同じ「かたまり」にして、ページ末尾に見出しだけ残らないようにする */
export function groupBlocks(blocks: readonly SummaryBlock[]): number[][] {
  const groups: number[][] = [];
  let cur: number[] = [];
  blocks.forEach((b, i) => {
    // 「▲ …」は直前の図の説明なので、図と同じかたまりにする
    if (!cur.length && groups.length && b.t === 'p' && textOf(b).startsWith('▲')) {
      groups[groups.length - 1].push(i);
      return;
    }
    cur.push(i);
    if (!isHeadBlock(b)) {
      groups.push(cur);
      cur = [];
    }
  });
  if (cur.length) groups.push(cur);
  return groups;
}

/** ブロックの書き出しの文字（区切り位置の判定用） */
function textOf(b: SummaryBlock | undefined): string {
  if (!b) return '';
  if (b.t === 'p') return b.r.map(r => ('t' in r ? r.t : 'X')).join('').trim();
  if (b.t === 'tbl') return b.rows[0]?.cells.map(c => textOf(c.bl[0])).join(' ').trim() ?? '';
  if (b.t === 'cv') return (b.flow ?? []).map(textOf).join('').trim();
  return '';
}

function figureOf(b: SummaryBlock | undefined): boolean {
  if (!b) return false;
  if (b.t === 'p') return Boolean(b.fig);
  return b.t === 'tbl' && b.box !== undefined && figureOf(b.rows[0]?.cells[0]?.bl[0]);
}

const isPiece = (b: SummaryBlock) => b.t === 'tbl' && (b.seg === 'mid' || b.seg === 'last' || Boolean(b.cpart && b.cpart.i > 0));

/**
 * prev と next の間でページを分けるときの「中途半端さ」（小さいほど良い区切り）。
 * 見出し・例題の前 ＜ 項目の前 ＜ 文の切れ目 ＜ 枠や表の途中 ＜ 図や説明の直前。
 */
export function breakCost(prev: SummaryBlock, next: SummaryBlock): number {
  const a = textOf(prev);
  const b = textOf(next);
  if (next.t === 'p' && (next.h === 'sec' || next.h === 'part')) return 0;

  // 「例1 …」「［電子式］」「次の〜」のような導入の行は、続きと離さない
  const figPrev = figureOf(prev);
  const boxTitle = prev.t === 'tbl' && prev.seg === 'first' && a.length <= 30;
  const leadIn = !figPrev && a.length > 0 && (boxTitle || (prev.t === 'p' && a.length <= 40 && !/。$/.test(a)) || /[、：:]$|次の.{0,12}。$/.test(a));
  if (leadIn && !(next.t === 'p' && next.h)) return /^(例|［|【|❶|➀)/.test(a) || figureOf(next) || boxTitle ? 1000 : 500;
  if (figureOf(next)) return 400;

  if (/^(重要事項|例題|演習|予想問題|確認|発展|復習|Point|定期テスト|[➀➁➂➃➄])/.test(b) && !isPiece(next)) return 10;

  if (isPiece(next)) {
    // 表の行の間（見出し行と離れるので、できるだけ分けない）
    const inner = next.t === 'tbl' && next.box !== undefined ? next.rows[0]?.cells[0]?.bl[0] : next;
    if (inner?.t === 'tbl' && !inner.card && (inner.seg === 'mid' || inner.seg === 'last') && inner.cols.length >= 2) return 300;
    if (/^(例\s*[0-9０-９]|条件|[❶-❿➀-➓①-⑨])/.test(b)) return 90;
    return next.t === 'tbl' && next.seg === 'last' && b.length <= 40 ? 320 : 220;
  }
  if (/^[　\s]*[⇒→＝=※]|^(よって|つまり|すなわち|ただし|したがって|この|その)/.test(b)) return 250;
  if (/^[（(]\s*[0-9０-９]/.test(b)) return /^[（(]/.test(a) ? 110 : 200;
  if (/^(解答|〈|解説)/.test(b)) return 40;
  // 枠・表の始まり、番号つきの項目は区切りやすい
  if (next.t === 'tbl' && !figPrev) return 25;
  if (/^(例\s*[0-9０-９]|Q|[0-9０-９]{2,3}[\s　])/.test(b)) return 25;
  if (/^[❶-❿①-⑨]/.test(b)) return 40;
  if (figPrev) return 50;
  return /[。）」]$/.test(a) ? 60 : 100;
}

/** かたまりごとの「直前で分けるときのコスト」 */
export function breakCosts(blocks: readonly SummaryBlock[], groups: readonly number[][]): number[] {
  return groups.map((g, i) => (i === 0 ? 0 : breakCost(blocks[groups[i - 1][groups[i - 1].length - 1]], blocks[g[0]])));
}

/**
 * かたまりの高さ(px)を、1画面に収まるページ（かたまり番号の配列）に分ける。
 * ページ内スクロールはさせない：収まらなければ必ず次のページへ送る（1かたまりが画面より大きい場合だけ単独ページ）。
 * costs（直前で分けるときのコスト）を渡すと、中途半端な所を避けるように全体で区切りを選ぶ。
 */
export function paginate(
  heights: readonly number[],
  budget: number,
  costs?: readonly number[],
  pageCost?: (start: number, end: number) => number,
): number[][] {
  const n = heights.length;
  const best = new Array<number>(n + 1).fill(Infinity);
  const from = new Array<number>(n + 1).fill(0);
  best[0] = 0;
  if (!costs) {
    const pages: number[][] = [];
    let used = 0;
    heights.forEach((h, i) => {
      if (!pages.length || used + h > budget) {
        pages.push([]);
        used = 0;
      }
      pages[pages.length - 1].push(i);
      used += h;
    });
    return pages;
  }
  for (let end = 1; end <= n; end += 1) {
    let used = 0;
    for (let start = end - 1; start >= 0; start -= 1) {
      used += heights[start];
      if (used > budget && start < end - 1) break;
      const rest = Math.max(0, 1 - used / budget);
      // 余白が大きいページ・ページ数の増えすぎも少し嫌う（最後のページは余ってよい）
      const fill = end === n ? (rest > 0.85 ? 40 : 0) : 160 * rest * rest;
      const total = best[start] + (start ? costs[start] : 0) + fill + 30 + (pageCost?.(start, end) ?? 0);
      if (total < best[end]) {
        best[end] = total;
        from[end] = start;
      }
    }
  }
  const pages: number[][] = [];
  for (let end = n; end > 0; end = from[end]) {
    pages.unshift(Array.from({ length: end - from[end] }, (_, k) => from[end] + k));
  }
  return pages;
}

/** ここまで縮めれば入る囲み・表は、分けずに1画面に収める（これより小さいと字が読みにくい） */
export const MIN_KEEP_ZOOM = 0.76;

/** 枠の中で区切ってよい小見出し（重要事項・定期テストで聞かれること・例題）か */
export function isSectionStart(b: SummaryBlock | undefined): boolean {
  if (!b) return false;
  if (b.t === 'tbl') return b.box !== undefined && isSectionStart(b.rows[0]?.cells[0]?.bl[0]);
  if (b.t !== 'p') return false;
  if (b.h === 'sec' || b.h === 'part') return true;
  const text = b.r.map(r => ('t' in r ? r.t : 'X')).join('');
  return Boolean(parseHeading(text)) || parseLead(text)?.kind === 'question';
}

/**
 * かたまりごとの「まとまり」の階層 [元ブロック, 小見出し・表の行, 表の行の中の枠]。
 * 同じ値が続くかたまりは、できるだけ同じページに置く。sources は断片ごとの元ブロックの番号。
 */
export function keepKeys(blocks: readonly SummaryBlock[], sources: readonly number[], groups: readonly number[][]): string[][] {
  let section = 0;
  return groups.map((g, gi) => {
    const last = blocks[g[g.length - 1]];
    const source = sources[g[g.length - 1]];
    const rowStart = g.some(i => {
      const b = blocks[i];
      return b.t === 'tbl' && b.cpart?.i === 0;
    });
    if (rowStart || isSectionStart(blocks[g[0]])) section += 1;
    let inner = `g${gi}`;
    if (last.t === 'tbl' && last.cpart && last.cpart.k >= 0 && last.cpart.b >= 0) {
      const x = last.rows[last.rows.length - 1].cells[last.cpart.k]?.bl[last.cpart.b];
      if (x?.t === 'tbl' && x.box !== undefined) inner = `box${last.cpart.k}-${x.box}`;
    }
    return [`${source}`, `${source}/${section}`, `${source}/${section}/${inner}`];
  });
}

export interface KeepOptions {
  /** keepKeys の結果 */
  keys: readonly (readonly string[])[];
  /** 画面より高い範囲でも、読める大きさに縮めれば1画面に入るか */
  canShrink: (from: number, to: number) => boolean;
}

/**
 * Point 枠や表が、ページの下の方から始まって次のページへ続かないように分ける。
 *  1. 1画面に入る枠は分けない
 *  2. 少し大きい枠は、縮めて1画面に入れる
 *  3. どうしても入らない枠は、ページの先頭から始め、小見出し・行の切れ目で分ける
 */
export function paginateKeeping(heights: readonly number[], budget: number, costs: readonly number[], opt: KeepOptions): number[][] {
  const items: { from: number; to: number; height: number }[] = [];
  /** 1画面に入らず分けるしかない範囲（items の番号） */
  const open: [number, number][] = [];
  const depth = opt.keys[0]?.length ?? 0;
  /** [from, to) を、level の値が同じ範囲ごとに place する */
  const each = (from: number, to: number, level: number) => {
    let head = from;
    for (let i = from + 1; i <= to; i += 1) {
      if (i < to && level < depth && opt.keys[i][level] === opt.keys[i - 1][level]) continue;
      place(head, i, level + 1);
      head = i;
    }
  };
  const place = (from: number, to: number, level: number) => {
    const h = heights.slice(from, to).reduce((a, x) => a + x, 0);
    if (to - from === 1 || h <= budget || opt.canShrink(from, to)) {
      items.push({ from, to, height: to - from === 1 ? h : Math.min(h, budget) });
      return;
    }
    const first = items.length;
    each(from, to, level);
    open.push([first, items.length]);
  };
  if (heights.length) each(0, heights.length, 0);

  const itemHeights = items.map(it => it.height);
  const pages = paginate(
    itemHeights,
    budget,
    items.map(it => costs[it.from]),
    // 大きい枠が、ほかの内容の下から始まって次のページへ続く区切り方は避ける
    (start, end) =>
      open.some(([a, b]) => start < a && a < end && end < b && itemHeights.slice(start, a).reduce((x, y) => x + y, 0) > budget * 0.2)
        ? 1000
        : 0,
  );
  return pages.map(p => p.flatMap(i => Array.from({ length: items[i].to - items[i].from }, (_, k) => items[i].from + k)));
}
