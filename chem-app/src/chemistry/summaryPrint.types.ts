/**
 * まとめプリント（先生の docx を文字起こししたデータ）の型。
 * データは scripts/summary-print/extract_docx.py が docx の XML から直接書き出す（PDF・ページ画像は使わない）。
 */

/** 文章の1かたまり（同じ書式の連続） */
export interface SummaryTextRun {
  t: string;
  sz: number;
  b?: 1;
  i?: 1;
  /** 下線: w=波線 t=太線 d=二重線 s=一重線 */
  u?: 'w' | 't' | 'd' | 's';
  v?: 'sub' | 'sup';
  c?: string;
  /** 文字の網掛け */
  sh?: 1;
  /** 文字の囲み罫線 */
  bd?: 1;
  st?: 1;
  hl?: string;
  /** ルビ（ふりがな） */
  rb?: string;
  /** 赤シートで隠す語（太字＋波線／太線の下線） */
  h?: 1;
}
export interface SummaryMathRun {
  m: string;
  sz: number;
  disp?: 1;
  b?: 1;
  u?: SummaryTextRun['u'];
  /** 赤シートで隠す式 */
  h?: 1;
}
export interface SummaryImageRun {
  img: SummaryImage;
  sz: number;
}
export type SummaryRun = SummaryTextRun | SummaryMathRun | SummaryImageRun;

export interface SummaryImage {
  k: 'img';
  src: string;
  x?: number;
  y?: number;
  w: number;
  h: number;
  z?: number;
  rx?: 1;
  wrap?: 0 | 1;
}
export interface SummaryInk {
  k: 'ink';
  ink: { d: string; bw: number; bh: number; color: string; width: number };
  x: number;
  y: number;
  w: number;
  h: number;
  z?: number;
  rx?: 1;
  wrap?: 0 | 1;
}
export interface SummaryCustPath {
  w: number;
  h: number;
  d: string;
  fill: boolean;
  stroke: boolean;
}
export interface SummaryShape {
  k: 'shape';
  g: string;
  adj?: Record<string, number>;
  rot?: number;
  fx?: 1;
  fy?: 1;
  fill?: string;
  ln?: string;
  lw?: number;
  he?: string;
  te?: string;
  bl?: SummaryBlock[];
  va?: 'ctr' | 'b';
  ins?: [number, number, number, number];
  tc?: string;
  path?: SummaryCustPath[];
  x: number;
  y: number;
  w: number;
  h: number;
  z?: number;
  rx?: 1;
  wrap?: 0 | 1;
}
export type SummaryAnchor = SummaryImage | SummaryInk | SummaryShape;

export interface SummaryPara {
  t: 'p';
  r: SummaryRun[];
  al?: 'c' | 'r' | 'j';
  li?: number;
  fi?: number;
  sa?: number;
  sb?: number;
  bb?: 1;
  bd?: 1;
  ud?: 1;
  /** アプリで描いた図に差し替えた場所（components/summary/figures） */
  fig?: string;
  /** 見出し: part=部・章 sec=重要事項 sub=定期テストや受験で聞かれること */
  h?: 'part' | 'sec' | 'sub';
  msz: number;
  /** 図形（段落の位置を基準に絶対配置） */
  sh?: SummaryAnchor[];
  /** 文に回り込む画像 */
  fl?: SummaryImage[];
}
export interface SummaryCell {
  gi: number;
  cs: number;
  rs?: number;
  bg?: string;
  va?: 'center' | 'bottom' | 'top';
  bd?: Record<string, 0 | 1>;
  bl: SummaryBlock[];
}
export interface SummaryTable {
  t: 'tbl';
  /** 大きな囲み枠を、ページに収まる大きさに分けたときの目印（同じ枠の断片は同じ box 番号） */
  card?: 1;
  /** 列の多い表を1項目1枚のカードに組み替えたもの */
  wide?: 1;
  /** カード表の1行を、見出し(b=-1)・各列(k)の段落(b)ごとに分けた断片の通し番号 i と断片の数 n。hd は表の見出しにあたる行 */
  cpart?: { i: number; n: number; k: number; b: number; hd?: 1 };
  box?: number;
  seg?: 'first' | 'mid' | 'last' | 'only';
  cols: number[];
  bd: 'all' | 'none';
  rows: { h?: number; cells: SummaryCell[] }[];
}
export interface SummaryCanvas {
  t: 'cv';
  fw: number;
  flow: SummaryBlock[];
}
export interface SummarySpacer {
  t: 'sp';
  h: number;
}
export type SummaryBlock = SummaryPara | SummaryTable | SummaryCanvas | SummarySpacer;

/** 1単元ぶんの文字起こしデータ */
export interface SummaryUnitData {
  blocks: SummaryBlock[];
}

/** docx の「重要事項」単位のまとまり（メタ情報） */
export interface SummaryPrintUnit {
  id: string;
  part: string;
  title: string;
}
