import { type ReactNode } from 'react';
import { C } from '../summaryTheme';
import { Arrow, Card, Lead, Svg, T } from './kit';

const BLUE = '#2563EB';
const LIQ = '#BFDBFE';
const glass = { fill: 'none', stroke: C.ink, strokeWidth: 1.5 } as const;
const L = ({ x, y, tx, ty, s, a }: { x: number; y: number; tx: number; ty: number; s: string; a?: 'start' | 'middle' | 'end' }) => (
  <g>
    <Lead x1={x} y1={y} x2={tx} y2={ty - 4} />
    <T x={tx + (a === 'end' ? -3 : a === 'start' ? 3 : 0)} y={ty} a={a} s={12} b halo>{s}</T>
  </g>
);
const Fig = ({ h, title, children }: { h: number; title: string; children: ReactNode }) => (
  <Card><Svg h={h} title={title}>{children}</Svg></Card>
);

export const Filtration = () => (
  <Fig h={210} title="ろ過の装置">
    <path d="M118 50H222L178 112V172L164 180V112Z" {...glass} />
    <path d="M126 56L170 108L214 56" fill="#FEF9C3" stroke={C.ink} strokeWidth={1.1} />
    <path d="M142 74H198L170 107Z" fill={LIQ} />
    <path d="M134 128V200H216V128" {...glass} />
    <path d="M135 168H215V199H135Z" fill={LIQ} />
    <line x1={232} y1={6} x2={182} y2={78} stroke="#64748B" strokeWidth={4} strokeLinecap="round" />
    <path d="M300 30L250 14Q226 10 214 34Q244 52 272 66L310 56Z" {...glass} />
    <L x={226} y={15} tx={92} ty={22} s="ガラス棒" a="end" />
    <L x={132} y={58} tx={80} ty={70} s="ろ紙" a="end" />
    <L x={292} y={50} tx={300} ty={96} s="ビーカー" />
    <L x={160} y={188} tx={80} ty={180} s="ろ液" a="end" />
  </Fig>
);

export const Distillation = () => (
  <Card zoom>
    <Svg h={250} title="蒸留の装置">
      <circle cx={70} cy={130} r={36} {...glass} />
      <path d="M35 138A36 36 0 0 0 105 138Z" fill={LIQ} />
      <path d="M62 95V44H78V95" {...glass} />
      {[[60, 156], [72, 160], [83, 154]].map(([x, y]) => <circle key={x} cx={x} cy={y} r={2.6} fill={C.ink} />)}
      <line x1={70} y1={30} x2={70} y2={76} stroke="#DC2626" strokeWidth={3} strokeLinecap="round" />
      <path d="M78 70L112 84" {...glass} />
      <path d="M108 72L252 148L240 170L96 94Z" fill="#E0F2FE" stroke={C.ink} strokeWidth={1.3} />
      <path d="M100 80L260 165" stroke={C.ink} strokeWidth={5} />
      <path d="M100 80L260 165" stroke="#fff" strokeWidth={2.4} />
      <path d="M260 165Q276 174 276 188" {...glass} />
      <path d="M264 180V196L236 238H316L288 196V180" {...glass} />
      <path d="M248 221H304L314 237H238Z" fill={LIQ} />
      <Arrow x1={238} y1={196} x2={232} y2={164} color={BLUE} w={2.4} />
      <Arrow x1={122} y1={74} x2={128} y2={48} color={BLUE} w={2.4} />
      <rect x={50} y={188} width={40} height={38} rx={4} fill="#E5E7EB" stroke={C.ink} />
      <path d="M70 190Q56 176 70 166Q84 176 70 190Z" fill="#FB923C" />
      <line x1={20} y1={172} x2={120} y2={172} stroke={C.ink} strokeWidth={1.4} />
      <L x={62} y={50} tx={32} ty={30} s="温度計" />
      <L x={38} y={118} tx={28} ty={76} s="枝付きフラスコ" a="start" />
      <L x={60} y={156} tx={22} ty={202} s="沸騰石" />
      <L x={180} y={120} tx={220} ty={76} s="リービッヒ冷却器" />
      <T x={238} y={216} a="end" s={11} color={BLUE} b>冷却水（入口）</T>
      <T x={132} y={42} a="start" s={11} color={BLUE} b>冷却水（出口）</T>
      <L x={272} y={173} tx={318} ty={150} s="アダプター" />
      <L x={300} y={228} tx={180} ty={228} s="三角フラスコ" />
      {[['❶', 70, 143], ['❷', 96, 210], ['❸', 88, 30], ['❹', 210, 196], ['❺', 276, 247]].map(([n, x, y]) => (
        <T key={n} x={x as number} y={y as number} s={15} b color="#BE123C" halo>{n as string}</T>
      ))}
    </Svg>
  </Card>
);

export const SepFunnel = () => (
  <Fig h={200} title="分液ろうと">
    <path d="M160 34H190L188 52Q236 70 214 112L180 146V188L170 196V146L136 112Q114 70 162 52Z" {...glass} />
    <path d="M131 90Q128 104 140 114L168 140H182L210 114Q222 104 219 90Z" fill={LIQ} />
    <path d="M133 72Q129 82 131 90H219Q221 82 217 72Z" fill="#FEF08A" />
    <rect x={158} y={22} width={34} height={12} rx={3} {...glass} />
    <rect x={158} y={158} width={34} height={8} rx={3} fill="#9CA3AF" />
    <path d="M142 168V198H208V168" {...glass} />
    <L x={158} y={28} tx={88} ty={30} s="栓" a="end" />
    <L x={134} y={70} tx={92} ty={66} s="分液ろうと" a="end" />
    <L x={158} y={162} tx={100} ty={164} s="コック" a="end" />
  </Fig>
);

export const Chromatography = () => (
  <Fig h={196} title="ペーパークロマトグラフィー">
    <path d="M110 24V186H230V24" {...glass} />
    <path d="M111 160H229V185H111Z" fill={LIQ} />
    <rect x={150} y={14} width={40} height={162} fill="#FFFEF5" stroke={C.ink} />
    <line x1={150} x2={190} y1={142} y2={142} stroke={C.muted} strokeDasharray="3 2" />
    <circle cx={170} cy={116} r={6} fill="#F59E0B" />
    <circle cx={170} cy={86} r={6} fill="#EC4899" />
    <circle cx={170} cy={54} r={6} fill="#3B82F6" />
    <Arrow x1={204} y1={142} x2={204} y2={50} color={C.muted} />
    <L x={150} y={30} tx={84} ty={34} s="ろ紙" a="end" />
    <L x={160} y={142} tx={84} ty={140} s="原点" a="end" />
    <L x={130} y={172} tx={84} ty={182} s="展開液" a="end" />
  </Fig>
);

export function Particles() {
  const box = (x: number, name: string, pts: [number, number][], move?: boolean) => (
    <g>
      <rect x={x} y={8} width={96} height={86} rx={8} fill="#fff" stroke={C.ink} strokeWidth={1.3} />
      {pts.map(([px, py], i) => (
        <g key={i}>
          <circle cx={x + px} cy={8 + py} r={7} fill="#93C5FD" stroke="#1D4ED8" />
          {move && <Arrow x1={x + px + 7} y1={8 + py - 4} x2={x + px + 17} y2={8 + py - 11} color={C.muted} w={1} head={4} />}
        </g>
      ))}
      <T x={x + 48} y={112} s={14} b>{name}</T>
    </g>
  );
  const solid = [0, 1, 2].flatMap(r => [0, 1, 2, 3, 4].map(c => [20 + c * 14, 50 + r * 14] as [number, number]));
  return (
    <Card plain>
      <Svg h={118} title="固体・液体・気体の粒子のようす">
        {box(8, '固体', solid)}
        {box(122, '液体', [[14, 72], [30, 76], [47, 70], [63, 77], [80, 72], [22, 58], [42, 55], [60, 60], [78, 55], [34, 42], [68, 42]])}
        {box(236, '気体', [[18, 20], [66, 30], [34, 56], [74, 70], [20, 74]], true)}
      </Svg>
    </Card>
  );
}

/* ── 中和滴定の器具 ── */
const VolFlask = ({ x }: { x: number }) => (
  <g transform={`translate(${x} 0)`}>
    <path d="M-7 14V92Q-34 104 -34 128Q-34 140 -24 142H24Q34 140 34 128Q34 104 7 92V14" {...glass} />
    <path d="M-32 118H32Q36 140 24 141H-24Q-36 140 -32 118Z" fill={LIQ} />
    <line x1={-7} x2={7} y1={54} y2={54} stroke="#DC2626" strokeWidth={2} />
  </g>
);
const Pipette = ({ x }: { x: number }) => (
  <g transform={`translate(${x} 0)`}>
    <path d="M-3 10V52Q-13 60 -13 74Q-13 88 -3 96V128L-1 144H1L3 128V96Q13 88 13 74Q13 60 3 52V10Z" {...glass} />
    <line x1={-3} x2={3} y1={34} y2={34} stroke="#DC2626" strokeWidth={2} />
  </g>
);
const Conical = ({ x }: { x: number }) => (
  <g transform={`translate(${x} 0)`}>
    <path d="M-25 52V78L-36 134Q-37 142 -28 142H28Q37 142 36 134L25 78V52" {...glass} />
    <path d="M-31 112H31L35 136Q35 140 28 140H-28Q-35 140 -35 136Z" fill={LIQ} />
  </g>
);
const Burette = ({ x }: { x: number }) => (
  <g transform={`translate(${x} 0)`}>
    <path d="M-7 8V112L-2 124V146H2V124L7 112V8" {...glass} />
    <path d="M-6 36H6V112L2 122H-2L-6 112Z" fill={LIQ} />
    {Array.from({ length: 11 }, (_, i) => <line key={i} x1={-7} x2={i % 5 ? -2 : 1} y1={26 + i * 8} y2={26 + i * 8} stroke={C.ink} />)}
    <rect x={-12} y={124} width={24} height={7} rx={3} fill="#9CA3AF" />
  </g>
);

export const FigVolFlask = () => (
  <Fig h={150} title="メスフラスコ"><VolFlask x={170} /><L x={177} y={54} tx={262} ty={58} s="標線" /></Fig>
);
export const FigHolePipette = () => (
  <Fig h={150} title="ホールピペット"><Pipette x={170} /><L x={173} y={34} tx={252} ty={38} s="{標線}" /></Fig>
);
export const FigConical = () => (
  <Fig h={150} title="コニカルビーカー"><Conical x={170} /></Fig>
);
export const FigPipettor = () => (
  <Fig h={150} title="安全ピペッター">
    <circle cx={170} cy={34} r={28} fill="#FDA4AF" stroke={C.ink} strokeWidth={1.3} />
    <path d="M164 61V98H176V61" fill="#FDA4AF" stroke={C.ink} />
    <path d="M176 78H202V92H176" fill="#FDA4AF" stroke={C.ink} />
    <path d="M167 98V146L170 150L173 146V98" {...glass} />
    <L x={196} y={30} tx={262} ty={28} s="安全ピペッター" />
    <L x={173} y={126} tx={262} ty={124} s="ホールピペット" />
  </Fig>
);
export const FigBurette = () => (
  <Fig h={150} title="ビュレット">
    <Burette x={170} />
    <path d="M166 4Q170 0 174 4" {...glass} />
    <L x={182} y={127} tx={248} ty={130} s="コック" />
    <L x={172} y={142} tx={96} ty={140} s="先端" a="end" />
  </Fig>
);
export const FigQuizGlass = () => (
  <Card zoom>
    <Svg h={172} title="中和滴定で使う器具（ア）〜（エ）">
      <Burette x={46} />
      <Pipette x={122} />
      <Conical x={204} />
      <VolFlask x={294} />
      {['（ア）', '（イ）', '（ウ）', '（エ）'].map((s, i) => <T key={s} x={[46, 122, 204, 294][i]} y={166} s={13} b>{s}</T>)}
    </Svg>
  </Card>
);

/* ── 電池 ── */
function Wire({ y = 18 }: { y?: number }) {
  return (
    <g>
      <path d={`M92 56V${y}H248V56`} fill="none" stroke={C.ink} strokeWidth={1.4} />
      <circle cx={170} cy={y} r={12} fill="#FEF9C3" stroke={C.ink} />
      <path d={`M163 ${y - 7}L177 ${y + 7}M177 ${y - 7}L163 ${y + 7}`} stroke={C.ink} />
      <Arrow x1={106} y1={y - 7} x2={146} y2={y - 7} color={BLUE} />
      <Arrow x1={194} y1={y - 7} x2={234} y2={y - 7} color={BLUE} />
      <T x={126} y={y + 15} s={11} color={BLUE} b>2e^(−)</T>
    </g>
  );
}
function Cell({ salt }: { salt?: boolean }) {
  return (
    <g>
      <path d="M40 80V190H300V80" {...glass} />
      <path d="M41 102H299V189H41Z" fill="#DBEAFE" />
      {salt && (
        <>
          <path d="M170 103H299V189H170Z" fill="#A5F3FC" />
          <line x1={170} x2={170} y1={86} y2={190} stroke={C.ink} strokeWidth={3} strokeDasharray="7 4" />
        </>
      )}
      <rect x={78} y={56} width={28} height={112} fill="#D1D5DB" stroke={C.ink} />
      <rect x={234} y={56} width={28} height={112} fill="#FDBA74" stroke={C.ink} />
      <T x={92} y={92} s={13} b>Zn</T>
      <T x={248} y={92} s={13} b>Cu</T>
      <T x={66} y={50} a="end" s={12} b>（負極）</T>
      <T x={274} y={50} a="start" s={12} b>（正極）</T>
    </g>
  );
}
export const VoltaCell = () => (
  <Card zoom label="ボルタ電池">
    <Svg h={212} title="ボルタ電池">
      <Wire />
      <Cell />
      <T x={142} y={132} s={13}>Zn^(2+)</T>
      <T x={208} y={130} s={13}>H^(+)</T>
      <T x={212} y={160} s={13}>H_(2)</T>
      <Arrow x1={108} y1={136} x2={124} y2={132} />
      <T x={170} y={208} s={12} b>希硫酸 H_(2)SO_(4)</T>
    </Svg>
  </Card>
);
export const DaniellCell = () => (
  <Card zoom label="ダニエル電池">
    <Svg h={222} title="ダニエル電池">
      <Wire />
      <Cell salt />
      <T x={140} y={130} s={13}>Zn^(2+)</T>
      <T x={206} y={130} s={13}>Cu^(2+)</T>
      <Arrow x1={148} y1={152} x2={196} y2={152} color={C.muted} />
      <Arrow x1={194} y1={172} x2={146} y2={172} color={C.muted} />
      <T x={103} y={206} s={12} b>ZnSO_(4)水溶液</T>
      <T x={240} y={206} s={12} b>CuSO_(4)水溶液</T>
      <T x={170} y={220} s={11} color={C.muted}>素焼き板</T>
      <Lead x1={170} y1={190} x2={170} y2={210} />
    </Svg>
  </Card>
);
function Fuel({ label, electrolyte, ion }: { label: string; electrolyte: string; ion: string }) {
  return (
    <Card zoom label={label}>
      <Svg h={222} title={label}>
        <path d="M112 56V18H228V56" fill="none" stroke={C.ink} strokeWidth={1.4} />
        <circle cx={170} cy={18} r={12} fill="#FEF9C3" stroke={C.ink} />
        <Arrow x1={118} y1={11} x2={152} y2={11} color={BLUE} />
        <T x={136} y={34} s={11} color={BLUE} b>e^(−)</T>
        <rect x={100} y={56} width={24} height={130} fill="#D1D5DB" stroke={C.ink} />
        <rect x={216} y={56} width={24} height={130} fill="#D1D5DB" stroke={C.ink} />
        <rect x={124} y={56} width={92} height={130} fill="#DBEAFE" stroke={C.ink} />
        <T x={170} y={76} s={11} b>{electrolyte}</T>
        <T x={170} y={118} s={15} b>{ion}</T>
        <Arrow x1={140} y1={132} x2={200} y2={132} w={3} head={9} />
        <Arrow x1={30} y1={84} x2={98} y2={84} color="#DC2626" w={3} head={9} />
        <T x={56} y={76} s={14} b>H_(2)</T>
        <Arrow x1={310} y1={84} x2={242} y2={84} color="#059669" w={3} head={9} />
        <T x={284} y={76} s={14} b>O_(2)</T>
        <Arrow x1={100} y1={166} x2={32} y2={166} color={C.muted} w={3} head={9} />
        <T x={56} y={158} s={12}>未反応のH_(2)</T>
        <Arrow x1={240} y1={166} x2={308} y2={166} color={BLUE} w={3} head={9} />
        <T x={284} y={158} s={14} b>H_(2)O</T>
        <T x={112} y={204} s={12} b>（負極）</T>
        <T x={228} y={204} s={12} b>（正極）</T>
        <T x={170} y={219} s={11} color={C.muted}>電解質</T>
      </Svg>
    </Card>
  );
}
export const FuelPhosphoric = () => <Fuel label="リン酸形燃料電池" electrolyte="H_(3)PO_(4)水溶液" ion="H^(+)" />;
export const FuelPolymer = () => <Fuel label="固体高分子形燃料電池" electrolyte="高分子膜" ion="H^(+)" />;
