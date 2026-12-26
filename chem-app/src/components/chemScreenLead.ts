/**
 * 化学の問題画面に出す前置き（2026-12-26 ご指摘「図の説明はいらない」）。
 * 図の上側に題があるので、図を言い直すだけの文は出さない。
 * 解くのに必要な数値・条件は残す。解説画面の本文は変えない。
 */

/** 前置きの全部が図の言い直しで、条件が図と設問の中にそろっている問題 */
const FIGURE_ONLY = new Set([
  'chem_basic_matter_ch01_p1',
  'chem_basic_change_ch10_p1',
  'chem_basic_change_ch10_p2',
  'chem_basic_change_ch14_p1',
  'chem_theory_ch03_p2',
  'chem_theory_ch04_p1',
  'chem_theory_ch12_p1',
  'chem_inorganic_ch07_f1',
  'chem_inorganic_ch12_p1',
  'chem_inorganic_ch12_f1',
  'chem_inorganic_ch12_f2',
  'chem_inorganic_ch12_f3',
  'chem_inorganic_ch12_f4',
  'chem_inorganic_ch15_f1',
  'chem_organic_ch07_g1',
  'chem_organic_ch16_k1',
  'chem_polymer_ch03_p1',
  'chem_polymer_ch03_k1',
  'chem_polymer_ch06_g1',
]);

/** 図の言い直しを除き、条件だけを残す問題 */
const CONDITIONS_ONLY: Record<string, string> = {
  chem_basic_matter_ch07_p1:
    '第3周期元素 X の第1〜第5イオン化エネルギー I₁〜I₅ [kJ/mol] は、I₁ = 738, I₂ = 1451, I₃ = 7733, I₄ = 10543, I₅ = 13630。',
  chem_basic_change_ch06_h11: '水に溶けた CO₂ は CO₂ + H₂O ⇄ H⁺ + HCO₃⁻ と電離する。',
  chem_theory_ch05_p1: '√2 = 1.41, √3 = 1.73, π = 3.14 とする。',
  chem_theory_ch08_p1: '水のモル凝固点降下を Kf = 1.85 K·kg/mol とし、強電解質は完全電離するものとする。',
  chem_theory_ch16_p1: 'F = 9.65×10⁴ C/mol、標準状態の気体モル体積 22.4 L/mol、NaOH の式量 40.0 とする。',
  chem_theory_ch16_g2: 'ファラデー定数は 9.65×10⁴ C/mol。',
  chem_inorganic_ch06_f1: '必要があれば H=1.0、C=12、O=16、Na=23、Cl=35.5 を用いよ。',
};

/** 「図1・表1を参照し、問1〜問4に答えよ」の文。後ろの（原子量…）は残す */
const REFER_SENTENCE =
  /(^|。|\n)[^。\n]*(?:図|表)[0-9０-９][^。\n]*?参照し(?:て)?、?問1〜問[0-9]+に答えよ(?:（((?:[^（）\n]|（[^（）\n]*）)*)）)?。/g;

export function screenLead(problemId: string, prose: string): string {
  if (FIGURE_ONLY.has(problemId)) return '';
  const fixed = CONDITIONS_ONLY[problemId];
  if (fixed) return fixed;
  return prose
    .replace(REFER_SENTENCE, (_m, head: string, paren?: string) => {
      const keep = paren && /原子量|式量|[=＝]/.test(paren) ? `（${paren.replace(/^図[^、。]*参照、/, '')}）` : '';
      return head + keep;
    })
    .trim();
}
