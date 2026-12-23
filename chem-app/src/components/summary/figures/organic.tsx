/** 有機化学の図（スマホの幅で読める大きさで描く） */
import { useId } from 'react';
import { C } from '../summaryTheme';
import { Arrow, Card, Lead, Note, Svg, T } from './kit';
import { RMap, Steps } from './diagram';
import { Chain, Mols, type Atom, type Bond } from './mol';

const glass = { fill: 'none', stroke: C.ink, strokeWidth: 1.6, strokeLinejoin: 'round' as const };
const Flame = ({ x, y }: { x: number; y: number }) => (
  <g>
    <path d={`M${x} ${y}c-6 7-6 13 0 15c6-2 6-8 0-15z`} fill="#F59E0B" />
    <rect x={x - 3} y={y + 16} width={6} height={13} fill="#B8B2AA" stroke={C.ink} strokeWidth={0.8} />
  </g>
);

/** U字管（粒を詰めた吸収管） */
const UTube = ({ cx, fill, grain }: { cx: number; fill: string; grain: string }) => (
  <g>
    <path d={`M${cx - 20} 60v52a20 20 0 0 0 40 0v-52h-12v52a8 8 0 0 1-16 0v-52z`} fill={fill} stroke={C.ink} strokeWidth={1.6} />
    {[[-14, 78], [-14, 92], [-14, 106], [14, 78], [14, 92], [14, 106], [-8, 122], [0, 126], [8, 122]].map(([dx, y], i) => (
      <circle key={i} cx={cx + dx} cy={y} r={3.4} fill={grain} stroke={C.muted} strokeWidth={0.6} />
    ))}
  </g>
);

export function ElementalAnalysis() {
  return (
    <Card label="元素分析の装置（燃焼させて吸収する）" zoom>
      <Svg h={196} title="元素分析の燃焼装置と吸収管" maxH="none">
        {/* 燃焼管 */}
        <path d="M2 72h24" {...glass} />
        <rect x={26} y={60} width={146} height={24} rx={6} {...glass} />
        <path d="M46 76h36l-5 6H51z" fill="#8B5E3C" />
        {[118, 127, 136, 145, 154, 122, 132, 141, 150].map((x, i) => <circle key={i} cx={x} cy={i < 5 ? 78 : 70} r={4} fill="#3F3A36" />)}
        <Flame x={64} y={90} />
        <Flame x={126} y={90} />
        <Flame x={150} y={90} />
        {/* 導管 */}
        <path d="M172 72h8V44h14v16M222 60V44h60v16M310 60V44h26" {...glass} />
        <UTube cx={208} fill="#fff" grain="#E5E7EB" />
        <UTube cx={296} fill="#fff" grain="#D6D3C9" />
        <Arrow x1={2} y1={72} x2={20} y2={72} />
        <Arrow x1={320} y1={44} x2={338} y2={44} />
        <T x={2} y={52} a="start" s={11}>{'乾いたO_(2)'}</T>
        <Lead x1={62} y1={76} x2={66} y2={40} />
        <T x={66} y={36} s={12} b>試料</T>
        <Lead x1={136} y1={68} x2={132} y2={40} />
        <T x={132} y={22} s={12} b>{'{CuO}'}</T>
        <T x={132} y={36} s={10.5}>完全に酸化</T>
        <T x={104} y={136} s={11}>加熱する</T>
        <T x={212} y={150} s={11} b>{'① {塩化カルシウム}'}</T>
        <T x={212} y={166} s={11} color={C.navy}>{'H_(2)O を吸収'}</T>
        <T x={302} y={150} s={11} b>{'② {ソーダ石灰}'}</T>
        <T x={302} y={166} s={11} color={C.navy}>{'CO_(2) を吸収'}</T>
        <T x={170} y={190} s={11.5}>{'増えた質量 ＝ 生じた H_(2)O・CO_(2) の質量'}</T>
      </Svg>
    </Card>
  );
}

export function FormulaSteps() {
  return (
    <Steps
      title="元素の質量から分子式を決めるまで"
      items={[
        { t: '各元素の質量', s: 'C・H は吸収管の増加分から、O は残り' },
        { via: '÷原子量', how: 'C÷12、H÷1.0、O÷16' },
        { t: '物質量の比 C : H : O', s: '一番小さい値で割って{整数比}にする' },
        { via: '比を右下の数にする' },
        { t: '{組成式}', s: '例：CH2O（式量 30）' },
        { via: '分子量を使う', how: 'n ＝ 分子量 ÷ 組成式の式量' },
        { t: '{分子式} ＝（組成式）× n', s: '例：分子量 60 なら n＝2 → C2H4O2', end: true },
      ]}
      notes={['分子量は、気体の状態方程式・凝固点降下・{中和滴定}などから求める']}
    />
  );
}

export function CisTrans() {
  const bonds: Bond[] = [[0, 1, 2], [0, 2], [0, 3], [1, 4], [1, 5]];
  const mol = (a: string, b: string, c: string, d: string): Atom[] => [
    [66, 46, 'C'], [104, 46, 'C'], [34, 18, a], [34, 74, b], [136, 18, c], [136, 74, d],
  ];
  return (
    <Mols
      title="2-ブテンのシス形とトランス形"
      cols={2}
      items={[
        { name: 'シス-2-ブテン', note: ['CH3 が{同じ側}'], atoms: mol('H3C', 'H', 'CH3', 'H'), bonds },
        { name: 'トランス-2-ブテン', note: ['CH3 が{反対側}'], atoms: mol('H3C', 'H', 'H', 'CH3'), bonds },
      ]}
      notes={['二重結合は{回転できない}ので、この2つは別の物質（沸点などが異なる）']}
    />
  );
}

export function Enantiomers() {
  const bonds: Bond[] = [[0, 1], [0, 2], [0, 3, 1, 'w'], [0, 4, 1, 'h']];
  const L: Atom[] = [[92, 74, 'C*'], [92, 24, 'COOH'], [138, 96, 'OH'], [66, 118, 'CH3'], [40, 62, 'H']];
  const D: Atom[] = [[248, 74, 'C*'], [248, 24, 'COOH'], [202, 96, 'HO'], [274, 118, 'H3C'], [300, 62, 'H']];
  return (
    <Card label="乳酸の鏡像異性体" zoom>
      <Svg h={160} title="L-乳酸と D-乳酸は鏡に映した関係" maxH="none">
        <line x1={170} y1={8} x2={170} y2={132} stroke={C.rose} strokeWidth={1.6} strokeDasharray="6 4" />
        <T x={170} y={146} s={11} color={C.rose} b>鏡</T>
        <Chain atoms={L} bonds={bonds} />
        <Chain atoms={D} bonds={bonds} />
        <T x={82} y={150} s={12.5} b>L-乳酸</T>
        <T x={258} y={150} s={12.5} b>D-乳酸</T>
      </Svg>
      <Note lines={['くさび形は{手前}、点線は{奥}に向かう結合。どう回しても重ね合わせられない']} />
    </Card>
  );
}

export function Shapes() {
  return (
    <Mols
      title="炭素原子のまわりの形"
      cols={3}
      items={[
        {
          name: 'メタン', note: ['{正四面体}形', '約109.5°'],
          atoms: [[52, 46, 'C'], [52, 12, 'H'], [20, 62, 'H'], [66, 78, 'H'], [92, 52, 'H']],
          bonds: [[0, 1], [0, 2], [0, 3, 1, 'w'], [0, 4, 1, 'h']],
        },
        {
          name: 'エチレン', note: ['すべて{同じ平面}', '約120°'],
          atoms: [[41, 46, 'C'], [72, 46, 'C'], [18, 20, 'H'], [18, 72, 'H'], [95, 20, 'H'], [95, 72, 'H']],
          bonds: [[0, 1, 2], [0, 2], [0, 3], [1, 4], [1, 5]],
        },
        {
          name: 'アセチレン', note: ['{一直線}', '180°'],
          atoms: [[12, 46, 'H'], [40, 46, 'C'], [73, 46, 'C'], [101, 46, 'H']],
          bonds: [[0, 1], [1, 2, 3], [2, 3]],
        },
      ]}
    />
  );
}

export function Chlorination() {
  return (
    <RMap
      title="メタンの置換反応（光を当てた塩素）"
      h={132}
      nodes={[
        { id: 'a', x: 44, y: 4, w: 80, t: 'CH4', s: ['メタン'], tone: 'core' },
        { id: 'b', x: 170, y: 4, w: 84, t: 'CH3Cl', s: ['クロロメタン'] },
        { id: 'c', x: 296, y: 4, w: 84, t: 'CH2Cl2', s: ['ジクロロメタン'] },
        { id: 'd', x: 296, y: 88, w: 84, t: 'CHCl3', s: ['クロロホルム'] },
        { id: 'e', x: 170, y: 88, w: 84, t: 'CCl4', s: ['四塩化炭素'] },
      ]}
      edges={[
        { a: 'a', b: 'b', ay: 23, l: 'Cl2', at: [106, 17] },
        { a: 'b', b: 'c', ay: 23, l: 'Cl2', at: [233, 17] },
        { a: 'c', b: 'd', ax: 296, l: 'Cl2', at: [301, 69, 'start'] },
        { a: 'd', b: 'e', ay: 107, l: 'Cl2', at: [233, 101] },
      ]}
      notes={['1回ごとに H が1つ Cl に置き換わり、{HCl}が生じる（置換反応）']}
    />
  );
}

export function EthyleneMap() {
  return (
    <RMap
      title="エチレンを中心にした反応"
      h={260}
      nodes={[
        { id: 'et', x: 56, y: 4, w: 100, t: 'CH3CH3', s: ['エタン'] },
        { id: 'cl', x: 170, y: 4, w: 100, t: 'CH3CH2Cl', s: ['クロロエタン'] },
        { id: 'br', x: 282, y: 4, w: 112, t: 'CH2BrCH2Br', s: ['1,2-ジブロモエタン'] },
        { id: 'c', x: 170, y: 116, w: 150, t: 'CH2=CH2', s: ['エチレン'], tone: 'core' },
        { id: 'pe', x: 58, y: 216, w: 108, t: '[CH2-CH2]_(n)', s: ['ポリエチレン'] },
        { id: 'oh', x: 170, y: 216, w: 100, t: 'C2H5OH', s: ['エタノール'] },
        { id: 'al', x: 282, y: 216, w: 112, t: 'CH3CHO', s: ['アセトアルデヒド'] },
      ]}
      edges={[
        { a: 'c', b: 'et', l: '＋H2（Ni）', at: [112, 86, 'end'] },
        { a: 'c', b: 'cl', ax: 170, l: '＋HCl', at: [175, 68, 'start'] },
        { a: 'c', b: 'br', l: '＋{Br2}', at: [228, 88, 'start'] },
        { a: 'c', b: 'pe', l: '{付加重合}', at: [108, 184, 'end'] },
        { a: 'oh', b: 'c', ax: 156, l: '脱水', at: [151, 191, 'end'] },
        { a: 'c', b: 'oh', ax: 184, l: '＋H2O', at: [189, 191, 'start'] },
        { a: 'c', b: 'al', l: ['O2', 'PdCl2・CuCl2'], at: [240, 178, 'start'] },
      ]}
      notes={[
        '臭素水の赤褐色が{消える} → 不飽和結合の検出',
        'エタノール＋濃H2SO4：{160〜170℃}でエチレン、{130〜140℃}でジエチルエーテル',
      ]}
    />
  );
}

export function AcetyleneMap() {
  return (
    <RMap
      title="アセチレンを中心にした反応"
      h={278}
      nodes={[
        { id: 'vc', x: 56, y: 4, w: 100, t: 'CH2=CHCl', s: ['塩化ビニル'] },
        { id: 'va', x: 170, y: 4, w: 112, t: 'CH2=CHOCOCH3', s: ['酢酸ビニル'] },
        { id: 'an', x: 284, y: 4, w: 104, t: 'CH2=CHCN', s: ['アクリロニトリル'] },
        { id: 'ag', x: 36, y: 112, w: 68, t: 'Ag2C2', s: ['{白色}沈殿'], tone: 'fill' },
        { id: 'c', x: 170, y: 112, w: 112, t: 'HC≡CH', s: ['アセチレン'], tone: 'core' },
        { id: 'en', x: 58, y: 214, w: 100, t: 'CH2=CH2', s: ['エチレン'] },
        { id: 'al', x: 170, y: 214, w: 104, t: 'CH3CHO', s: ['アセトアルデヒド'] },
        { id: 'bz', x: 284, y: 214, w: 100, t: 'ベンゼン', ring: [] },
      ]}
      edges={[
        { a: 'c', b: 'vc', l: '＋HCl', at: [110, 84, 'end'] },
        { a: 'c', b: 'va', ax: 170, l: '＋CH3COOH', at: [175, 62, 'start'] },
        { a: 'c', b: 'an', l: '＋HCN', at: [229, 92, 'start'] },
        { a: 'c', b: 'ag', ay: 131, l: 'Ag^+', at: [92, 125] },
        { a: 'c', b: 'en', l: '＋H2（Ni）', at: [106, 186, 'end'] },
        { a: 'c', b: 'al', ax: 170, l: ['＋H2O', '（HgSO4）'], at: [174, 176, 'start'] },
        { a: 'c', b: 'bz', l: ['{3分子}重合', '（Fe・高温）'], at: [236, 172, 'start'] },
      ]}
      notes={[
        'Ag^+ はアンモニア性硝酸銀水溶液。生じる沈殿は{銀アセチリド}',
        '水の付加でできる{ビニルアルコール}は不安定で、すぐ CH3CHO になる',
      ]}
    />
  );
}

export function Ozonolysis() {
  const top: Atom[] = [[148, 42, 'C'], [192, 42, 'C'], [120, 16, 'R^(1)'], [120, 68, 'R^(2)'], [220, 16, 'R^(3)'], [220, 68, 'R^(4)']];
  const left: Atom[] = [[80, 154, 'C'], [120, 154, 'O'], [52, 128, 'R^(1)'], [52, 180, 'R^(2)']];
  const right: Atom[] = [[260, 154, 'C'], [220, 154, 'O'], [288, 128, 'R^(3)'], [288, 180, 'R^(4)']];
  return (
    <Card label="オゾン分解（C=C を切って =O をつける）" zoom>
      <Svg h={196} title="アルケンのオゾン分解" maxH="none">
        <Chain atoms={top} bonds={[[0, 1, 2], [0, 2], [0, 3], [1, 4], [1, 5]]} />
        <line x1={170} y1={14} x2={170} y2={70} stroke={C.rose} strokeWidth={1.8} strokeDasharray="5 4" />
        <T x={176} y={80} a="start" s={10.5} color={C.rose} b>ここで切れる</T>
        <Arrow x1={170} y1={86} x2={170} y2={126} />
        <T x={162} y={104} a="end" s={11.5} color={C.navy}>{'① O_(3)'}</T>
        <T x={162} y={120} a="end" s={11.5} color={C.navy}>② Zn で還元</T>
        <Chain atoms={left} bonds={[[0, 1, 2], [0, 2], [0, 3]]} />
        <Chain atoms={right} bonds={[[0, 1, 2], [0, 2], [0, 3]]} />
        <T x={170} y={159} s={15} b>＋</T>
      </Svg>
      <Note lines={['R が H なら{アルデヒド}、炭化水素基どうしなら{ケトン}', '例：2-メチル-2-ブテン → {アセトン} ＋ アセトアルデヒド']} />
    </Card>
  );
}

export function OilTower() {
  const heat = useId();
  const out: [number, string, string][] = [
    [30, '石油ガス（LPG）', '30℃以下'],
    [78, 'ナフサ（粗製ガソリン）', '30〜180℃'],
    [126, '灯油', '170〜250℃'],
    [174, '軽油', '240〜350℃'],
    [222, '残油（重油など）', '350℃以上'],
  ];
  return (
    <Card label="原油の分留（精留塔）" zoom>
      <Svg h={246} title="精留塔の上の段ほど沸点の低い成分が出る" maxH="none">
        <defs>
          <linearGradient id={heat} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#E3F0FA" />
            <stop offset="1" stopColor="#F9D7C2" />
          </linearGradient>
        </defs>
        <rect x={100} y={12} width={52} height={226} rx={20} fill={`url(#${heat})`} stroke={C.ink} strokeWidth={1.6} />
        {[54, 102, 150, 198].map(y => <line key={y} x1={102} y1={y} x2={150} y2={y} stroke={C.ink} strokeWidth={1} strokeDasharray="5 3" />)}
        {out.map(([y, name, temp]) => (
          <g key={name}>
            <Arrow x1={152} y1={y} x2={176} y2={y} />
            <T x={182} y={y - 1} a="start" s={12} b>{name}</T>
            <T x={182} y={y + 14} a="start" s={11} color={C.navy}>{temp}</T>
          </g>
        ))}
        <rect x={16} y={190} width={52} height={36} rx={5} fill="#FDE9C8" stroke={C.ink} strokeWidth={1.4} />
        <T x={42} y={213} s={11.5} b>加熱炉</T>
        <Arrow x1={68} y1={208} x2={100} y2={208} />
        <Arrow x1={42} y1={245} x2={42} y2={227} />
        <T x={48} y={242} a="start" s={11}>原油</T>
        <T x={52} y={24} s={12} b color="#2563EB">{'{低温}'}</T>
        <Arrow x1={52} y1={160} x2={52} y2={34} color={C.muted} />
        <T x={52} y={178} s={12} b color="#C2410C">高温</T>
      </Svg>
      <Note lines={['沸点の{低い}成分ほど、上の段から出てくる']} center />
    </Card>
  );
}
