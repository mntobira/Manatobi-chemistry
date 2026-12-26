/**
 * 「（H=1.0, C=12, O=16）」のような原子量の但し書きかどうかを判定する。
 *
 * 以前は「（英字＝数値）」の形をすべて原子量とみなしていたため、
 * 不飽和度の「（U = 1）」や「（pH = 7）」「(Z=12)」「（x = 1）」まで
 * 灰色の囲みになり、選択肢や解説の途中で改行して崩れていた。
 * 元素記号で、値が実際の原子量に近いものだけを原子量とする。
 */
const ATOMIC_WEIGHTS: Record<string, number> = {
  H: 1.008, He: 4.0, Li: 6.94, Be: 9.01, B: 10.8, C: 12.0, N: 14.0, O: 16.0,
  F: 19.0, Ne: 20.2, Na: 23.0, Mg: 24.3, Al: 27.0, Si: 28.1, P: 31.0, S: 32.1,
  Cl: 35.5, Ar: 39.9, K: 39.1, Ca: 40.1, Ti: 47.9, Cr: 52.0, Mn: 54.9, Fe: 55.8,
  Co: 58.9, Ni: 58.7, Cu: 63.5, Zn: 65.4, Br: 79.9, Kr: 83.8, Sr: 87.6, Ag: 108,
  Cd: 112, Sn: 119, I: 127, Xe: 131, Cs: 133, Ba: 137, Pt: 195, Au: 197, Hg: 201,
  Pb: 207, U: 238,
};

export function isAtomicWeightNote(note: string) {
  const pairs = [...note.matchAll(/([A-Za-z]+)[\s ]*[=＝][\s ]*([0-9]+(?:\.[0-9]+)?)/g)];
  return pairs.length > 0 && pairs.every(([, symbol, value]) => {
    const weight = ATOMIC_WEIGHTS[symbol!];
    return weight !== undefined && Math.abs(Number(value) - weight) <= Math.max(0.6, weight * 0.02);
  });
}
