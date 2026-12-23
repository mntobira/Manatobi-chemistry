/** 無機の実験装置図（気体の発生・捕集、イオン交換膜法） */
import type { ReactNode } from 'react';
import { C } from '../summaryTheme';
import { Arrow, Card, Lead, Svg, T } from './kit';

const line = { fill: 'none', stroke: C.ink, strokeWidth: 1.4, strokeLinejoin: 'round', strokeLinecap: 'round' } as const;
const WATER = '#DBEAFE';

/** ガラス管（二重線） */
const Pipe = ({ d }: { d: string }) => (
  <g>
    <path d={d} fill="none" stroke={C.ink} strokeWidth={5} strokeLinejoin="round" />
    <path d={d} fill="none" stroke="#fff" strokeWidth={2.6} strokeLinejoin="round" />
  </g>
);
const Stopper = ({ x, y, w = 22 }: { x: number; y: number; w?: number }) => <rect x={x - w / 2} y={y} width={w} height={8} rx={2} fill="#57534E" />;
const Fig = ({ h, title, children }: { h: number; title: string; children: ReactNode }) => (
  <Card label={title} zoom>
    <Svg h={h} maxW={460} title={title}>{children}</Svg>
  </Card>
);

/** 洗気びん／捕集びん（中心 x） */
const Bottle = ({ x, liquid }: { x: number; liquid?: string }) => (
  <g>
    {liquid && <rect x={x - 24} y={150} width={48} height={32} fill={liquid} />}
    <path d={`M${x - 12} 98V108Q${x - 25} 112 ${x - 25} 124V178Q${x - 25} 183 ${x - 20} 183H${x + 20}Q${x + 25} 183 ${x + 25} 178V124Q${x + 25} 112 ${x + 12} 108V98`} {...line} />
  </g>
);

export const ApparatusChlorine = () => (
  <Fig h={226} title="塩素の発生・精製・捕集">
    {/* 滴下漏斗とフラスコ */}
    <path d="M39 10Q24 16 24 30Q24 44 40 50V66M51 10Q66 16 66 30Q66 44 50 50V66M39 10H51" {...line} />
    <path d="M27 32H63Q60 43 46 48H44Q30 43 27 32Z" fill={WATER} />
    <T x={70} y={22} s={12} a="start">濃塩酸</T>
    <path d="M37 70V86C22 92 14 104 14 118C14 135 28 147 45 147C62 147 76 135 76 118C76 104 68 92 53 86V70" {...line} />
    {[30, 38, 46, 54, 62].map(x => <circle key={x} cx={x} cy={139} r={4} fill="#44403C" />)}
    <Stopper x={45} y={66} />
    <line x1={12} x2={80} y1={150} y2={150} stroke={C.ink} strokeWidth={2} />
    <path d="M45 160Q38 170 45 178Q52 170 45 160Z" fill="#FDBA74" stroke="#EA580C" />
    <path d="M41 180H49V194H41ZM28 194H62" {...line} />
    <T x={45} y={212} s={11.5}>MnO_(2)（加熱）</T>
    {/* 洗気びん */}
    <Bottle x={135} liquid={WATER} />
    <Bottle x={217} liquid="#E7E5E4" />
    <Bottle x={300} />
    <Stopper x={135} y={96} w={30} />
    <Stopper x={217} y={96} w={30} />
    <Stopper x={300} y={96} w={30} />
    <Pipe d="M50 68V54H104L129 172" />
    <Pipe d="M141 122V78H190L211 172" />
    <Pipe d="M223 122V78H272L300 172" />
    <Arrow x1={70} y1={45} x2={94} y2={45} />
    <Arrow x1={154} y1={69} x2={178} y2={69} />
    <Arrow x1={236} y1={69} x2={260} y2={69} />
    <T x={135} y={200} s={11.5} b>洗気びんA：水</T>
    <T x={135} y={215} s={11.5}>{'（{HCl吸収}）'}</T>
    <T x={217} y={200} s={11.5} b>B：濃硫酸</T>
    <T x={217} y={215} s={11.5}>{'（{H_(2)O吸収}）'}</T>
    <T x={300} y={200} s={11.5} b>{'{下方置換}'}</T>
    <T x={300} y={215} s={11.5}>（乾燥Cl_(2)）</T>
  </Fig>
);

export const ApparatusAmmonia = () => (
  <Fig h={236} title="アンモニアの発生・乾燥・捕集">
    <T x={6} y={16} s={12} a="start" b>NH_(4)Cl ＋ Ca(OH)_(2)</T>
    <T x={6} y={31} s={11} a="start">（固体の加熱）</T>
    <Lead x1={40} y1={36} x2={42} y2={74} />
    {/* 口を少し下げた試験管 */}
    <g transform="rotate(14 30 80)">
      <path d="M118 70H40Q24 70 24 82Q24 94 40 94H118" {...line} />
      {[36, 44, 52, 60, 68].map(x => <circle key={x} cx={x} cy={89} r={3.6} fill="#A8A29E" />)}
      <rect x={114} y={70} width={9} height={24} rx={2} fill="#57534E" />
    </g>
    <path d="M44 106Q37 118 44 128Q51 118 44 106Z" fill="#FDBA74" stroke="#EA580C" />
    <path d="M40 130H48V184H40ZM24 184H66" {...line} />
    <T x={72} y={172} s={11} a="start">ガスバーナー</T>
    <Lead x1={50} y1={168} x2={70} y2={168} />
    {/* ソーダ石灰管 */}
    <Pipe d="M113 102H160" />
    <rect x={160} y={91} width={88} height={22} rx={3} {...line} />
    {Array.from({ length: 16 }, (_, i) => <circle key={i} cx={168 + Math.floor(i / 2) * 10.4} cy={97 + (i % 2) * 10} r={4.6} fill="#fff" stroke={C.ink} />)}
    <T x={204} y={134} s={11.5} b>{'{ソーダ石灰}'}</T>
    <T x={204} y={149} s={10.5}>（乾燥剤：CaO＋NaOH）</T>
    <Lead x1={204} y1={114} x2={204} y2={122} />
    {/* 上方置換 */}
    <Pipe d="M248 102H299V42" />
    <path d="M286 86V76H274V30H324V76H312V86" {...line} />
    <T x={268} y={40} s={11.5} a="end" b>{'{上方置換法}'}</T>
    <T x={268} y={56} s={10.5} a="end">（乾燥NH_(3)：</T>
    <T x={268} y={70} s={10.5} a="end">空気より軽い）</T>
    <T x={170} y={208} s={11.5} b color="#B91C1C">{'試験管の口を少し{下向き}にする！'}</T>
    <T x={170} y={225} s={10.5}>（生じた水滴が加熱部へ流れて割れるのを防ぐ）</T>
  </Fig>
);

export const ApparatusForkedTube = () => (
  <Fig h={214} title="ふたまた試験管">
    <path d="M122 166Q138 147 138 147L157 92V30M183 30V92L232 176Q238 192 224 198Q212 202 204 190L170 126L138 190Q130 202 118 198Q106 192 110 178L157 92" {...line} />
    <path d="M127 148L112 176Q108 192 120 196Q130 198 136 188L150 160Z" fill={WATER} />
    <Stopper x={170} y={24} w={30} />
    <Pipe d="M170 46V10H232" />
    {[[192, 128], [203, 132], [197, 141]].map(([x, y]) => <circle key={x} cx={x} cy={y} r={7} fill="#A8A29E" stroke={C.ink} />)}
    <path d="M214 148L204 144" {...line} strokeWidth={2.4} />
    <T x={232} y={108} s={12.5} a="start" b>塊状固体</T>
    <Lead x1={230} y1={109} x2={206} y2={126} />
    <T x={244} y={152} s={12.5} a="start" b>{'{くびれ}'}</T>
    <T x={244} y={167} s={11.5} a="start">（突起）</T>
    <Lead x1={242} y1={148} x2={216} y2={148} />
    <T x={86} y={162} s={12.5} a="end" b>液体（酸）</T>
    <Lead x1={88} y1={159} x2={120} y2={172} />
  </Fig>
);

export const ApparatusKipp = () => (
  <Fig h={250} title="キップの装置">
    <path d="M118 52Q112 26 142 14H178Q208 26 202 52Q196 72 168 80H152Q124 72 118 52Z" {...line} />
    <path d="M119 48H201Q196 70 168 79H152Q124 70 119 48Z" fill={WATER} />
    <path d="M152 80V96Q120 104 120 128Q120 152 152 160V172Q114 180 114 208Q114 240 160 240Q206 240 206 208Q206 180 168 172V160Q200 152 200 134H216V122H200Q196 104 168 96V80" {...line} />
    <path d="M115 206H205Q206 239 160 239Q114 239 115 206Z" fill={WATER} />
    <rect x={155} y={8} width={10} height={220} fill="#fff" stroke={C.ink} strokeWidth={1.2} />
    {[[134, 142], [146, 146], [176, 146], [188, 141], [142, 134], [180, 135]].map(([x, y]) => <circle key={x} cx={x} cy={y} r={7} fill="#A8A29E" stroke={C.ink} />)}
    <rect x={216} y={116} width={8} height={24} rx={2} fill="#57534E" />
    <path d="M224 128H236" {...line} />
    <T x={242} y={132} s={12.5} a="start" b>{'{コック}'}</T>
    <T x={236} y={38} s={12.5} a="start" b>液体（酸）</T>
    <Lead x1={233} y1={36} x2={196} y2={55} />
    <T x={80} y={130} s={12.5} a="end" b>塊状固体</T>
    <Lead x1={82} y1={128} x2={132} y2={140} />
    <T x={80} y={214} s={12.5} a="end" b>液体（酸）</T>
    <Lead x1={82} y1={212} x2={124} y2={220} />
  </Fig>
);

export const ApparatusIonMembrane = () => (
  <Fig h={258} title="イオン交換膜法">
    <rect x={172} y={86} width={106} height={130} fill="#F1F5F9" />
    <path d="M62 86V216H278V86" {...line} />
    <line x1={170} x2={170} y1={86} y2={216} stroke={C.ink} strokeWidth={2} strokeDasharray="6 4" />
    {/* 電源と電極 */}
    <rect x={132} y={8} width={76} height={26} rx={4} {...line} />
    <T x={170} y={26} s={12.5} b>直流電源</T>
    <path d="M132 21H106V104M208 21H234V104" {...line} />
    <T x={119} y={16} s={15} b>＋</T>
    <T x={221} y={16} s={15} b>−</T>
    <rect x={101} y={104} width={10} height={90} rx={3} fill="#44403C" />
    <rect x={229} y={104} width={10} height={90} fill="#D6D3D1" stroke={C.ink} />
    <T x={136} y={52} s={12} b>{'{陽極}'}</T>
    <T x={136} y={67} s={11}>（炭素 C）</T>
    <T x={204} y={52} s={12} b>{'{陰極}'}</T>
    <T x={204} y={67} s={11}>（鉄 Fe）</T>
    {[[92, 118], [88, 140], [95, 160], [90, 98]].map(([x, y]) => <circle key={y} cx={x} cy={y} r={3} {...line} />)}
    {[[250, 118], [255, 140], [248, 160], [252, 98]].map(([x, y]) => <circle key={y} cx={x} cy={y} r={3} {...line} />)}
    <Arrow x1={86} y1={88} x2={86} y2={64} />
    <T x={52} y={58} s={13} b>{'{Cl_(2)}↑'}</T>
    <Arrow x1={256} y1={88} x2={256} y2={64} />
    <T x={288} y={58} s={13} b>{'{H_(2)}↑'}</T>
    <T x={170} y={120} s={11} b halo>{'{Na^(+)}のみ通過'}</T>
    <Arrow x1={140} y1={130} x2={204} y2={130} w={3} head={10} />
    <T x={170} y={158} s={11} halo>Cl^(−)・OH^(−)</T>
    <T x={170} y={173} s={11} halo>不通過 ✕</T>
    <T x={4} y={94} s={10.5} a="start">うすいNaCl水</T>
    <Arrow x1={62} y1={102} x2={32} y2={102} />
    <T x={336} y={94} s={10.5} a="end">濃いNaOH水</T>
    <Arrow x1={278} y1={102} x2={310} y2={102} />
    <T x={30} y={180} s={10.5}>飽和</T>
    <T x={30} y={194} s={10.5}>NaCl水</T>
    <Arrow x1={36} y1={204} x2={62} y2={204} />
    <T x={310} y={180} s={10.5}>純水</T>
    <T x={310} y={194} s={10.5}>（H_(2)O）</T>
    <Arrow x1={306} y1={204} x2={278} y2={204} />
    <T x={116} y={209} s={11.5}>陽極室</T>
    <T x={224} y={209} s={11.5}>陰極室</T>
    <Lead x1={170} y1={216} x2={170} y2={232} />
    <T x={170} y={246} s={12} b>{'{陽イオン交換膜}'}</T>
  </Fig>
);
