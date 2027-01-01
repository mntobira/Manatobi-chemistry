/**
 * 共通テスト型「図を読む問題」の図版（自作SVG）を生成する。
 *   npx tsx scripts/build-kyotsu-figures.ts
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '../public/chemistry/figures/kyotsu');
mkdirSync(OUT, { recursive: true });

const INK = '#111';
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const T = (x: number, y: number, s: string, size = 17, anchor = 'middle', weight = 500) =>
  `<text x="${x}" y="${y}" font-size="${size}" text-anchor="${anchor}" font-weight="${weight}" fill="${INK}">${esc(s)}</text>`;
const L = (d: string, extra = '') => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="2" ${extra}/>`;
const A = (d: string, extra = '') => L(d, `marker-end="url(#a)" ${extra}`);
/** 箱（複数行は | 区切り） */
const box = (cx: number, cy: number, w: number, s: string, size = 16) => {
  const lines = s.split('|');
  const h = lines.length * (size + 6) + 12;
  return `<rect x="${cx - w / 2}" y="${cy - h / 2}" width="${w}" height="${h}" rx="6" fill="#fff" stroke="${INK}" stroke-width="2"/>` +
    lines.map((l, i) => T(cx, cy - h / 2 + 6 + (i + 1) * (size + 6) - 5, l, size)).join('');
};
const save = (name: string, w: number, h: number, body: string) =>
  writeFileSync(join(OUT, `${name}.svg`),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" font-family="'Noto Sans JP','Noto Sans CJK JP',sans-serif">` +
    `<defs><marker id="a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${INK}"/></marker></defs>` +
    `<rect width="${w}" height="${h}" fill="#fff"/>${body}</svg>\n`);

/* ── 分離フロー ── 各段: 操作 → 左に沈殿、下にろ液 */
function flow(name: string, start: string, steps: { op: string; ppt: string }[], last: string) {
  let y = 34;
  let b = box(300, y, 420, start);
  for (const st of steps) {
    b += L(`M300 ${y + 22}V${y + 86}`) + T(312, y + 55, st.op.split('|')[0]!, 15, 'start') +
      (st.op.includes('|') ? T(312, y + 76, st.op.split('|')[1]!, 15, 'start') : '');
    b += A(`M300 ${y + 86}H150V${y + 112}`) + box(150, y + 136, 190, st.ppt);
    b += A(`M300 ${y + 86}H450V${y + 112}`) + box(450, y + 136, 190, 'ろ液');
    y += 136;
    if (st !== steps[steps.length - 1]) { b += L(`M450 ${y + 18}V${y + 30}H300`); y += 30; }
  }
  b += A(`M450 ${y + 18}V${y + 52}`) + box(450, y + 76, 250, last);
  save(name, 600, y + 112, b);
}

flow('flow-ag-cu-al-zn', 'Ag⁺, Cu²⁺, Al³⁺, Zn²⁺ を含む硝酸酸性水溶液', [
  { op: '希塩酸を加える', ppt: '沈殿 A' },
  { op: 'H₂S を通じる', ppt: '沈殿 B' },
  { op: '煮沸後、NH₃ 水を|過剰に加える', ppt: '沈殿 C' },
], '溶液 D');

flow('flow-fe-al-ba-k', 'Fe³⁺, Al³⁺, Ba²⁺, K⁺ を含む水溶液', [
  { op: 'NH₃ 水を過剰に加える', ppt: '沈殿 E' },
  { op: '(NH₄)₂CO₃ 水溶液を|加える', ppt: '沈殿 F' },
], 'ろ液 G');

flow('flow-pb-cu-fe-ca', 'Pb²⁺, Cu²⁺, Fe³⁺, Ca²⁺ を含む硝酸酸性水溶液', [
  { op: '希塩酸を加える', ppt: '沈殿 H' },
  { op: 'H₂S を通じる', ppt: '沈殿 I' },
  { op: '操作X の後、|NH₃ 水を過剰に加える', ppt: '沈殿 J' },
], 'ろ液に (NH₄)₂CO₃ → 沈殿 K');

flow('flow-ag-ba-zn', 'Ag⁺, Ba²⁺, Zn²⁺ を含む硝酸酸性水溶液', [
  { op: '試薬 a を加える', ppt: '白色沈殿 L|(アンモニア水に溶ける)' },
  { op: '試薬 b を加える', ppt: '白色沈殿 M|(強酸にも溶けない)' },
], 'NH₃ 水で塩基性にして H₂S');

/* ── 陰イオン分離 ── */
save('flow-anion', 640, 420,
  box(320, 34, 420, 'Cl⁻, SO₄²⁻, CrO₄²⁻ を含む中性水溶液') +
  L('M320 56V104') + T(334, 92, 'Ba(NO₃)₂ 水溶液を加える', 15, 'start') +
  A('M320 104H160V136') + A('M320 104H480V136') + box(160, 160, 180, '沈殿 N') + box(480, 160, 180, 'ろ液 O') +
  L('M160 180V232') + T(170, 218, '希硝酸を加える', 15, 'start') +
  A('M160 232H80V262') + A('M160 232H250V262') + box(80, 286, 130, '溶けずに|残る固体 P') + box(250, 286, 130, '橙赤色の|溶液 Q') +
  A('M480 180V262') + T(490, 218, 'AgNO₃ 水溶液', 15, 'start') + box(480, 286, 170, '白色沈殿 R'));

/* ── Ca化合物の相関図 ── */
save('ca-cycle', 620, 420,
  box(310, 40, 180, 'CaCO₃') + box(100, 200, 150, 'CaO') + box(310, 360, 180, 'Ca(OH)₂') + box(520, 200, 170, 'Ca(HCO₃)₂') +
  A('M222 50L110 176') + T(140, 98, 'ア') + A('M100 224L218 348') + T(138, 302, 'イ') +
  A('M310 338V62') + T(330, 205, 'ウ') +
  A('M402 36L540 174') + T(496, 92, 'エ') + A('M506 176L382 58') + T(424, 132, 'オ'));

/* ── 実験装置の部品 ── */
const flask = (cx: number, y: number) => L(`M${cx - 14} ${y}V${y + 50}L${cx - 62} ${y + 130}H${cx + 62}L${cx + 14} ${y + 50}V${y}`);
const stopper = (cx: number, y: number) => `<rect x="${cx - 17}" y="${y - 8}" width="34" height="16" fill="#bbb" stroke="${INK}" stroke-width="2"/>`;
const funnel = (cx: number, y: number) => L(`M${cx - 26} ${y}Q${cx - 32} ${y + 44} ${cx - 4} ${y + 56}V${y + 150}M${cx + 26} ${y}Q${cx + 32} ${y + 44} ${cx + 4} ${y + 56}V${y + 150}M${cx - 26} ${y}H${cx + 26}M${cx - 12} ${y + 68}H${cx + 12}`);
const jar = (x: number, y: number) => L(`M${x} ${y}V${y + 130}Q${x} ${y + 140} ${x + 10} ${y + 140}H${x + 80}Q${x + 90} ${y + 140} ${x + 90} ${y + 130}V${y}`);
const liquid = (x: number, y: number, w: number) => L(`M${x} ${y}H${x + w}`, 'stroke-dasharray="7 5"');
const burner = (cx: number, y: number) => `<path d="M${cx} ${y}q-16 24 0 34q16-10 0-34z" fill="#ddd" stroke="${INK}" stroke-width="2"/>` + L(`M${cx - 8} ${y + 36}V${y + 66}M${cx + 8} ${y + 36}V${y + 66}M${cx - 24} ${y + 66}H${cx + 24}`);
/** 洗気びん: 導入管(左)は液中まで、導出管(右)は液面の上 */
const washer = (x: number, y: number) => jar(x, y) + liquid(x, y + 62, 90) + stopper(x + 45, y) + `<rect x="${x}" y="${y - 6}" width="90" height="10" fill="#bbb" stroke="${INK}" stroke-width="2"/>`;

/* 固体+液体 → 下方置換 */
save('gas-generator-down', 560, 330,
  funnel(120, 24) + T(62, 60, '液体 X', 17, 'end') +
  flask(120, 160) + stopper(120, 162) + `<circle cx="100" cy="274" r="9" fill="#999"/><circle cx="122" cy="276" r="11" fill="#999"/><circle cx="145" cy="273" r="9" fill="#999"/>` + T(120, 312, '固体 Y') +
  L('M128 154V130H390V276') + jar(345, 160) + T(390, 320, '集気びん'));

/* 2本の洗気びん */
save('gas-wash', 660, 340,
  funnel(90, 20) + T(122, 40, '希塩酸', 15, 'start') + flask(90, 150) + stopper(90, 152) + T(90, 306, '石灰石') +
  washer(185, 170) + washer(325, 170) + T(230, 336, '液体 C') + T(370, 336, '液体 D') +
  L('M98 144V118H215V268') + L('M255 196V118H355V268') + L('M395 196V118H530V276') + jar(485, 160) + T(530, 336, '捕集'));

/* アンモニア発生（口を上げた誤った装置） */
save('gas-nh3-wrong', 560, 340,
  L('M250 108L52 194A23 23 0 0 0 70 236L268 150') +
  `<path d="M246 104L258 99L278 145L266 150Z" fill="#bbb" stroke="${INK}" stroke-width="2"/>` +
  `<circle cx="80" cy="212" r="10" fill="#999"/><circle cx="100" cy="205" r="10" fill="#999"/><circle cx="118" cy="195" r="9" fill="#999"/>` +
  T(130, 262, 'NH₄Cl と Ca(OH)₂') + burner(90, 270) +
  L('M262 125L330 96H420V70') + L('M375 190V44Q375 34 385 34H455Q465 34 465 44V190') + T(420, 214, '丸底フラスコ(下向き)'));

/* H₂ 発生 → 乾燥 → CuO 還元 → 水の吸収 */
const utube = (x: number) => L(`M${x} 90V210A40 40 0 0 0 ${x + 80} 210V90M${x + 24} 90V210A16 16 0 0 0 ${x + 56} 210V90`) +
  Array.from({ length: 5 }, (_, i) => `<circle cx="${x + 12}" cy="${130 + i * 20}" r="7" fill="#bbb"/><circle cx="${x + 68}" cy="${130 + i * 20}" r="7" fill="#bbb"/>`).join('');
save('cuo-reduction', 760, 320,
  flask(70, 150) + stopper(70, 152) + liquid(33, 252, 74) + T(70, 308, 'Zn＋希硫酸') +
  L('M70 146V70H202V92') + utube(190) + T(230, 290, 'U字管 ア') +
  L('M258 92V70H320V140') + L('M300 140H500M300 180H500M300 140V180M500 140V180') +
  `<rect x="360" y="168" width="80" height="12" fill="#666"/>` + T(400, 128, 'CuO') + burner(400, 192) +
  L('M500 160H550V70H572V92') + utube(560) + T(600, 290, 'U字管 イ') + A('M628 90V60H700') + T(704, 66, '排気', 15, 'start'));

/* 塩素の発生と精製 */
save('gas-cl2', 680, 360,
  funnel(90, 20) + T(122, 40, '液体 X', 15, 'start') + flask(90, 150) + stopper(90, 152) + T(90, 266, 'MnO₂') + burner(90, 286) +
  washer(185, 170) + washer(325, 170) + T(230, 336, '洗気びん Y') + T(370, 336, '洗気びん Z') +
  L('M98 144V118H215V268') + L('M255 196V118H355V268') + L('M395 196V118H540V276') + jar(495, 160) + T(540, 336, '集気びん'));

/* アンモニアソーダ法 */
save('solvay', 760, 500, '<g transform="translate(30 30)">' +
  box(150, 40, 180, '飽和食塩水') + L('M110 60V147') + A('M110 140V147') + box(150, 164, 200, '反応塔') +
  L('M460 274V84H210') + A('M210 84V146') + T(300, 74, '気体 A', 15, 'start') +
  A('M360 164H252') + T(300, 154, '気体 B', 15, 'start') +
  A('M110 184V254') + box(110, 274, 150, '沈殿 C') + A('M110 296V374') + T(122, 340, '加熱', 15, 'start') + box(110, 394, 150, 'Na₂CO₃') +
  A('M34 394H6V164H48') + T(110, 444, '左の経路：気体 B を回収', 15) +
  A('M200 184V274H262') + box(330, 274, 130, 'NH₄Cl') +
  box(600, 40, 150, 'CaCO₃') + A('M600 60V140') + T(612, 104, '加熱', 15, 'start') + box(600, 164, 150, 'CaO＋気体 B') +
  A('M600 186V252') + T(612, 224, '水', 15, 'start') + box(600, 274, 150, 'Ca(OH)₂') +
  A('M396 274H522') + T(459, 296, '混合・加熱', 15) + A('M490 304V430H604') + box(656, 430, 100, 'CaCl₂') + '</g>');

/* ── グラフ ── */
type Pt = [number, number];
function graph(name: string, o: { xl: string; yl: string; xmax: number; ymax: number; xt: number[]; yt: number[]; series: { pts: Pt[]; label?: string; dash?: string; at?: Pt; dots?: boolean }[]; note?: string }) {
  const X = (v: number) => 90 + (v / o.xmax) * 440;
  const Y = (v: number) => 340 - (v / o.ymax) * 290;
  let b = A('M90 340H565') + A('M90 340V28') + T(320, 392, o.xl) + T(14, 20, o.yl, 16, 'start') + T(80, 358, '0', 14, 'end');
  for (const v of o.xt) b += L(`M${X(v)} 340V50`, 'opacity="0.18"') + T(X(v), 362, String(v), 14);
  for (const v of o.yt) b += L(`M90 ${Y(v)}H530`, 'opacity="0.18"') + T(80, Y(v) + 5, String(v), 14, 'end');
  for (const s of o.series) {
    b += L('M' + s.pts.map(([x, y]) => `${X(x)} ${Y(y)}`).join('L'), s.dash ? `stroke-dasharray="${s.dash}"` : '');
    if (s.dots) b += s.pts.map(([x, y]) => `<circle cx="${X(x)}" cy="${Y(y)}" r="5" fill="${INK}"/>`).join('');
    if (s.label && s.at) b += T(X(s.at[0]), Y(s.at[1]), s.label, 16, 'middle', 700);
  }
  if (o.note) b += T(320, 418, o.note, 14);
  save(name, 620, o.note ? 434 : 412, b);
}

graph('graph-cus', { xl: '通じた H₂S の物質量〔×10⁻² mol〕', yl: '沈殿の質量〔g〕', xmax: 4, ymax: 2.4, xt: [1, 2, 3, 4], yt: [0.48, 0.96, 1.44, 1.92],
  series: [{ pts: [[0, 0], [2, 1.92], [4, 1.92]] }] });
graph('graph-ag2cro4', { xl: '加えた 0.20 mol/L AgNO₃ 水溶液の体積〔mL〕', yl: '沈殿の質量〔g〕', xmax: 24, ymax: 0.5, xt: [4, 8, 12, 16, 20, 24], yt: [0.1, 0.2, 0.3, 0.4],
  series: [{ pts: [[0, 0], [12, 0.3984], [24, 0.3984]] }] });
graph('graph-fatty-acid', { xl: '炭素数', yl: '融点〔℃〕（0 ℃ 以上の範囲）', xmax: 22, ymax: 90, xt: [12, 14, 16, 18, 20], yt: [20, 40, 60, 80],
  series: [{ pts: [[12, 44], [14, 54], [16, 63], [18, 70], [20, 75]], dots: true, label: '飽和脂肪酸', at: [13, 66] },
    { pts: [[18, 13]], dots: true, label: 'オレイン酸(C=C 1個)', at: [18, 22] }],
  note: 'C=C を 2個・3個もつ炭素数18の脂肪酸の融点は、いずれも 0 ℃ より低い。' });
graph('graph-polyamide', { xl: '繰り返し単位中の CH₂ の数（偶数）', yl: '融点〔℃〕', xmax: 18, ymax: 360, xt: [4, 8, 12, 16], yt: [100, 200, 300],
  series: [{ pts: [[6, 290], [8, 260], [10, 236], [12, 218], [14, 204]], dots: true, label: '系列P', at: [7, 310] },
    { pts: [[6, 232], [8, 210], [10, 192], [12, 178], [14, 168]], dots: true, dash: '8 5', label: '系列Q', at: [5, 205] }],
  note: '架空のポリアミドの模式データ' });

/* 弱酸の滴定中の化学種濃度（実際の計算値。Ka = 2.0×10⁻⁵, 0.10 mol/L HA 10 mL + 0.10 mol/L NaOH） */
const Ka = 2.0e-5;
const curves: Pt[][] = [[], [], [], []];
for (let v = 0; v <= 20.001; v += 0.25) {
  const V = 10 + v, ca = 1.0 / V, na = (0.1 * v) / V;
  let lo = -14, hi = 0;
  for (let i = 0; i < 80; i++) {
    const m = (lo + hi) / 2, h = 10 ** m;
    if (h + na - 1e-14 / h - (ca * Ka) / (Ka + h) > 0) hi = m; else lo = m;
  }
  const h = 10 ** lo, am = (ca * Ka) / (Ka + h);
  curves[0]!.push([v, ca - am]); curves[1]!.push([v, am]); curves[2]!.push([v, na]); curves[3]!.push([v, 1e-14 / h]);
}
graph('graph-species', { xl: '加えた NaOH 水溶液の体積〔mL〕', yl: '濃度〔mol/L〕', xmax: 20, ymax: 0.11, xt: [5, 10, 15, 20], yt: [0.02, 0.04, 0.06, 0.08, 0.1],
  series: [{ pts: curves[0]!, label: 'a', at: [2, 0.084] }, { pts: curves[1]!, dash: '9 5', label: 'b', at: [13, 0.049] },
    { pts: curves[2]!, dash: '3 4', label: 'c', at: [18, 0.072] }, { pts: curves[3]!, dash: '12 4 3 4', label: 'd', at: [17, 0.03] }] });
/* 電気透析（イオン交換膜で濃縮） */
save('ion-membrane', 640, 300,
  L('M60 60V250H580V60') + L('M230 80V250', 'stroke-dasharray="10 6"') + L('M410 80V250', 'stroke-dasharray="3 5"') +
  L('M90 110V210M550 110V210') + L('M90 110V30H280M550 110V30H360') + L('M280 14V46M296 22V38') + L('M344 14V46M360 22V38') + L('M296 30H344', 'stroke-dasharray="4 4"') +
  T(90, 238, '陽極') + T(550, 238, '陰極') + T(160, 170, '左室') + T(320, 170, '中央室') + T(480, 170, '右室') +
  T(230, 275, '陽イオン交換膜') + T(410, 275, '陰イオン交換膜') + T(320, 205, 'NaCl 水溶液', 14) + T(160, 205, 'NaCl 水溶液', 14) + T(480, 205, 'NaCl 水溶液', 14));
/* ── 化学基礎の網羅分 ── */
graph('graph-zn-h2', { xl: '加えた希硫酸の体積〔mL〕', yl: '発生した水素の体積〔mL〕', xmax: 25, ymax: 140, xt: [5, 10, 15, 20, 25], yt: [40, 80, 120],
  series: [{ pts: [[0, 0], [10, 120], [25, 120]] }] });
graph('graph-mix-molarmass', { xl: '混合気体中の気体 A の物質量の割合〔%〕', yl: '混合気体のモル質量〔g/mol〕', xmax: 100, ymax: 48, xt: [25, 50, 75, 100], yt: [16, 23, 30, 37, 44],
  series: [{ pts: [[0, 44], [100, 16]] }] });
graph('graph-oxalate-heating', { xl: '温度〔℃〕', yl: '固体の質量〔g〕', xmax: 900, ymax: 10, xt: [200, 400, 600, 800], yt: [3.36, 6, 7.68, 8.76],
  series: [{ pts: [[0, 8.76], [120, 8.76], [220, 7.68], [400, 7.68], [500, 6], [660, 6], [800, 3.36], [900, 3.36]] }] });
const frac = (f: (ph: number) => number, from: number, to: number): Pt[] =>
  Array.from({ length: (to - from) * 8 + 1 }, (_, i) => [from + i / 8, f(from + i / 8)] as Pt);
const hco3 = (ph: number) => 100 / (1 + 10 ** (6.35 - ph));
graph('graph-co2-fraction', { xl: 'pH', yl: '存在割合〔%〕（実線 HCO₃⁻、破線 CO₂）', xmax: 9, ymax: 110, xt: [4, 5, 6, 7, 8, 9], yt: [20, 40, 60, 80, 100],
  series: [{ pts: frac(hco3, 4, 9) }, { pts: frac(ph => 100 - hco3(ph), 4, 9), dash: '9 5' }] });
const cl2 = (ph: number) => 100 / (1 + 10 ** (ph - 3.3));
const clo = (ph: number) => (100 - cl2(ph)) / (1 + 10 ** (7.5 - ph));
graph('graph-chlorine-fraction', { xl: 'pH', yl: '存在割合〔%〕', xmax: 12, ymax: 110, xt: [2, 4, 6, 8, 10, 12], yt: [20, 40, 60, 80, 100],
  series: [{ pts: frac(ph => 100 - cl2(ph) - clo(ph), 0, 12), label: 'a', at: [5.5, 104] }, { pts: frac(clo, 0, 12), dash: '9 5', label: 'b', at: [10.5, 90] },
    { pts: frac(cl2, 0, 12), dash: '3 4', label: 'c', at: [1, 104] }] });
/* ── 水銀柱・U字管 ── */
const HG = '#c4c4c4';
const rect = (x: number, y: number, w: number, h: number, fill: string) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`;
const barometer = (x: number, top: number, label: string, above: string) =>
  rect(x - 50, 300, 130, 36, HG) + L(`M${x - 50} 280V336H${x + 80}V280`) + rect(x, top, 30, 312 - top, HG) +
  L(`M${x} 320V40Q${x + 15} 24 ${x + 30} 40V320`) + L(`M${x} ${top}H${x + 30}`) + T(x + 15, 362, label, 16) + T(x + 44, top - 16, above, 15, 'start') +
  A(`M${x - 22} 300V${top}`, 'marker-start="url(#a)"') + L(`M${x - 30} ${top}H${x}`, 'stroke-dasharray="4 4"');
save('mercury-column', 560, 380,
  barometer(110, 62, '液体を入れる前', '真空') + T(78, 190, '760 mm', 15, 'end') +
  barometer(380, 140, '液体を入れた後', '蒸気') + rect(381, 132, 28, 8, '#f0f0f0') + L('M380 132H410') +
  T(424, 141, '残った液体', 15, 'start') + T(348, 225, 'h mm', 15, 'end') + T(168, 325, '水銀', 15));
const uTube = (x: number, leftTop: number, rightTop: number) =>
  `<path d="M${x} ${leftTop}V240A70 70 0 0 0 ${x + 140} 240V${rightTop}H${x + 100}V240A30 30 0 0 1 ${x + 40} 240V${leftTop}Z" fill="#e4e4e4"/>` +
  L(`M${x} 50V240A70 70 0 0 0 ${x + 140} 240V50M${x + 40} 50V240A30 30 0 0 0 ${x + 100} 240V50`) +
  L(`M${x} ${leftTop}H${x + 40}M${x + 100} ${rightTop}H${x + 140}`) + L(`M${x + 70} 270V310`, 'stroke-dasharray="4 3"');
save('utube-osmosis', 640, 380,
  uTube(60, 130, 130) + T(80, 40, 'X の水溶液', 15) + T(180, 40, '純水', 15) + T(130, 336, '半透膜', 15) + T(130, 364, 'はじめ', 17) +
  A('M222 190H368') + T(295, 178, '長時間放置', 15) +
  uTube(390, 105, 155) + L('M430 105H566M530 155H566', 'stroke-dasharray="4 4"') + A('M556 130V105') + A('M556 130V155') +
  T(568, 135, '10 cm', 14, 'start') + T(460, 336, '半透膜', 15) + T(460, 364, '放置後', 17));
/* ── 鉄板の上の水滴 ── */
save('rust-drop', 600, 270,
  T(150, 34, '断面', 17) + rect(30, 180, 240, 34, '#c4c4c4') + L('M30 180H270V214H30Z') +
  '<path d="M70 180Q150 60 230 180Z" fill="#eee" stroke="#111" stroke-width="2"/>' + T(150, 150, '食塩水の水滴', 15) + T(150, 203, '鉄板', 15) +
  T(150, 248, 'まわりは空気', 14) + T(450, 34, '上から見た色', 17) +
  '<circle cx="450" cy="145" r="85" fill="#fff" stroke="#111" stroke-width="2"/><circle cx="450" cy="145" r="42" fill="#fff" stroke="#111" stroke-width="2" stroke-dasharray="6 5"/>' +
  T(450, 151, '青色', 17) + T(450, 82, '赤色', 17) + T(450, 252, '中央部と周辺部', 14));
console.log('ok');
