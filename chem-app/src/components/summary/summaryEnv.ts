import { createContext, useContext } from 'react';

/** 描画環境（フロー＝スマホ向けに折り返す / ステージ＝docx の pt 座標どおりの固定レイアウト） */
export interface SummaryEnv {
  /** 文字: 1pt あたりの px（フロー時）。ステージ内は 1 */
  kf: number;
  /** 図・余白: 1pt あたりの px（フロー時。ページ幅 / 523.3pt） */
  ratio: number;
  stage: boolean;
  /** 段落が置かれている枠の幅(pt) */
  availPt: number;
  /** 枠の左端が、ページ余白から何 pt の位置か（「余白基準」の図形用） */
  originX: number;
  /** テキストボックスの中 */
  inBox: boolean;
  /** 表のセルの中 */
  inCell: boolean;
  redSheet: boolean;
  /** 赤シート中に「すべて表示」している */
  revealAll?: boolean;
  /** 囲み枠（Point など）の入れ子の深さ */
  depth?: number;
  /** 1行に縮めて収める処理（FitLine）をしない（図のラベル用） */
  noFit?: boolean;
  /** 下線の飾りをつけない（見出しカードなど） */
  noUl?: boolean;
}

export const DEFAULT_ENV: SummaryEnv = {
  kf: 1.2,
  ratio: 0.7,
  stage: false,
  availPt: 523.3,
  originX: 0,
  inBox: false,
  inCell: false,
  redSheet: false,
  depth: 0,
};

export const EnvContext = createContext<SummaryEnv>(DEFAULT_ENV);
export const useEnv = () => useContext(EnvContext);
