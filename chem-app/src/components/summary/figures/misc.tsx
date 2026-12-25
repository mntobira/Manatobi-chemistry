import { type ReactNode } from 'react';
import { Mask } from '../summaryMask';
import { C } from '../summaryTheme';
import { Arrow, Card, Note, Rich, Svg, T, useTextPx } from './kit';

const Box = ({ children, tone = '#fff' }: { children: ReactNode; tone?: string }) => (
  <span style={{ display: 'inline-block', border: `1px solid ${C.lineStrong}`, borderRadius: 8, background: tone, padding: '1px 8px', fontWeight: 700, whiteSpace: 'nowrap' }}>{children}</span>
);
const row = { display: 'flex', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', gap: 6 } as const;

/** アレニウスの定義：水に入れると電離する */
export function Arrhenius() {
  const px = useTextPx();
  const line = (from: string, a: string, b: string) => (
    <div style={{ ...row, fontSize: px + 1 }}>
      <Box><Rich s={from} /></Box>
      <span style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', fontSize: px - 2, lineHeight: 1.1 }}>
        水に入れる
        <span style={{ fontSize: px + 3 }}>⟶</span>
      </span>
      <Box tone="#FEF3C7"><Rich s={a} /></Box>
      <Box tone="#DBEAFE"><Rich s={b} /></Box>
    </div>
  );
  return (
    <Card>
      <Note lines={['水に入れると電離してイオンに分かれる', '→水素イオンができる＝{酸}', '→水酸化物イオンができる＝{塩基}']} />
      {line('H－Cl', 'H^(＋)', 'Cl^(－)')}
      {line('Na－OH', 'Na^(＋)', 'OH^(－)')}
    </Card>
  );
}

/** ブレンステッド・ローリーの定義：H+ の受け渡し */
export function Bronsted() {
  const px = useTextPx();
  const give = (from: string, to: string, label: string) => (
    <div style={{ background: C.tint, borderRadius: 10, padding: '4px 6px' }}>
      {label && <div style={{ textAlign: 'center', fontSize: px - 1, fontWeight: 700, color: C.navy }}>{label}</div>}
      <div style={{ ...row, fontSize: px }}>
        <span style={{ textAlign: 'center', lineHeight: 1.35 }}>
          <Box><Rich s={from} /></Box>
          <br />
          <Rich s="H^(+)" />を与える<br />（酸）
        </span>
        <span style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', fontWeight: 700, color: '#BE123C', lineHeight: 1.1 }}>
          <Rich s="H^(+)" />
          <span style={{ fontSize: px + 8 }}>⟶</span>
        </span>
        <span style={{ textAlign: 'center', lineHeight: 1.35 }}>
          <Box><Rich s={to} /></Box>
          <br />
          <Rich s="H^(+)" />を受け取る<br />（塩基）
        </span>
      </div>
    </div>
  );
  const eq = (s: string) => (
    <div style={{ textAlign: 'center', fontSize: px + 1, fontWeight: 700 }}><Rich s={s} /></div>
  );
  return (
    <>
      <Card label="例1）">
        {eq('HCl ＋ H_(2)O → H_(3)O^(+) ＋ Cl^(－)')}
        {give('HCl', 'H_(2)O', '')}
      </Card>
      <Card label="例2）">
        {eq('NH_(3) ＋ H_(2)O ⇄ NH_(4)^(+) ＋ OH^(－)')}
        {give('H_(2)O', 'NH_(3)', '右向きの反応')}
        {give('NH_(4)^(+)', 'OH^(－)', '左向きの反応')}
      </Card>
    </>
  );
}

/** 中和の量的関係の式（酸のチーム＝塩基のチーム） */
export function TeamFormula() {
  const px = useTextPx();
  const team = (words: string, formula: string, name: string, bg: string) => (
    <div style={{ background: bg, borderRadius: 10, padding: '5px 8px', textAlign: 'center', fontSize: px, lineHeight: 1.6 }}>
      <div><Rich s={words} /></div>
      <div style={{ fontWeight: 700, fontSize: px + 1 }}>{formula}</div>
      <div style={{ fontSize: px - 1, color: C.navy, fontWeight: 700 }}>{name}</div>
    </div>
  );
  return (
    <Card plain>
      {team('{酸の価数×酸水溶液の濃度×酸水溶液の体積}', 'a × c(mol/L) × V(L)', '酸の物質量チーム', '#FFF1F2')}
      <div style={{ textAlign: 'center', fontSize: px + 8, fontWeight: 800, lineHeight: 1 }}>＝</div>
      {team('{塩基の価数×塩基水溶液の濃度×塩基水溶液の体積}', "b × c'(mol/L) × V'(L)", '塩基の物質量チーム', '#EFF6FF')}
    </Card>
  );
}

/** イオン化列（元素と語呂）。プリントの並びのまま */
const METALS: [string, string][] = [
  ['リッチに', 'Li'], ['貸そ', 'K'], ['か', 'Ca'], ['な', 'Na'], ['ま', 'Mg'], ['あ', 'Al'], ['あ', 'Zn'], ['て', 'Fe'], ['に', 'Ni'],
  ['す', 'Sn'], ['な', 'Pb'], ['ひ', 'H_(2)'], ['ど', 'Cu'], ['す', 'Hg'], ['ぎ', 'Ag'], ['借', 'Pt'], ['金', 'Au'],
];

/** 金属との反応の一覧表。17元素は縦に並べて、スマホの幅でも読めるようにする */
export function MetalReactions() {
  const top = 26;
  const rh = 19;
  const H = top + rh * METALS.length;
  const y = (i: number) => top + rh * i;
  // [最初の行, 行数, 文, 色]
  const cols: [number, string, [number, number, string[], string][]][] = [
    [92, '水との反応', [
      [0, 4, ['常温の水と', '反応'], '#DBEAFE'],
      [4, 4, ['高温の', '水蒸気と反応'], '#E0F2FE'],
      [8, 9, ['反応しない'], '#F4F4F5'],
    ]],
    [175, '酸との反応', [
      [0, 11, ['希酸', '（HClなど）と', '反応して水素を', '発生する'], '#FFE4E6'],
      [11, 4, ['酸化力の強い', '酸と反応'], '#FECDD3'],
      [15, 2, ['王水と', '反応'], '#FDA4AF'],
    ]],
    [258, '空気との反応', [
      [0, 4, ['常温で', '速やかに酸化'], '#FDE68A'],
      [4, 3, ['加熱で酸化'], '#FEF3C7'],
      [7, 7, ['強熱により', '酸化'], '#FFF7E0'],
      [14, 3, ['反応しない'], '#F4F4F5'],
    ]],
  ];
  return (
    <Card>
      <Svg h={H + 1} title="金属単体のイオン化傾向と、水・酸・空気との反応の表">
        <rect x={22} y={1} width={68} height={top - 3} rx={5} fill="#E4E4E7" />
        <T x={56} y={17} s={11.5} b>金属単体</T>
        {METALS.map(([ruby, el], i) => (
          <g key={i}>
            <rect x={22} y={y(i)} width={68} height={rh - 1} rx={3} fill={i % 2 ? '#FAFAFA' : '#F1F1F4'} />
            <T x={42} y={y(i) + 13} s={9} color="#6B6475">{`{${ruby}}`}</T>
            <T x={74} y={y(i) + 14} s={13} b>{`{${el}}`}</T>
          </g>
        ))}
        {cols.map(([x, head, cells]) => (
          <g key={head}>
            <rect x={x} y={1} width={81} height={top - 3} rx={5} fill="#E4E4E7" />
            <T x={x + 40.5} y={17} s={11.5} b>{head}</T>
            {cells.map(([from, n, lines, bg]) => (
              <g key={from}>
                <rect x={x} y={y(from)} width={81} height={rh * n - 1} rx={5} fill={bg} />
                {lines.map((l, k) => (
                  <T key={k} x={x + 40.5} y={y(from) + (rh * n) / 2 + (k - (lines.length - 1) / 2) * 14 + 4} s={11}>{l}</T>
                ))}
              </g>
            ))}
          </g>
        ))}
        <T x={10} y={top + 12} s={12} b>大</T>
        <Arrow x1={10} y1={top + 108} x2={10} y2={top + 19} w={3} head={9} />
        {[...'イオン化傾向'].map((c, i) => (
          <T key={i} x={10} y={top + 126 + i * 13} s={11} b>{c === 'ー' ? '｜' : c}</T>
        ))}
        <Arrow x1={10} y1={top + 204} x2={10} y2={H - 19} w={3} head={9} />
        <T x={10} y={H - 5} s={12} b>小</T>
      </Svg>
    </Card>
  );
}

/** 金属のイオン化列（大 ←→ 小） */
export function IonSeries() {
  const px = useTextPx();
  // このPointの並びはプリントのとおり（Na の欄はなく、Ca の上に「かな」）
  const list = METALS.filter(([, el]) => el !== 'Na').map(([r, el]): [string, string] => (el === 'Ca' ? ['かな', el] : [r, el === 'H_(2)' ? '（H_(2)）' : el]));
  return (
    <Card plain>
      <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontWeight: 700, fontSize: px + 1 }}>
        <span>大</span>
        <svg viewBox="0 0 300 12" preserveAspectRatio="none" aria-hidden style={{ flex: 1, height: 12 }}>
          <path d="M0 6L11 0V4H289V0L300 6L289 12V8H11V12Z" fill={C.ink} />
        </svg>
        <span>小</span>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 4 }}>
        {list.map(([ruby, el]) => (
          <span key={el} style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', minWidth: 30, background: C.tint, borderRadius: 8, padding: '2px 4px', lineHeight: 1.35 }}>
            <span style={{ fontSize: px - 3, color: C.muted, whiteSpace: 'nowrap' }}><Rich s={`{${ruby}}`} /></span>
            <span style={{ fontSize: px + 2, fontWeight: 700 }}><Rich s={`{${el}}`} /></span>
          </span>
        ))}
      </div>
    </Card>
  );
}

/** 覚え方「マンションの2階から兄さん流される」の順番。［語呂になる文字］は色を変える */
export function OxidizerGoroh() {
  const px = useTextPx();
  const mark = (s: string) =>
    s.split(/[［］]/).map((t, i) => (i % 2 ? <b key={i} style={{ color: '#BE123C' }}><Rich s={t} /></b> : <Rich key={i} s={t} />));
  const hide = (s: string) => <Mask style={{ fontWeight: 700 }}>{mark(s)}</Mask>;
  const group = (label: string, rows: ReactNode[], bg: string) => (
    <div style={{ background: bg, borderRadius: 10, padding: '5px 9px' }}>
      <div style={{ fontSize: px - 1, fontWeight: 700, color: C.navy }}>{label}</div>
      {rows.map((r, i) => (
        <div key={i} style={{ display: 'flex', alignItems: 'baseline', flexWrap: 'wrap', columnGap: 4, fontSize: px + 1, lineHeight: 1.75 }}>{r}</div>
      ))}
    </div>
  );
  const small = { fontSize: px - 1 };
  return (
    <Card plain>
      {group('基本は酸化剤', [
        <><b><Rich s="MnO_(4)^(－)" /></b><span style={small}>{hide('（過［マン］ガン酸イオン）')}</span></>,
        <><b>{hide('Cr_(2)O_(7)^(2－)')}</b><span style={small}>{hide('（［ニ］クロム酸イオン）')}</span></>,
        <><b>{hide('H_(2)O_(2)')}</b><span style={small}>{hide('（［過］酸化水素）')}</span></>,
      ], '#FFF1F2')}
      {group('基本は還元剤', [
        <><b>SO{hide('_(2)')}</b><span style={small}>{hide('（［二酸］化硫黄）')}</span></>,
        <><b>{hide('H_(2)S')}</b><span style={small}>{hide('（［硫］化水素）')}</span></>,
      ], '#EFF6FF')}
    </Card>
  );
}
