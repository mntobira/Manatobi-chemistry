/**
 * 単元内の大問を「基礎→発展」の順に並べる。
 * 形式では決めず、「知識1つ・式1つ → 標準 → 実験・図の読解／複合計算 → 初見の思考」の順に単元ごとに決めている。
 * 基本の段階問題（_s1 など）は常に先頭。大問を追加・削除したときは、ここも直す（tests/problemOrder.test.ts）。
 */
export const PROBLEM_ORDER: Readonly<Record<string, string>> = {
  // 化学基礎：物質の構成
  bm01: 'v5 v1 p2 p1 psup3 m1', bm02: 'v1 v2 p2 p1 lab1 lab2 m1', bm03: 'v1 v5 v2 p1 m1 p2', bm04: 'v1 v2 v5 p1 m1 p2',
  bm05: 'v1 v3 p1 v2 v5 m1 h1 p2 psup3', bm06: 'v1 v2 v5 p1 p2 m1 psup3', bm07: 'v1 v5 v2 p2 p1 psup3 m1', bm08: 'v1 v2 p1 p2 m1',
  bm09: 'v1 v5 p1 v2 h11 p2 lab1 m1 k1 psup3', bm10: 'v1 v2 p1 p2', bm11: 'v1 v2 p1 m1 p2', bm12: 'v1 p1 p2 m1',
  bm13: 'p1 lab1 p2 m1', bm14: 'lab1 p1 g1 p2', bm15: 'p2 p1', bm16: 'lab1 m1 p1', bm17: 'm1 p1', bm18: 'h1 p1 p3 p2',
  bm19: 'p2 p1', bm20: 'h1 p2 p3 p1 h2', bm21: 'p1 p2 p3', bm22: 'p1', bm23: 'p1', bm24: 'm1 p1', bm25: 'p1',
  // 化学基礎：物質の変化
  bc01: 'v1 p1 m1 p2 h11', bc02: 'kn1 p1 h13 p2 v1 m1 h11 kn2 h12', bc03: 'p1 v1 h16 m1 p2 h14 psup3 n1 h12 h11 h15 h13 h2 h3 h1',
  bc04: 'p1 m1 h11 p2 h1', bc05: 'v5 p1 m1 p2', bc06: 'h13 v5 v1 p1 m1 k1 p2 h1 h12 h11', bc07: 'v5 p1 m1 v2 p2',
  bc08: 'v1 v5 m1 p2 h11 psup3', bc09: 'm1 p1 lab1 p2 psup3', bc10: 'v1 p1 m1 p2', bc11: 'v5 p1 h11 p2 h13',
  bc12: 'v1 v5 p1 lab1 h11 p2', bc13: 'v5 v1 p1 p2 h1 h11', bc14: 'v5 v1 p1 m1 lab1 p2 psup3', bc15: 'h11 p2 p1', bc16: 'p1 p2',
  bc17: 'p2 p1 lab1', bc18: 'p1 p2', bc19: 'p1', bc20: 'm1 p1', bc21: 'p1 p2', bc22: 'p3 p1 h13 p2 h14 h11 h15 h12 h16',
  bc23: 'p3 p1 lab1', bc24: 'p1 p2 n1', bc25: 'p1', bc26: 'p1', bc27: 'p1', bc28: 'p1',
  // 理論化学
  th01: 'h1 m1 p1 p2', th02: 'm1 p1 h1 p2', th03: 'kn1 h1 p2 n1 p1', th04: 'p1 p2', th05: 'p1 p2 h1', th06: 'p1 m1 p2 n1 h1',
  th07: 'h1 m1 p2 p1 psup3 g1 h2', th08: 'p1 p2 h1 n1', th09: 'h1 p2 p1 psup3', th10: 'h1 m1 p1 p2 g1', th11: 'kn1 p2 p1 h1',
  th12: 'h1 lab1 p1 n1 p2', th13: 'h11 h1 p1 psup3 n1 p2 g1', th14: 'h1 p1 n1 p2', th15: 'p2 h1 n1', th16: 'p2 h1 lab1 p1 g1 g2 n1',
  th17: 'p1 p2', th18: 'p1 psup3 m1 lab1 p2', th19: 'm1 p1 n1 p2', th20: 'h1 p1 p2', th21: 'p1 p2', th22: 'm1 k1 p1',
  th23: 'm1 k1 h1 p1', th24: 'p3 p2 p1', th25: 'm1 p1 lab1', th26: 'p1 p2', th27: 'kn1 m1 p2 h1 p1 lab1', th28: 'p3 p1 p2',
  th29: 'p1', th30: 'm1 k1 p1', th31: 'm1 lab1 p1', th32: 'p1 lab1',
  // 無機化学
  in01: 'p1 m1 k6 k3 k4 k2 p2 k5 g1', in02: 'p1 m1 kn1 k2 k3 k4 p2', in03: 'p1 m1 k6 k3 k2 k4 k5 p2', in04: 'kn1 p1 m1 k3 k2 k4 psup3 p2',
  in05: 'm1 p1 f1 p2 k4 k3 f2 f3 f4 k2 k5 f5', in06: 'p1 k1 h1 k3 f1 k2 p2', in07: 'p1 k1 k4 h11 k2 g1 f1 k3 p2 g2',
  in08: 'p1 kn1 k1 lab1 k3 h1 p2 k2 psup3', in09: 'kn1 h1 p1 k1 k2 k3 n1 h11 p2', in10: 'kn1 p1 k2 k3 k5 h1 p2 f1 n1 h2',
  in11: 'p1 k2 k1 psup3 p2', in12: 'f1 f2 p1 k1 k2 k3 f4 lab1', in13: 'p1 k1 p2 k3', in14: 'p1 k2 k1 p2', in15: 'p1 lab1 f1 p2',
  in16: 'kn1 p1 m1 k1 p2', in17: 'p2 p1', in18: 'p1 h1 p2', in19: 'k1 kn1 k2 p1 g1', in20: 'm1 p1', in21: 'p1 lab1', in22: 'p3 p2 lab1',
  in23: 'p3 p2 p1', in24: 'k1 p1', in25: 'p1 f1', in26: 'p1', in27: 'lab1 p1', in28: 'k2 p1 lab1',
  // 有機化学
  or01: 'p1 p2', or02: 'p1 p2 n1 g1', or03: 'kn1 p1 p2 n1', or04: 'kn1 p2 p1 psup3 lab1 g1', or05: 'kn1 p1 p2', or06: 'p1 p2',
  or07: 'kn1 p1 m1 g1 k1 p2', or08: 'p1 p2 psup3', or09: 'p1 p2', or10: 'p1 psup3 lab1', or11: 'p1 p2 g1 h1', or12: 'p1 lab1 p2',
  or13: 'p1 psup3', or14: 'p2 p1 m1', or15: 'p1 p2 g1', or16: 'k1 p1 p2', or17: 'lab1 p1 p2', or18: 'lab1 m1 p1', or19: 'p1',
  or20: 'p1 p2', or21: 'p1 p2', or22: 'm1 p1', or23: 'lab1 p1', or24: 'p1', or25: 'lab1 p1', or26: 'm1 lab1 p1 h11',
  // 高分子化合物
  po01: 'kn1 p1 m1 p2 lab1', po02: 'p1 m1 p2 psup3', po03: 'kn1 p1 k1 g1 p2', po04: 'kn1 p1 m1 p2', po05: 'h1 p1 p2 psup3',
  po06: 'h11 p1 g1 k1 p2', po07: 'kn1 p1 p2 psup3 lab1', po08: 'h11 p1 kn1 lab1 p2', po09: 'p1 p2', po10: 'p1 p2', po11: 'p1 p2',
  po12: 'h11 p2 p1', po13: 'p2 lab1 p1', po14: 'lab1 p1', po15: 'p1', po16: 'p3 p1 p2', po17: 'p2 p3 p1 lab1', po18: 'p2 p1',
  po19: 'p1', po20: 'p1', po21: 'lab1 p1', po22: 'p1 lab1',
};

const SHORT: Readonly<Record<string, string>> = { basic_matter: 'bm', basic_change: 'bc', theory: 'th', inorganic: 'in', organic: 'or', polymer: 'po' };

export function orderKeyOf(chapterId: string): string {
  const m = chapterId.match(/^chem_(\w+?)_ch(\d+)$/);
  return m ? `${SHORT[m[1]] ?? m[1]}${m[2]}` : chapterId;
}

export function orderBasicToAdvanced<T extends { id: string }>(chapterId: string, problems: readonly T[]): T[] {
  const list = PROBLEM_ORDER[orderKeyOf(chapterId)]?.split(' ') ?? [];
  const rank = (p: T) => {
    const suffix = p.id.slice(chapterId.length + 1);
    if (/^s\d+$/.test(suffix)) return -1;
    const i = list.indexOf(suffix);
    return i < 0 ? list.length : i;
  };
  return [...problems].sort((a, b) => rank(a) - rank(b));
}
