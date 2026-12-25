/**
 * まとめプリントのブロックを「アプリ向けに折り返して表示するもの」と「作図（図として見せるもの）」に分ける。
 *  - 吹き出し・枠・括弧など「文章に添えた注記」 → 本文の直後に置く注記ボックス（位置は再現しない）
 *  - 電子式・グラフ・装置図など「ほんとうの作図」 → 図として表示
 */
import type { SummaryAnchor, SummaryBlock, SummaryPara, SummaryShape } from '../../chemistry/summaryPrint.types';

/** 作図でしか使わない図形 */
const HEAVY = new Set(['flowChartConnector', 'ellipse', 'line', 'straightConnector1', 'mathPlus', 'mathMinus']);

export function runsText(p: SummaryPara): string {
  return p.r.map(r => ('t' in r ? r.t : 'm' in r ? r.m : '')).join('');
}

export function shapeText(s: SummaryShape): string {
  return (s.bl ?? [])
    .map(b => (b.t === 'p' ? runsText(b).replace(/[\u3000 ]+/g, ' ').trim() : ''))
    .filter(Boolean)
    .join(' / ');
}

export function hasText(p: SummaryPara): boolean {
  return p.r.some(r => ('t' in r && r.t.trim() !== '') || 'm' in r || 'img' in r);
}

/** ブロック内（表のセル・まとまりの中も含む）の図形・画像・手書き線を集める */
export function anchorsOf(b: SummaryBlock): SummaryAnchor[] {
  if (b.t === 'p') return b.sh ?? [];
  if (b.t === 'cv') return b.flow.flatMap(anchorsOf);
  if (b.t === 'tbl') return b.rows.flatMap(r => r.cells.flatMap(c => c.bl.flatMap(anchorsOf)));
  return [];
}

export interface FigureWeight {
  /** 手書き線・丸・線など「座標がそのまま意味を持つ」描画の数 */
  drawn: number;
  /** 画像の数 */
  imgs: number;
  /** 画像以外の図形の数 */
  shapes: number;
}

export function figureWeight(b: SummaryBlock): FigureWeight {
  let drawn = 0;
  let imgs = 0;
  let shapes = 0;
  for (const a of anchorsOf(b)) {
    if (a.k === 'img') imgs++;
    else if (a.k === 'ink') drawn++;
    else {
      shapes++;
      if (HEAVY.has(a.g)) drawn++;
    }
  }
  return { drawn, imgs, shapes };
}

/**
 * 図として座標どおりに見せる必要があるか。
 *  - 電子式・グラフ・原子模型など、線や丸の位置に意味がある描画（3つ以上）
 *  - 画像の上に文字ラベル（図形）を重ねてある図
 * 吹き出し・枠・括弧・矢印だけのものは、文章の注記として通常レイアウトで表示する。
 */
export function isFigureBlock(b: SummaryBlock): boolean {
  if (b.t === 'sp') return false;
  const w = figureWeight(b);
  return w.drawn >= 3 || (w.imgs >= 1 && w.shapes >= 2);
}

/** 図の前後にある「図形のない段落」は図から出して通常の文章にする（図の中は座標が必要なので残す） */
export function splitFigureFlow(flow: readonly SummaryBlock[]): { lead: SummaryBlock[]; mid: SummaryBlock[]; trail: SummaryBlock[] } {
  const has = (b: SummaryBlock) => anchorsOf(b).length > 0 || b.t === 'tbl';
  let first = flow.findIndex(has);
  let last = -1;
  flow.forEach((b, i) => {
    if (has(b)) last = i;
  });
  if (first < 0) return { lead: [...flow], mid: [], trail: [] };
  return { lead: flow.slice(0, first), mid: flow.slice(first, last + 1), trail: flow.slice(last + 1) };
}

export type NativeFigureKind = 'tree' | 'mol' | 'bond';

/** HTML で組み直す図の判定（図形に書かれた文字で見分ける） */
export function nativeFigureKind(b: SummaryBlock): NativeFigureKind | null {
  if (b.t !== 'cv') return null;
  const texts = anchorsOf(b).flatMap(a => (a.k === 'shape' ? [shapeText(a)] : []));
  const has = (s: string) => texts.some(t => t.includes(s));
  if (has('混合物') && has('純物質') && has('単体') && has('化合物')) return 'tree';
  if (has('アボガドロ定数') && has('物質量')) return 'mol';
  if (has('金属元素の原子') && has('非金属元素の原子') && has('共有結合')) return 'bond';
  return null;
}

/** 注記として表示する図形（文字入りで、作図の一部ではないもの） */
export function noteShapes(sh: readonly SummaryAnchor[]): SummaryShape[] {
  return sh
    .filter((a): a is SummaryShape => a.k === 'shape' && Boolean(a.bl && a.bl.length) && shapeText(a).length > 0 && !isStateLabel(a))
    .sort((a, b) => a.y - b.y || a.x - b.x);
}

const STATE_LABELS = new Set(['融解', '凝固', '蒸発', '蒸発b', '凝縮', '昇華', '凝華']);

/** 状態変化の矢印ラベル（図の一部として組み直すので、注記には出さない） */
export function isStateLabel(s: SummaryShape): boolean {
  return STATE_LABELS.has(shapeText(s));
}

/** m1-3：三態の粒子の絵（画像）の上に、状態変化のラベルと矢印を重ねてある表 */
export function isStateChangeTable(b: SummaryBlock): boolean {
  if (b.t !== 'tbl') return false;
  const an = anchorsOf(b);
  return an.some(a => a.k === 'img' && a.src === 'image7.webp') && an.some(a => a.k === 'shape' && shapeText(a) === '凝縮');
}
