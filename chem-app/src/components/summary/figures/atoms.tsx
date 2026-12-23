import { Fragment, type ReactNode } from 'react';
import { C } from '../summaryTheme';
import { Arrow, Card, Lead, Note, Svg, T } from './kit';

const PINK = '#E0567A';
const BLUE = '#2563EB';

/** 電子殻モデル */
export function Bohr({ cx, cy, shells, r0 = 14, dr = 10, nucleus, sub, label, dot = 2.6 }: {
  cx: number; cy: number; shells: number[]; r0?: number; dr?: number; nucleus?: string; sub?: string; label?: string; dot?: number;
}) {
  return (
    <g>
      {shells.map((n, i) => {
        const r = r0 + dr * i;
        const slots = Array.from({ length: n }, (_, k) => {
          // 第1殻は左右、ほかは上下左右に2個ずつ
          if (i === 0) return n === 1 ? -90 : k * 180;
          const base = [-90, 0, 90, 180][k % 4];
          return base + (n > 4 ? (k < 4 ? -11 : 11) : 0);
        });
        return (
          <g key={i}>
            <circle cx={cx} cy={cy} r={r} fill="none" stroke={C.ink} strokeWidth={0.9} />
            {slots.map((d, k) => (
              <circle key={k} cx={cx + r * Math.cos((d * Math.PI) / 180)} cy={cy + r * Math.sin((d * Math.PI) / 180)} r={dot} fill={C.ink} />
            ))}
          </g>
        );
      })}
      <circle cx={cx} cy={cy} r={r0 - 5} fill="#FDE7C7" stroke="#B45309" strokeWidth={0.8} />
      {nucleus && <T x={cx} y={cy + 4} s={nucleus.length > 2 ? Math.min(10, r0 - 4) : 11} b>{nucleus}</T>}
      {sub && <T x={cx} y={cy + r0 + dr * (shells.length - 1) + 16} s={12} b>{sub}</T>}
      {label && <T x={cx} y={cy - r0 - dr * (shells.length - 1) - 7} s={12}>{label}</T>}
    </g>
  );
}

export function AtomModel() {
  const nucleons: [number, number, boolean][] = [[-6, -6, true], [7, -5, false], [-5, 7, false], [7, 7, true]];
  return (
    <Card>
      <Svg h={236} title="原子の構造の模式図">
        <circle cx={150} cy={112} r={92} fill="#EFF6FF" stroke={C.ink} strokeDasharray="5 4" />
        <circle cx={150} cy={112} r={58} fill="none" stroke={C.muted} strokeWidth={0.8} />
        {[[150, 54], [150, 170], [92, 112], [208, 112]].map(([x, y]) => (
          <g key={`${x}-${y}`}>
            <circle cx={x} cy={y} r={7} fill={BLUE} />
            <T x={x} y={y + 3.5} s={10} color="#fff" b>－</T>
          </g>
        ))}
        {nucleons.map(([dx, dy, p], i) => (
          <g key={i}>
            <circle cx={150 + dx} cy={112 + dy} r={8.5} fill={p ? PINK : '#9CA3AF'} stroke="#fff" />
            {p && <T x={150 + dx} y={112 + dy + 4} s={11} color="#fff" b>＋</T>}
          </g>
        ))}
        <circle cx={150} cy={112} r={20} fill="none" stroke={C.ink} strokeWidth={0.9} />
        <Lead x1={209} y1={108} x2={272} y2={50} />
        <T x={292} y={46} b>{'{電子}'}</T>
        <Lead x1={158} y1={106} x2={266} y2={100} />
        <T x={292} y={104} b>{'{陽子}'}</T>
        <Lead x1={159} y1={120} x2={262} y2={152} />
        <T x={292} y={158} b>{'{中性子}'}</T>
        <Lead x1={132} y1={120} x2={52} y2={170} />
        <T x={36} y={186} b>{'{原子核}'}</T>
        <Lead x1={84} y1={47} x2={52} y2={30} />
        <T x={36} y={24} b>{'{原子}'}</T>
      </Svg>
      <Note center lines={['直径　{10^(―10)m　}程度（原子）', '直径　{10^(―15)～10^(―14)　m　}程度（原子核）']} />
    </Card>
  );
}

export function IsotopeNotation() {
  return (
    <Card>
      <Svg h={104} title="元素記号と質量数・原子番号の書き方">
        <T x={180} y={74} s={52} b>H</T>
        <T x={146} y={46} s={22} b color={PINK}>1</T>
        <T x={146} y={86} s={22} b color={BLUE}>1</T>
        <Lead x1={137} y1={38} x2={96} y2={24} />
        <T x={90} y={26} a="end" s={14} b color={PINK}>{'{質量数}'}</T>
        <Lead x1={137} y1={80} x2={96} y2={88} />
        <T x={90} y={93} a="end" s={14} b color={BLUE}>{'{原子番号}'}</T>
        <Lead x1={202} y1={54} x2={240} y2={50} />
        <T x={244} y={55} a="start" s={14} b>{'{元素記号}'}</T>
      </Svg>
    </Card>
  );
}

/* ── 電子式 ── */
type Pos = 0 | 1 | 2;
function Dots({ x, y, n, horizontal }: { x: number; y: number; n: Pos; horizontal: boolean }) {
  if (!n) return null;
  const ds = n === 1 ? [0] : [-4.5, 4.5];
  return <>{ds.map(d => <circle key={d} cx={x + (horizontal ? d : 0)} cy={y + (horizontal ? 0 : d)} r={2.5} fill={C.ink} />)}</>;
}
export function Atom({ s, x, y, t = 0, b = 0, l = 0, r = 0, size = 24, spread = 0.68 }: { spread?: number; s: string; x: number; y: number; t?: Pos; b?: Pos; l?: Pos; r?: Pos; size?: number }) {
  return (
    <g>
      <T x={x} y={y + size * 0.35} s={size}>{s}</T>
      <Dots x={x} y={y - size * 0.7} n={t} horizontal />
      <Dots x={x} y={y + size * 0.7} n={b} horizontal />
      <Dots x={x - size * spread} y={y} n={l} horizontal={false} />
      <Dots x={x + size * spread} y={y} n={r} horizontal={false} />
    </g>
  );
}
/** 共有電子対（order=1,2,3）。横の結合は縦に並んだ点、縦の結合は横に並んだ点 */
export function Shared({ x, y, order = 1, vertical }: { x: number; y: number; order?: 1 | 2 | 3; vertical?: boolean }) {
  const cols = order === 1 ? [0] : [-4, 4];
  const rows = order === 3 ? [-9, 0, 9] : [-4.5, 4.5];
  return (
    <>
      {cols.flatMap(c => rows.map(r => <circle key={`${c}${r}`} cx={x + (vertical ? r : c)} cy={y + (vertical ? c : r)} r={2.5} fill={C.ink} />))}
    </>
  );
}
const Ring = ({ x, y, w, h, color }: { x: number; y: number; w: number; h: number; color: string }) => (
  <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={Math.min(w, h) / 2} fill="none" stroke={color} strokeWidth={1.3} strokeDasharray="3 2" />
);
const Fig = ({ h, w, maxW, title, children }: { h: number; w?: number; maxW?: number; title: string; children: ReactNode }) => (
  <Card plain>
    <Svg h={h} w={w} maxW={maxW} title={title}>{children}</Svg>
  </Card>
);

export function CovalentHCl() {
  const shell = (cx: number, cy: number, s: string, shells: number[]) => <Bohr cx={cx} cy={cy} shells={shells} r0={13} dr={10} nucleus={s} dot={2.4} />;
  return (
    <Card>
      <Svg h={84} title="水素原子と塩素原子が電子を1つずつ出し合う">
        {shell(70, 42, 'H', [1])}
        <Arrow x1={98} y1={42} x2={158} y2={42} both />
        {shell(210, 42, 'Cl', [2, 8, 7])}
      </Svg>
      <Note lines={['HもClも{非金属元素}', '希ガスの構造を取るためには電子が足りない', '→{足りない電子をお互いに出して（共有して）}', '{安定した電子配置（貴ガス配置）を作りたい}']} />
      <Svg h={90} title="電子を共有した塩化水素">
        <T x={40} y={52} s={30} b>➡</T>
        {shell(148, 45, 'H', [0])}
        {shell(194, 45, 'Cl', [2, 8, 6])}
        <circle cx={171} cy={41} r={2.8} fill={PINK} />
        <circle cx={171} cy={50} r={2.8} fill={PINK} />
        <Ring x={171} y={45.5} w={14} h={24} color={PINK} />
      </Svg>
      <Note lines={['お互いに電子を1つ出して（共有して）、', '{共有電子対をつくり、希ガス配置をつくる}', '（電子2つで電子の対である{電子対}ができ、共有して希ガス配置を目指している）']} />
    </Card>
  );
}

export const DotNames = () => (
  <Fig h={70} title="電子対と不対電子">
    <Atom s="N" x={170} y={38} t={2} b={1} l={1} r={1} size={28} />
    <Ring x={170} y={18} w={24} h={12} color={PINK} />
    <Lead x1={182} y1={16} x2={222} y2={12} />
    <T x={226} y={16} a="start" b>{'{電子対}'}</T>
    <Ring x={151} y={38} w={12} h={12} color={BLUE} />
    <Lead x1={145} y1={38} x2={110} y2={34} />
    <T x={106} y={39} a="end" b>{'{不対電子}'}</T>
  </Fig>
);

export const DotRule = () => (
  <Fig h={64} title="電子は上下左右に分散させて書く">
    <T x={70} y={38} s={22} color="#059669" b>○</T>
    <Atom s="N" x={120} y={32} t={2} b={1} l={1} r={1} />
    <T x={210} y={38} s={22} color="#DC2626" b>✕</T>
    <Atom s="N" x={260} y={32} t={2} l={2} b={1} />
  </Fig>
);
export const NStep1 = () => (
  <Fig h={58} title="4つの電子を上下左右に書く"><Atom s="N" x={170} y={29} t={1} b={1} l={1} r={1} /></Fig>
);
export const NStep2 = () => (
  <Fig h={58} title="残りの1つを入れて電子対にする">
    <Atom s="N" x={170} y={29} t={2} b={1} l={1} r={1} />
    <Ring x={170} y={12.5} w={22} h={11} color={PINK} />
  </Fig>
);

export const LewisCl2 = () => (
  <Fig h={98} title="塩素の電子式">
    <Atom s="Cl" x={42} y={52} t={2} b={2} l={2} r={1} />
    <T x={82} y={59} s={20}>＋</T>
    <Atom s="Cl" x={122} y={52} t={2} b={2} l={1} r={2} />
    <Arrow x1={148} y1={52} x2={188} y2={52} />
    <Atom s="Cl" x={232} y={52} t={2} b={2} l={2} />
    <Shared x={257} y={52} />
    <Atom s="Cl" x={282} y={52} t={2} b={2} r={2} />
    <Ring x={257} y={52} w={14} h={24} color={PINK} />
    <T x={257} y={14} b color={PINK}>{'{共有電子対}'}</T>
    <Ring x={232} y={35} w={24} h={11} color={BLUE} />
    <Ring x={282} y={69} w={24} h={11} color={BLUE} />
    <T x={257} y={94} b color={BLUE}>{'{非共有電子対}'}</T>
  </Fig>
);
export const LewisH2O = () => (
  <Fig h={74} title="水の電子式">
    <Atom s="H" x={30} y={38} r={1} />
    <T x={57} y={45} s={20}>＋</T>
    <Atom s="O" x={90} y={38} t={2} b={2} l={1} r={1} />
    <T x={123} y={45} s={20}>＋</T>
    <Atom s="H" x={150} y={38} l={1} />
    <Arrow x1={175} y1={38} x2={215} y2={38} />
    <Atom s="H" x={242} y={38} />
    <Shared x={258} y={38} />
    <Atom s="O" x={276} y={38} t={2} b={2} />
    <Shared x={294} y={38} />
    <Atom s="H" x={310} y={38} />
  </Fig>
);
const methane = (cx: number, cy: number) => (
  <g>
    <Atom s="C" x={cx} y={cy} />
    {[[0, -36], [0, 36], [-36, 0], [36, 0]].map(([dx, dy]) => (
      <Fragment key={`${dx}${dy}`}>
        <Atom s="H" x={cx + dx} y={cy + dy} />
        <Shared x={cx + dx / 2} y={cy + dy / 2} vertical={dx === 0} />
      </Fragment>
    ))}
  </g>
);
export const LewisCH4 = () => (
  <Fig h={106} title="メタンの電子式">
    <Atom s="C" x={50} y={52} t={1} b={1} l={1} r={1} />
    <T x={88} y={59} s={20}>＋</T>
    <T x={120} y={59} s={20}>4</T>
    <Atom s="H" x={145} y={52} r={1} />
    <Arrow x1={172} y1={52} x2={212} y2={52} />
    {methane(272, 52)}
  </Fig>
);
export const LewisHCl = () => (
  <Fig h={84} title="塩化水素の電子式と価標">
    <Atom s="H" x={44} y={36} r={1} />
    <T x={78} y={43} s={20}>＋</T>
    <Atom s="Cl" x={118} y={36} t={2} b={2} l={1} r={2} />
    <Arrow x1={150} y1={36} x2={196} y2={36} />
    <Atom s="H" x={232} y={36} />
    <Shared x={252} y={36} />
    <Atom s="Cl" x={276} y={36} t={2} b={2} r={2} />
    <Ring x={252} y={36} w={13} h={23} color={PINK} />
    <Lead x1={252} y1={49} x2={228} y2={68} />
    <T x={222} y={78} a="end" b color={PINK}>{'共有電子対 → {価標}'}</T>
  </Fig>
);
export const LewisCO2 = () => (
  <Fig h={76} title="二酸化炭素の電子式">
    <Atom s="O" x={28} y={38} t={2} b={1} l={2} r={1} />
    <T x={55} y={45} s={20}>＋</T>
    <Atom s="C" x={86} y={38} t={1} b={1} l={1} r={1} />
    <T x={117} y={45} s={20}>＋</T>
    <Atom s="O" x={144} y={38} t={2} b={1} l={1} r={2} />
    <Arrow x1={170} y1={38} x2={204} y2={38} />
    <Atom s="O" x={232} y={38} t={2} l={2} />
    <Shared x={254} y={38} order={2} />
    <Atom s="C" x={276} y={38} />
    <Shared x={298} y={38} order={2} />
    <Atom s="O" x={320} y={38} b={2} r={2} />
  </Fig>
);
export const LewisN2 = () => (
  <Fig h={76} title="窒素分子の電子式">
    <Atom s="N" x={46} y={38} l={2} t={1} b={1} r={1} />
    <T x={82} y={45} s={20}>＋</T>
    <Atom s="N" x={120} y={38} r={2} t={1} b={1} l={1} />
    <Arrow x1={150} y1={38} x2={204} y2={38} />
    <Atom s="N" x={240} y={38} l={2} />
    <Shared x={264} y={38} order={3} />
    <Atom s="N" x={288} y={38} r={2} />
  </Fig>
);

function Bond({ x1, x2, y, order }: { x1: number; x2: number; y: number; order: number }) {
  const ys = order === 1 ? [0] : order === 2 ? [-4, 4] : [-6, 0, 6];
  return <>{ys.map(d => <line key={d} x1={x1} x2={x2} y1={y + d} y2={y + d} stroke={C.ink} strokeWidth={1.8} />)}</>;
}
function Struct({ atoms, order, title }: { atoms: string[]; order: number; title: string }) {
  const gap = 66;
  const x0 = 170 - ((atoms.length - 1) * gap) / 2;
  return (
    <Fig h={46} title={title}>
      {atoms.map((a, i) => (
        <Fragment key={i}>
          <T x={x0 + i * gap} y={31} s={24}>{a}</T>
          {i > 0 && <Bond x1={x0 + i * gap - gap + 16} x2={x0 + i * gap - 16} y={23} order={order} />}
        </Fragment>
      ))}
    </Fig>
  );
}
export const StructHCl = () => (
  <><Struct atoms={['H', 'Cl']} order={1} title="塩化水素の構造式" /><Note center tone="bare" lines={['線が{価標}']} /></>
);
export const StructCO2 = () => (
  <><Struct atoms={['O', 'C', 'O']} order={2} title="二酸化炭素の構造式" /><Note center tone="point" lines={['{全ての不対電子を共有電子対にすることが大切！！}']} /></>
);
export const StructN2 = () => (
  <><Struct atoms={['N', 'N']} order={3} title="窒素分子の構造式" /><Note center tone="point" lines={['{全ての不対電子を共有電子対にすることが大切！！}']} /></>
);

/* ── 配位結合 ── */
function Brackets({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  return (
    <>
      <path d={`M${x + 8} ${y}H${x}V${y + h}H${x + 8}M${x + w - 8} ${y}H${x + w}V${y + h}H${x + w - 8}`} fill="none" stroke={C.ink} strokeWidth={1.4} />
      <T x={x + w + 9} y={y + 6} s={18} b>＋</T>
    </>
  );
}
export const CoordNH4 = () => (
  <Fig h={126} title="アンモニウムイオンの配位結合">
    <Atom s="N" x={62} y={62} b={2} />
    {[[0, -36], [-36, 0], [36, 0]].map(([dx, dy]) => (
      <Fragment key={`${dx}${dy}`}>
        <Atom s="H" x={62 + dx} y={62 + dy} />
        <Shared x={62 + dx / 2} y={62 + dy / 2} vertical={dx === 0} />
      </Fragment>
    ))}
    <Ring x={62} y={79} w={24} h={12} color={PINK} />
    <T x={122} y={69} s={20}>＋</T>
    <T x={150} y={69} s={22}>H^(+)</T>
    <Arrow x1={168} y1={62} x2={212} y2={62} />
    <Brackets x={222} y={6} w={98} h={112} />
    {(
      <g>
        <Atom s="N" x={271} y={62} />
        {[[0, -36], [0, 36], [-36, 0], [36, 0]].map(([dx, dy]) => (
          <Fragment key={`${dx}${dy}`}>
            <Atom s="H" x={271 + dx} y={62 + dy} />
            <Shared x={271 + dx / 2} y={62 + dy / 2} vertical={dx === 0} />
          </Fragment>
        ))}
      </g>
    )}
  </Fig>
);
export const CoordH3O = () => (
  <Fig h={100} title="オキソニウムイオンの配位結合">
    <Atom s="O" x={62} y={50} t={2} b={2} />
    <Atom s="H" x={26} y={50} />
    <Shared x={44} y={50} />
    <Atom s="H" x={98} y={50} />
    <Shared x={80} y={50} />
    <Ring x={62} y={33} w={24} h={12} color={PINK} />
    <T x={122} y={57} s={20}>＋</T>
    <T x={150} y={57} s={22}>H^(+)</T>
    <Arrow x1={168} y1={50} x2={212} y2={50} />
    <Brackets x={222} y={3} w={98} h={90} />
    <Atom s="O" x={271} y={56} b={2} />
    <Atom s="H" x={271} y={20} />
    <Shared x={271} y={38} vertical />
    <Atom s="H" x={235} y={56} />
    <Shared x={253} y={56} />
    <Atom s="H" x={307} y={56} />
    <Shared x={289} y={56} />
  </Fig>
);

export const EqCl2 = () => (
  <Fig h={98} title="塩素分子の電子式">
    <Atom s="Cl" x={60} y={50} t={2} b={2} l={2} />
    <Shared x={85} y={50} />
    <Atom s="Cl" x={110} y={50} t={2} b={2} r={2} />
    <Ring x={85} y={50} w={14} h={24} color={PINK} />
    <T x={85} y={12} b color={PINK}>{'{共有電子対}'}</T>
    <Ring x={60} y={67} w={24} h={11} color={BLUE} />
    <Ring x={110} y={67} w={24} h={11} color={BLUE} />
    <T x={85} y={94} b color={BLUE}>{'{非共有電子対}'}</T>
    <Arrow x1={140} y1={50} x2={190} y2={50} />
    <T x={230} y={58} s={24}>Cl</T>
    <Bond x1={247} x2={285} y={50} order={1} />
    <T x={302} y={58} s={24}>Cl</T>
  </Fig>
);
export const EqHCl = () => (
  <Fig h={64} title="塩化水素分子の電子式">
    <Atom s="H" x={66} y={32} />
    <Shared x={86} y={32} />
    <Atom s="Cl" x={110} y={32} t={2} b={2} r={2} />
    <Arrow x1={140} y1={32} x2={190} y2={32} />
    <T x={232} y={40} s={24}>H</T>
    <Bond x1={247} x2={285} y={32} order={1} />
    <T x={302} y={40} s={24}>Cl</T>
  </Fig>
);

/* ── 極性 ── */
const Ball = ({ x, y, s, r = 19, fill = '#fff' }: { x: number; y: number; s: string; r?: number; fill?: string }) => (
  <g>
    <circle cx={x} cy={y} r={r} fill={fill} stroke={C.ink} strokeWidth={1.2} />
    <T x={x} y={y + 5} s={15} b>{s}</T>
  </g>
);
/** 共有電子対が引っ張られる向き（白抜きの矢印） */
function Pull({ x1, y1, x2, y2 }: { x1: number; y1: number; x2: number; y2: number }) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  const a = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
  return (
    <path
      d={`M0 -4H${len - 10}V-9L${len} 0L${len - 10} 9V4H0Z`}
      transform={`translate(${x1} ${y1}) rotate(${a})`}
      fill="#FECDD3"
      stroke="#BE123C"
      strokeWidth={1.2}
    />
  );
}
const O_FILL = '#FECACA';
const N_FILL = '#BFDBFE';
const CL_FILL = '#BBF7D0';
const C_FILL = '#E5E7EB';

export const PolarityDiatomic = () => (
  <Fig h={62} title="二原子分子の極性">
    <Ball x={44} y={31} s="Cl" fill={CL_FILL} />
    <Ball x={126} y={31} s="Cl" fill={CL_FILL} />
    <line x1={63} y1={31} x2={107} y2={31} stroke={C.ink} strokeWidth={2} />
    <Pull x1={83} y1={18} x2={65} y2={18} />
    <Pull x1={87} y1={18} x2={105} y2={18} />
    <Ball x={228} y={31} s="H" r={15} />
    <line x1={243} y1={31} x2={273} y2={31} stroke={C.ink} strokeWidth={2} />
    <Ball x={294} y={31} s="Cl" r={21} fill={CL_FILL} />
    <Pull x1={245} y1={52} x2={283} y2={52} />
  </Fig>
);
export const PolarityCO2 = () => (
  <Fig h={76} title="二酸化炭素は直線形">
    <Ball x={80} y={28} s="O" fill={O_FILL} />
    <Ball x={170} y={28} s="C" fill={C_FILL} />
    <Ball x={260} y={28} s="O" fill={O_FILL} />
    <Bond x1={99} x2={151} y={28} order={2} />
    <Bond x1={189} x2={241} y={28} order={2} />
    <Pull x1={156} y1={60} x2={96} y2={60} />
    <Pull x1={184} y1={60} x2={244} y2={60} />
  </Fig>
);
export const PolarityH2O = () => (
  <Fig h={116} title="水は折れ線形">
    <line x1={170} y1={32} x2={112} y2={84} stroke={C.ink} strokeWidth={2} />
    <line x1={170} y1={32} x2={228} y2={84} stroke={C.ink} strokeWidth={2} />
    <Ball x={170} y={32} s="O" r={22} fill={O_FILL} />
    <Ball x={112} y={84} s="H" r={15} />
    <Ball x={228} y={84} s="H" r={15} />
    <Pull x1={98} y1={68} x2={140} y2={30} />
    <Pull x1={242} y1={68} x2={200} y2={30} />
  </Fig>
);
export const PolarityNH3 = () => (
  <Fig h={130} title="アンモニアは三角錐形">
    {[[50, 92], [96, 108], [142, 92]].map(([x, y]) => <line key={x} x1={96} y1={36} x2={x} y2={y} stroke={C.ink} strokeWidth={2} />)}
    <Ball x={96} y={36} s="N" r={21} fill={N_FILL} />
    <Ball x={50} y={94} s="H" r={14} />
    <Ball x={96} y={112} s="H" r={14} />
    <Ball x={142} y={94} s="H" r={14} />
    <Pull x1={36} y1={76} x2={68} y2={36} />
    <Pull x1={156} y1={76} x2={124} y2={36} />
    <path d="M262 22L212 100L268 118L316 92Z M262 22L268 118" fill="#F1F5F9" stroke={C.ink} strokeWidth={1.1} />
    <path d="M212 100L316 92" stroke={C.ink} strokeDasharray="4 3" fill="none" />
    <T x={310} y={20} b>立体図</T>
    <T x={262} y={17} b>N</T>
    <T x={204} y={106} b>H</T>
    <T x={270} y={129} b>H</T>
    <T x={325} y={96} b>H</T>
  </Fig>
);
export const PolarityCH4 = () => (
  <Fig h={162} title="メタンは正四面体形">
    {[[170, 24], [100, 116], [198, 144], [250, 96]].map(([x, y]) => <line key={`${x}${y}`} x1={178} y1={90} x2={x} y2={y} stroke={C.ink} strokeWidth={2} />)}
    <path d="M170 24L100 116L198 144L250 96Z M170 24L198 144" fill="none" stroke={C.muted} strokeWidth={0.9} />
    <path d="M100 116L250 96" stroke={C.muted} strokeDasharray="4 3" />
    <Ball x={178} y={90} s="C" r={19} fill={C_FILL} />
    <Ball x={170} y={24} s="H" r={14} />
    <Ball x={100} y={116} s="H" r={14} />
    <Ball x={198} y={144} s="H" r={14} />
    <Pull x1={163} y1={43} x2={166} y2={66} />
    <Pull x1={126} y1={95} x2={150} y2={87} />
    <Pull x1={197} y1={121} x2={190} y2={103} />
    <Pull x1={229} y1={83} x2={206} y2={81} />
    <Ball x={250} y={96} s="H" r={14} />
  </Fig>
);

/* ── イオン ── */
export function IonicBond() {
  return (
    <Card>
      <Svg h={124} title="ナトリウム原子から塩素原子へ電子が移る">
        <Bohr cx={84} cy={62} shells={[2, 8, 1]} r0={15} dr={13} nucleus="Na" />
        <path d="M122 50Q170 14 218 48" fill="none" stroke={PINK} strokeWidth={2} />
        <Arrow x1={208} y1={40} x2={220} y2={49} color={PINK} w={2} head={8} />
        <Bohr cx={258} cy={62} shells={[2, 8, 7]} r0={15} dr={13} nucleus="Cl" />
      </Svg>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
        <Note lines={['電子1個を放出してNe型の安定な電子配置になる', '→{金属元素}が', '電子を放出']} />
        <Note lines={['電子1個を受けとりAr型の安定な電子配置になる', '→{非金属元素}が', '電子を受け取る']} />
      </div>
      <Svg h={142} title="ナトリウムイオンと塩化物イオンがクーロン力で引き合う">
        <Bohr cx={80} cy={66} shells={[2, 8]} r0={15} dr={13} nucleus="Na^(+)" />
        <Arrow x1={118} y1={66} x2={146} y2={66} color={PINK} w={5} head={9} />
        <Arrow x1={204} y1={66} x2={188} y2={66} color={PINK} w={5} head={9} />
        <T x={167} y={20} b>{'{クーロン力}'}</T>
        <Bohr cx={260} cy={66} shells={[2, 8, 8]} r0={15} dr={13} nucleus="Cl^(―)" />
      </Svg>
      <Note lines={['お互いがイオンとなり、安定した電子配置となる', '生じた陽イオン（Na^(+)）と陰イオン（Cl^(-)）が静電気的な引力（クーロン力）で互いに引き合う', '＝金属元素と非金属元素の結合＝{イオン結合}']} />
    </Card>
  );
}
