import { type ReactNode } from 'react';
import { C } from '../summaryTheme';
import { PeriodicTableSvg } from '../summaryNative';
import { Arrow, Card, Note, Svg, T } from './kit';

const PINK = '#E0567A';
const BLUE = '#2563EB';
const GRID = '#E5E7EB';
const SYM = ['H', 'He', 'Li', 'Be', 'B', 'C', 'N', 'O', 'F', 'Ne', 'Na', 'Mg', 'Al', 'Si', 'P', 'S', 'Cl', 'Ar', 'K', 'Ca'];

/** 原子番号1〜20を横軸にした折れ線グラフ */
function ByNumber({ title, data, max, ticks, mark }: { title: string; data: number[]; max: number; ticks: number[]; mark: string[] }) {
  const px = (i: number) => 40 + i * 15.6;
  const py = (v: number) => 170 - (v / max) * 148;
  return (
    <Card label={title} zoom>
      <Svg h={196} title={title}>
        {ticks.map(v => (
          <g key={v}>
            <line x1={34} x2={344} y1={py(v)} y2={py(v)} stroke={GRID} />
            <T x={30} y={py(v) + 3} a="end" s={9}>{String(v)}</T>
          </g>
        ))}
        <path d="M34 14V170H344" fill="none" stroke={C.ink} />
        <polyline points={data.map((v, i) => `${px(i)},${py(v)}`).join(' ')} fill="none" stroke={BLUE} strokeWidth={1.8} />
        {data.map((v, i) => (
          <g key={i}>
            <circle cx={px(i)} cy={py(v)} r={2.6} fill={mark.includes(SYM[i]) ? PINK : BLUE} />
            {mark.includes(SYM[i]) && <T x={px(i)} y={py(v) - 6} s={10} b halo>{SYM[i]}</T>}
            {(i === 0 || (i + 1) % 5 === 0) && <T x={px(i)} y={182} s={9}>{String(i + 1)}</T>}
          </g>
        ))}
        <T x={344} y={194} a="end" s={10}>原子番号</T>
      </Svg>
    </Card>
  );
}
export const GraphValence = () => (
  <ByNumber title="価電子の数" data={[1, 0, 1, 2, 3, 4, 5, 6, 7, 0, 1, 2, 3, 4, 5, 6, 7, 0, 1, 2]} max={8} ticks={[1, 2, 3, 4, 5, 6, 7]} mark={['He', 'F', 'Ne', 'Cl', 'Ar']} />
);
export const GraphIonization = () => (
  <ByNumber title="イオン化エネルギー〔kJ/mol〕" data={[1312, 2372, 520, 899, 801, 1086, 1402, 1314, 1681, 2081, 496, 738, 578, 786, 1012, 1000, 1251, 1521, 419, 590]} max={2600} ticks={[500, 1000, 1500, 2000, 2500]} mark={['H', 'He', 'Li', 'Ne', 'Na', 'Ar', 'K']} />
);
export const GraphAffinity = () => (
  <ByNumber title="電子親和力〔kJ/mol〕" data={[73, 6, 60, 4, 27, 122, 6, 141, 328, 5, 53, 4, 43, 134, 72, 200, 349, 5, 48, 3]} max={370} ticks={[100, 200, 300]} mark={['He', 'F', 'Ne', 'Cl', 'Ar']} />
);

/** 点が近い物質は、線と重ならない側へラベルを逃がす [dx, dy, 寄せ] */
const BP_LABEL: Record<string, [number, number, 'start' | 'middle' | 'end']> = {
  'H_(2)S': [5, -10, 'start'], 'HCl': [5, -9, 'start'], 'PH_(3)': [-6, 12, 'end'], 'SiH_(4)': [6, 12, 'start'],
  'H_(2)Se': [-2, -9, 'end'], 'AsH_(3)': [-6, -5, 'end'], 'HBr': [6, 9, 'start'], 'GeH_(4)': [2, 16, 'middle'],
  'H_(2)Te': [7, 3, 'start'], 'SbH_(3)': [7, 3, 'start'], 'HI': [7, 4, 'start'], 'SnH_(4)': [7, 4, 'start'],
  'CH_(4)': [-3, -8, 'end'],
};

type BoilingStyle = { dash: string | undefined; mark: 'circle' | 'square' | 'triangle' | 'diamond' };
function BoilingMark({ x, y, mark }: { x: number; y: number; mark: BoilingStyle['mark'] }) {
  if (mark === 'circle') return <circle cx={x} cy={y} r={3.4} fill={C.ink} />;
  if (mark === 'square') return <rect x={x - 3.2} y={y - 3.2} width={6.4} height={6.4} fill="#fff" stroke={C.ink} strokeWidth={1.4} />;
  if (mark === 'triangle') return <path d={`M${x} ${y - 4.4}L${x + 4.2} ${y + 3.2}H${x - 4.2}Z`} fill={C.ink} />;
  return <path d={`M${x} ${y - 4.6}L${x + 4} ${y}L${x} ${y + 4.6}L${x - 4} ${y}Z`} fill="#fff" stroke={C.ink} strokeWidth={1.4} />;
}

export function GraphBoiling() {
  /* 白黒で印刷しても見分けられるよう、色ではなく線の種類と点の形で族を分ける */
  const series: [string, BoilingStyle, [string, number][]][] = [
    ['16族', { dash: undefined, mark: 'circle' }, [['H_(2)O', 100], ['H_(2)S', -61], ['H_(2)Se', -41], ['H_(2)Te', -2]]],
    ['17族', { dash: '8 4', mark: 'square' }, [['HF', 20], ['HCl', -85], ['HBr', -67], ['HI', -35]]],
    ['15族', { dash: '2 3', mark: 'triangle' }, [['NH_(3)', -33], ['PH_(3)', -88], ['AsH_(3)', -62], ['SbH_(3)', -17]]],
    ['14族', { dash: '10 3 2 3', mark: 'diamond' }, [['CH_(4)', -161], ['SiH_(4)', -112], ['GeH_(4)', -88], ['SnH_(4)', -52]]],
  ];
  const px = (i: number) => 70 + i * 76;
  const py = (v: number) => 24 + (120 - v) * 1.1;
  return (
    <Card label="水素化合物の沸点〔℃〕" zoom>
      <Svg h={372} title="水素化合物の沸点">
        {[100, 50, 0, -50, -100, -150].map(v => (
          <g key={v}>
            <line x1={38} x2={340} y1={py(v)} y2={py(v)} stroke={v === 0 ? '#9CA3AF' : GRID} />
            <T x={34} y={py(v) + 3} a="end" s={9}>{String(v)}</T>
          </g>
        ))}
        <path d={`M38 16V${py(-175)}H340`} fill="none" stroke={C.ink} />
        {series.map(([name, st, pts], k) => (
          <g key={name}>
            <polyline points={pts.map(([, v], i) => `${px(i)},${py(v)}`).join(' ')} fill="none" stroke={C.ink} strokeWidth={1.6} strokeDasharray={st.dash} />
            <line x1={52 + k * 78} x2={82 + k * 78} y1={8} y2={8} stroke={C.ink} strokeWidth={1.8} strokeDasharray={st.dash} />
            <BoilingMark x={67 + k * 78} y={8} mark={st.mark} />
            <T x={86 + k * 78} y={12} a="start" s={10} b>{name}</T>
          </g>
        ))}
        {/* 名前は、すべての線を引いたあとに重ねる */}
        {series.map(([name, st, pts]) => (
          <g key={name}>
            {pts.map(([s, v], i) => {
              const [dx, dy, a] = BP_LABEL[s] ?? [0, -8, 'middle'];
              return (
                <g key={s}>
                  <BoilingMark x={px(i)} y={py(v)} mark={st.mark} />
                  <T x={px(i) + dx} y={py(v) + dy} a={a} s={10} halo>{s}</T>
                </g>
              );
            })}
          </g>
        ))}
        <T x={84} y={py(100) + 3} a="start" s={11} color={PINK} b>水素結合で異常に高い</T>
        {['第2周期', '第3周期', '第4周期', '第5周期'].map((s, i) => <T key={s} x={px(i)} y={364} s={10}>{s}</T>)}
      </Svg>
    </Card>
  );
}

/** 汎用の方眼グラフの枠 */
function Plot({ h, xs, ys, xMax, yMax, xl, yl, x0 = 44, y0 = 14, w = 280, ht = 200, children, xf = String, yf = String }: {
  h: number; xs: number[]; ys: number[]; xMax: number; yMax: number; xl: string; yl: string; x0?: number; y0?: number; w?: number; ht?: number;
  children: (px: (v: number) => number, py: (v: number) => number) => ReactNode; xf?: (v: number) => string; yf?: (v: number) => string;
}) {
  const px = (v: number) => x0 + (v / xMax) * w;
  const py = (v: number) => y0 + ht - (v / yMax) * ht;
  return (
    <Svg h={h} title={yl}>
      {xs.map(v => <line key={`x${v}`} x1={px(v)} x2={px(v)} y1={y0} y2={y0 + ht} stroke={GRID} />)}
      {ys.map(v => <line key={`y${v}`} x1={x0} x2={x0 + w} y1={py(v)} y2={py(v)} stroke={GRID} />)}
      <path d={`M${x0} ${y0}V${y0 + ht}H${x0 + w}`} fill="none" stroke={C.ink} />
      {xs.map(v => <T key={v} x={px(v)} y={y0 + ht + 12} s={9}>{xf(v)}</T>)}
      {ys.map(v => <T key={v} x={x0 - 4} y={py(v) + 3} s={9} a="end">{yf(v)}</T>)}
      <T x={x0 + w / 2} y={y0 + ht + 26} s={11}>{xl}</T>
      <T x={4} y={y0 - 4} s={11} a="start">{yl}</T>
      {children(px, py)}
    </Svg>
  );
}
const path = (pts: [number, number][]) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');

export function GraphAmmonia() {
  const pts = Array.from({ length: 66 }, (_, i) => 0.01 + i * 0.002);
  return (
    <Card zoom>
      <Plot h={250} xMax={0.14} yMax={0.05} xs={[0.02, 0.04, 0.06, 0.08, 0.1, 0.12, 0.14]} ys={[0.01, 0.02, 0.03, 0.04, 0.05]} xl="アンモニア水の濃度〔mol/L〕" yl="電離度α" y0={22}>
        {(px, py) => (
          <>
            {Array.from({ length: 35 }, (_, i) => <line key={i} x1={px(i * 0.004)} x2={px(i * 0.004)} y1={py(0.05)} y2={py(0)} stroke={GRID} strokeWidth={0.4} />)}
            {Array.from({ length: 25 }, (_, i) => <line key={i} x1={px(0)} x2={px(0.14)} y1={py(i * 0.002)} y2={py(i * 0.002)} stroke={GRID} strokeWidth={0.4} />)}
            <path d={path(pts.map(c => [px(c), py(Math.sqrt(1.7e-5 / c))]))} fill="none" stroke={BLUE} strokeWidth={2} />
          </>
        )}
      </Plot>
    </Card>
  );
}

export function GraphCO2() {
  const v = (x: number) => Math.min(x, 50) * 0.022;
  return (
    <Card zoom>
      <Plot h={252} xMax={105} yMax={1.3} xs={[20, 40, 60, 80, 100]} ys={[0.44, 0.88, 1.1]} xl="塩酸の体積（mL）" yl="二酸化炭素の質量（g）" y0={22} yf={n => n.toFixed(2).replace('.', '．')}>
        {(px, py) => (
          <>
            {[20, 40, 60, 80, 100].map(x => (
              <g key={x}>
                <path d={`M${px(x)} ${py(0)}V${py(v(x))}H${px(0)}`} fill="none" stroke={C.muted} strokeDasharray="3 3" />
                <circle cx={px(x)} cy={py(v(x))} r={3.4} fill={BLUE} />
              </g>
            ))}
            <path d={path([[px(0), py(0)], [px(50), py(1.1)], [px(103), py(1.1)]])} fill="none" stroke={BLUE} strokeWidth={2} />
          </>
        )}
      </Plot>
    </Card>
  );
}

/* ── 中和滴定曲線 ── */
const KW = 1e-14;
const KA = 1.75e-5;
/** 0.1 mol/L・10 mL を 0.1 mol/L で滴定したときの pH（電荷のつり合いを二分法で解く）。中和点は v = 10 */
export function phAt(v: number, weakAcid: boolean, weakBase: boolean, baseIntoAcid = true) {
  const total = 10 + v;
  const acid = (0.1 * (baseIntoAcid ? 10 : v)) / total;
  const base = (0.1 * (baseIntoAcid ? v : 10)) / total;
  let lo = 0, hi = 14;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    const h = 10 ** -mid;
    const anion = weakAcid ? (acid * KA) / (KA + h) : acid;
    const cation = weakBase ? (base * h) / (h + KW / KA) : base;
    if (h + cation - anion - KW / h > 0) lo = mid;
    else hi = mid;
  }
  return lo;
}
const curve = (f: (v: number) => number, max: number, px: (v: number) => number, py: (v: number) => number) => {
  const xs = Array.from({ length: 201 }, (_, i) => (i * max) / 200);
  return path(xs.map(v => [px(v), py(f(v))]));
};

function Titration({ label, f, xl, pp, mo, eqText, eqPh }: {
  label: string; f: (v: number) => number; xl: string; pp: 'ok' | 'ng' | 'none'; mo: 'ok' | 'ng' | 'none'; eqText: string; eqPh: number;
}) {
  const start = f(0);
  const rising = start < 7;
  return (
    <div style={{ minWidth: 0 }}>
      <Note tone="bare" center lines={[label]} />
      <Plot h={222} xMax={20} yMax={14} xs={[5, 10, 15, 20]} ys={[2, 4, 6, 8, 10, 12, 14]} xl={xl} yl="pH" x0={30} w={300} ht={180}>
        {(px, py) => (
          <>
            {pp !== 'none' && (
              <>
                <rect x={px(0)} y={py(9.8)} width={300} height={py(8) - py(9.8)} fill="#F9A8D4" opacity={0.35} />
              </>
            )}
            {mo !== 'none' && (
              <>
                <rect x={px(0)} y={py(4.4)} width={300} height={py(3.1) - py(4.4)} fill="#FDBA74" opacity={0.45} />
              </>
            )}
            <path d={curve(f, 20, px, py)} fill="none" stroke={BLUE} strokeWidth={2.2} />
            {pp !== 'none' && <T halo x={px(rising ? 0.4 : 20)} y={py(8) - 3} a={rising ? 'start' : 'end'} s={10} color="#BE185D" strike={pp === 'ng'}>フェノールフタレイン</T>}
            {mo !== 'none' && <T halo x={px(20)} y={py(3.1) + 11} a="end" s={10} color="#C2410C" strike={mo === 'ng'}>メチルオレンジ</T>}
            <circle cx={px(0.15)} cy={py(f(0.15))} r={3} fill={C.ink} />
            <T x={px(0.7)} y={py(f(0.15)) + (start > 2 && rising ? 14 : -8)} a="start" s={9} b>START</T>
            <T x={px(19.6)} y={py(f(19.6)) + (f(20) < 2.5 ? 13 : -7)} a="end" s={9} b>GOAL</T>
            <T x={px(10)} y={py(eqPh) + 5} s={16} color="#DC2626" b>★</T>
            <T x={px(10.8)} y={py(eqPh) + 4} a="start" s={12} b halo>{eqText}</T>
          </>
        )}
      </Plot>
    </div>
  );
}

export const Titration1 = () => (
  <Card zoom>
    <Titration label="❶　強酸＋強塩基" f={v => phAt(v, false, false)} xl="NaOHの滴下量〔mL〕" pp="ok" mo="ok" eqPh={7} eqText="{中和点}　pH＝{7}" />
  </Card>
);
export const Titration2 = () => (
  <Card zoom>
    <Titration label="❷　弱酸＋弱塩基（CH_(3)COOHをNH_(3)に滴下）" f={v => phAt(v, true, true, false)} xl="CH_(3)COOHの滴下量〔mL〕" pp="ng" mo="ng" eqPh={7} eqText="pH≒{7}" />
  </Card>
);
export const Titration3 = () => (
  <Card zoom>
    <Titration label="❸　強酸＋弱塩基（HClをNH_(3)に滴下）" f={v => phAt(v, false, true, false)} xl="HClの滴下量〔mL〕" pp="none" mo="ok" eqPh={5.3} eqText="pH＜{7}" />
  </Card>
);
export const Titration4 = () => (
  <Card zoom>
    <Titration label="❹　弱酸＋強塩基（NaOHをCH_(3)COOHに滴下）" f={v => phAt(v, true, false)} xl="NaOHの滴下量〔mL〕" pp="ok" mo="none" eqPh={8.7} eqText="pH＞{7}" />
  </Card>
);

/**
 * NaOH と Na2CO3（各 1.0×10⁻³ mol）を 10 mL に溶かし、0.1 mol/L 塩酸で滴定したときの pH。
 * 第1中和点は v = 20、第2中和点は v = 30。
 */
export function phTwoStage(v: number) {
  const K1 = 4.4e-7, K2 = 4.7e-11;
  const total = 10 + v;
  const na = 3 / total, cl = (0.1 * v) / total, c = 1 / total;
  let lo = 0, hi = 14;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    const h = 10 ** -mid;
    const d = h * h + K1 * h + K1 * K2;
    const anion = c * ((K1 * h + 2 * K1 * K2) / d);
    if (h + na - cl - anion - KW / h > 0) lo = mid;
    else hi = mid;
  }
  return lo;
}

export function TwoStage() {
  const f = phTwoStage;
  return (
    <Card zoom>
      <Svg h={266} title="水酸化ナトリウムと炭酸ナトリウムの二段階滴定">
        {(() => {
          const px = (v: number) => 30 + v * 8;
          const py = (v: number) => 190 - v * 12.5;
          const brace = (a: number, b: number, y: number, label: string) => (
            <g>
              <path d={`M${px(a) + 1} ${y}v5H${px(b) - 1}v-5`} fill="none" stroke={C.ink} />
              <T x={px((a + b) / 2)} y={y + 18} s={12} b>{label}</T>
            </g>
          );
          return (
            <>
              <rect x={px(0)} y={py(9.8)} width={320} height={py(8) - py(9.8)} fill="#F9A8D4" opacity={0.35} />
              <rect x={px(0)} y={py(4.4)} width={320} height={py(3.1) - py(4.4)} fill="#FDBA74" opacity={0.45} />
              <path d={`M30 8V190H352`} fill="none" stroke={C.ink} />
              {[2, 4, 6, 8, 10, 12, 14].map(v => <T key={v} x={26} y={py(v) + 3} a="end" s={9}>{String(v)}</T>)}
              <T x={6} y={10} a="start" s={11}>pH</T>
              <T x={350} y={186} a="end" s={10}>塩酸の滴下量→</T>
              <path d={curve(f, 40, px, py)} fill="none" stroke={BLUE} strokeWidth={2.2} />
              {[10, 20, 30].map(v => <line key={v} x1={px(v)} x2={px(v)} y1={14} y2={190} stroke={C.muted} strokeDasharray="3 3" />)}
              {[20, 30].map(v => <circle key={v} cx={px(v)} cy={py(f(v))} r={3.6} fill="#DC2626" />)}
              <T x={px(40)} y={py(9.8) - 3} a="end" s={10} color="#BE185D" halo>フェノールフタレイン</T>
              <T x={px(0.6)} y={py(3.1) + 11} a="start" s={10} color="#C2410C" halo>メチルオレンジ</T>
              <T x={px(20) + 4} y={py(f(20)) - 8} a="start" s={11} b halo>{'{第1中和点}'}</T>
              <T x={px(30) + 4} y={py(f(30)) - 8} a="start" s={11} b halo>{'{第2中和点}'}</T>
              {brace(0, 20, 196, 'x＋y')}
              {brace(20, 30, 196, 'y')}
              {brace(0, 10, 222, 'x')}
              {brace(10, 20, 222, 'y')}
              <T x={px(20)} y={258} s={11} color={PINK} b>ここの２つの y は「等しい」</T>
            </>
          );
        })()}
      </Svg>
      <Note lines={['第1中和点まで：NaOH＋HCl→NaCl＋H_(2)O', '　　　　　　　　Na_(2)CO_(3)＋HCl→NaHCO_(3)＋NaCl', '第1中和点から第2中和点まで：NaHCO_(3)＋HCl→NaCl＋H_(2)O＋CO_(2)']} />
    </Card>
  );
}

/* ── 周期表の傾向 ── */
export function TrendArrow() {
  return (
    <Card>
      <Svg h={196} title="周期表で右上ほど大きい">
        {Array.from({ length: 7 }, (_, r) =>
          Array.from({ length: 18 }, (_, c) => {
            const on = r === 0 ? c === 0 || c === 17 : r < 3 ? c < 2 || c > 11 : true;
            return on ? <rect key={`${r}-${c}`} x={26 + c * 17} y={20 + r * 20} width={17} height={20} fill={c === 17 ? '#FEF3C7' : '#fff'} stroke="#CBD5E1" /> : null;
          }),
        )}
        <Arrow x1={50} y1={148} x2={300} y2={36} color={PINK} w={9} head={18} />
        <T x={62} y={176} s={14} b>小</T>
        <T x={316} y={16} s={14} b>大</T>
        <T x={180} y={180} s={12} b>イオン化エネルギー／電子親和力</T>
      </Svg>
      <Note center lines={['元素の{周期律}に従って変化', '文章ではなく', '{図で}{把握}すればよい']} />
    </Card>
  );
}

const NONMETAL = new Set([1, 2, 5, 6, 7, 8, 9, 10, 14, 15, 16, 17, 18, 33, 34, 35, 36, 52, 53, 54, 85, 86]);
/* 本番の問題冊子は白黒。色に頼らず、金属＝灰色／非金属＝白、まとまり＝太枠で示す */
const METAL_GRAY = '#D4D4D4';
const GROUP_NAMES: [string, string][] = [
  ['{アルカリ金属}', '1族（Hを除く）'],
  ['{アルカリ土類金属}', '2族'],
  ['{遷移元素}', '3〜12族'],
  ['{ハロゲン}', '17族'],
  ['{貴ガス}', '18族'],
];
const GROUP_OUTLINES: [number, number][][] = [
  [[0, 1], [1, 1], [1, 7], [0, 7]],
  [[1, 1], [2, 1], [2, 7], [1, 7]],
  [[2, 3], [12, 3], [12, 6], [3, 6], [3, 7], [2, 7]],
  [[16, 1], [17, 1], [17, 6], [16, 6]],
  [[17, 0], [18, 0], [18, 6], [17, 6]],
];

export function PeriodicGroups() {
  return (
    <Card zoom label="周期表の分類">
      <div style={{ position: 'relative', width: '100%', aspectRatio: '600 / 259' }}>
        <PeriodicTableSvg width="100%" height="100%" fill={(_, z) => (NONMETAL.has(z) ? '#FFFFFF' : METAL_GRAY)} outlines={GROUP_OUTLINES} />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px 8px' }}>
        {[[METAL_GRAY, '{金属元素}'], ['#FFFFFF', '{非金属元素}']].map(([fill, name]) => (
          <div key={name} style={{ display: 'flex', alignItems: 'center', gap: 5, minWidth: 0 }}>
            <span style={{ width: 14, height: 14, flex: 'none', background: fill, border: `1px solid ${C.ink}` }} />
            <Note tone="bare" lines={[`${fill === METAL_GRAY ? '灰色' : '白'}＝${name}`]} />
          </div>
        ))}
      </div>
      <Note center lines={['太枠で囲んだまとまり', ...GROUP_NAMES.map(([name, range]) => `${name}　${range}`)]} />
    </Card>
  );
}

export function RadiusTable() {
  return (
    <Card zoom label="原子半径">
      <div style={{ position: 'relative', width: '100%', aspectRatio: '600 / 259' }}>
        <PeriodicTableSvg width="100%" height="100%" />
      </div>
      <Svg h={44} title="左下ほど大きく右上ほど小さい">
        <Arrow x1={20} y1={32} x2={320} y2={12} color="#059669" w={6} head={13} />
        <T x={34} y={18} s={13} b>大（左下）</T>
        <T x={300} y={40} s={13} b>小（右上）</T>
      </Svg>
    </Card>
  );
}
