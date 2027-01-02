/*
 * 番号つきの解説（単元ごとの型）。小問 id → 方針と手順。
 * steps は [見出し, 式や説明の行…]。単元の型は UNIT_FRAMES。
 */
import './materials/units/stepAll';
import { STEP_FRAMES, STEP_UNIT_FRAMES } from './materials/units/stepKit';
import { GAS_FRAMES } from './materials/units/stepGasFrames';

export interface SolutionFrame {
  plan: string;
  steps: readonly (readonly [head: string, ...lines: string[]])[];
}

export interface UnitFrame {
  title: string;
  steps: readonly (readonly [head: string, ...lines: string[]])[];
}

export const SOLUTION_FRAMES: Record<string, SolutionFrame> = { ...GAS_FRAMES, ...STEP_FRAMES };

export const UNIT_FRAMES: Record<string, UnitFrame> = {
  ...STEP_UNIT_FRAMES,
  chem_theory_ch01: {
    title: '気体の状態の解き方の型',
    steps: [
      ['分かる量と求める量を書き出す', 'P・V・n（または w と M）・T のうち、どれを聞かれているかを決める。'],
      ['単位をそろえる', '温度は K（＝℃＋273）。R＝8.3×10³ を使うときは、圧力は Pa、体積は L。'],
      ['式を選ぶ', '同じ気体の「前と後」→ P₁V₁/T₁＝P₂V₂/T₂（一定の量は消す）。', 'ある1つの状態 → PV＝nRT。分子量は M＝wRT/PV、密度があれば M＝dRT/P。'],
      ['求める量について変形してから代入する', '数値を先に入れず、V＝nRT/P のように形を作ってから入れる。'],
      ['大小を確かめる', '圧力を上げると体積は減る。温度を上げると体積は増える。'],
    ],
  },
  chem_theory_ch02: {
    title: '混合気体の解き方の型',
    steps: [
      ['気体ごとに量を整理する', '反応があるときは、反応式を書いて「前・変化・後」の物質量を並べる。'],
      ['液体になる物質があるか判定する', 'すべて気体と仮定した圧力＞蒸気圧 → 液体があり、分圧は蒸気圧。'],
      ['分圧を決める', '分圧＝全圧×モル分率。容器をつないだときは、気体ごとに P₁V₁＝P₂V₂。'],
      ['足して全圧にする', '水上置換では、大気圧＝集めた気体の分圧＋水の蒸気圧。'],
    ],
  },
};
