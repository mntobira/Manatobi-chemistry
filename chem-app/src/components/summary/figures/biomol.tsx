/** 天然高分子化合物（糖・アミノ酸・タンパク質・核酸）の図 */
import { C } from '../summaryTheme';
import { Arrow, Card, Note, Svg, T } from './kit';
import { Splits } from './diagram';
import { Chain } from './mol';
import { LinkCard } from './link';
import { F } from './chemtext';

const HOT = '#FBD5DA';

/** ハース式の環。subs は炭素番号 → [上向き, 下向き]。open は鎖状（C1 と O の間が切れた形） */
function Haworth({ cx, cy, subs, open, hot }: { cx: number; cy: number; subs: Record<number, [string?, string?]>; open?: boolean; hot?: [number, 0 | 1] }) {
  const a = 32, b = 14;
  const P: [number, number][] = [[cx + a, cy], [cx + a / 2, cy + b], [cx - a / 2, cy + b], [cx - a, cy], [cx - a / 2, cy - b], [cx + a / 2, cy - b]];
  return (
    <g>
      {P.map((p, i) => {
        const q = P[(i + 1) % 6];
        if (open && i === 5) return null;
        return <line key={i} x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke={C.ink} strokeWidth={i < 3 ? 3.6 : 1.3} strokeLinecap="round" />;
      })}
      <circle cx={P[5][0]} cy={P[5][1]} r={6} fill="#fff" />
      <T x={P[5][0] + (open ? 4 : 0)} y={P[5][1] + 4} s={11}>{open ? 'OH' : 'O'}</T>
      {Object.entries(subs).map(([k, [up, down]]) => {
        const [x, y] = P[Number(k) - 1];
        return [up, down].map((s, d) => {
          if (s === undefined) return null;
          const dir = d ? 1 : -1;
          const isHot = hot && hot[0] === Number(k) && hot[1] === d;
          const ty = d ? y + 23 : y - 15;
          return (
            <g key={`${k}${d}`}>
              <line x1={x} y1={y} x2={x} y2={y + dir * 13} stroke={C.ink} strokeWidth={1.1} />
              {isHot && s && <rect x={x - 10} y={ty - 10} width={20} height={13} rx={3} fill={HOT} />}
              {s && <T x={x} y={ty} s={10.5} b={isHot}>{F(s)}</T>}
            </g>
          );
        });
      })}
    </g>
  );
}

const glc = (c1: [string?, string?], c4: [string?, string?] = [undefined, 'OH']): Record<number, [string?, string?]> => ({
  1: c1, 2: [undefined, 'OH'], 3: ['OH', undefined], 4: c4, 5: ['CH2OH', undefined],
});

const Both = ({ x, y }: { x: number; y: number }) => (
  <g>
    <Arrow x1={x - 12} y1={y - 3} x2={x + 12} y2={y - 3} w={1.3} head={5} />
    <Arrow x1={x + 12} y1={y + 3} x2={x - 12} y2={y + 3} w={1.3} head={5} />
  </g>
);

export function GlucoseForms() {
  return (
    <Card label="グルコースは水溶液中で3つの形を行き来する" zoom>
      <Svg h={136} title="α型と鎖状と β型の平衡" maxH="none">
        <Haworth cx={52} cy={52} subs={glc([undefined, 'OH'])} hot={[1, 1]} />
        <Both x={106} y={52} />
        <Haworth cx={162} cy={52} subs={glc([undefined, undefined])} open />
        <rect x={192} y={45} width={26} height={14} rx={3} fill={HOT} />
        <T x={205} y={56} s={10.5} b>CHO</T>
        <Both x={234} y={52} />
        <Haworth cx={288} cy={52} subs={glc(['OH', undefined])} hot={[1, 0]} />
        <T x={52} y={112} s={12} b>{'α-グルコース'}</T>
        <T x={164} y={112} s={12} b>鎖状構造</T>
        <T x={288} y={112} s={12} b>{'β-グルコース'}</T>
        <T x={52} y={128} s={10.5} color={C.navy}>{'1位の −OH が{下}'}</T>
        <T x={164} y={128} s={10.5} color={C.navy}>{'{アルデヒド基}をもつ'}</T>
        <T x={288} y={128} s={10.5} color={C.navy}>{'1位の −OH が{上}'}</T>
      </Svg>
    </Card>
  );
}

const line = (pts: [number, number][]) => (
  <polyline points={pts.map(p => p.join(',')).join(' ')} fill="none" stroke={C.ink} strokeWidth={1.1} />
);
const Bridge = ({ x, y }: { x: number; y: number }) => (
  <g>
    <circle cx={x} cy={y} r={6.5} fill="#FDE7C2" />
    <T x={x} y={y + 4} s={11} b>O</T>
  </g>
);

export function Disaccharides() {
  const left = (c1: [string?, string?]) => <Haworth cx={88} cy={50} subs={glc(c1)} />;
  return (
    <>
      <Card label="マルトース（α-1,4-グリコシド結合）" zoom>
        <Svg h={104} title="マルトースの構造" maxH="none">
          {left([undefined, undefined])}
          <Haworth cx={240} cy={50} subs={{ ...glc([undefined, 'OH']), 4: [undefined, undefined] }} hot={[1, 1]} />
          {line([[120, 50], [120, 66], [208, 66], [208, 50]])}
          <Bridge x={164} y={66} />
          <T x={310} y={80} s={10.5} color={C.navy}>{'{還元性あり}'}</T>
          <T x={164} y={98} s={11}>α-グルコース ＋ グルコース</T>
        </Svg>
      </Card>
      <Card label="セロビオース（β-1,4-グリコシド結合）" zoom>
        <Svg h={112} title="セロビオースの構造" maxH="none">
          {left([undefined, undefined])}
          <Haworth cx={240} cy={50} subs={{ ...glc(['OH', undefined]), 4: [undefined, undefined] }} hot={[1, 0]} />
          {line([[120, 50], [120, 32], [150, 32], [180, 66], [208, 66], [208, 50]])}
          <Bridge x={165} y={49} />
          <T x={303} y={20} s={10.5} color={C.navy}>{'{還元性あり}'}</T>
          <T x={164} y={106} s={11}>β-グルコース ＋ グルコース</T>
        </Svg>
      </Card>
    </>
  );
}

export function Sucrose() {
  const cx = 232, cy = 50, a = 30, b = 14;
  const P: [number, number][] = [[cx - a, cy], [cx - a * 0.55, cy + b], [cx + a * 0.55, cy + b], [cx + a, cy], [cx, cy - b - 3]];
  const sub = (x: number, y: number, d: -1 | 1, s: string) => (
    <g>
      <line x1={x} y1={y} x2={x} y2={y + d * 13} stroke={C.ink} strokeWidth={1.1} />
      <T x={x} y={d > 0 ? y + 23 : y - 15} s={10.5}>{F(s)}</T>
    </g>
  );
  return (
    <Card label="スクロース（還元性の部分どうしが結合）" zoom>
      <Svg h={126} title="スクロースの構造" maxH="none">
        <Haworth cx={88} cy={50} subs={glc([undefined, undefined])} />
        {P.map((p, i) => {
          const q = P[(i + 1) % 5];
          return <line key={i} x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke={C.ink} strokeWidth={i < 3 ? 3.6 : 1.3} strokeLinecap="round" />;
        })}
        <circle cx={P[4][0]} cy={P[4][1]} r={6} fill="#fff" />
        <T x={P[4][0]} y={P[4][1] + 4} s={11}>O</T>
        {sub(P[0][0], P[0][1], -1, 'CH2OH')}
        {sub(P[1][0], P[1][1], 1, 'OH')}
        {sub(P[2][0], P[2][1], -1, 'OH')}
        {sub(P[3][0], P[3][1], 1, 'CH2OH')}
        {line([[120, 50], [120, 66], [202, 66], [202, 50]])}
        <Bridge x={161} y={66} />
        <T x={88} y={104} s={11}>α-グルコース（1位）</T>
        <T x={240} y={104} s={11}>β-フルクトース（2位）</T>
        <T x={170} y={122} s={11} color={C.navy} b>{'{還元性なし}'}</T>
      </Svg>
    </Card>
  );
}

const Bead = ({ x, y, r = 5, fill = '#E8EEF5' }: { x: number; y: number; r?: number; fill?: string }) => (
  <circle cx={x} cy={y} r={r} fill={fill} stroke={C.navy} strokeWidth={1} />
);

export function Polysaccharides() {
  /** 横向きのらせん（6個で1回転）。奥の球を先に薄く描き、手前の球を重ねる */
  const helix = Array.from({ length: 30 }, (_, i) => {
    const t = (i / 6) * Math.PI * 2;
    return { x: 120 + i * 6.9 + 7 * Math.sin(t), y: 36 - 18 * Math.cos(t), front: Math.sin(t) >= -0.01 };
  });
  const main = Array.from({ length: 19 }, (_, i) => 118 + i * 11.4);
  const branch = (i: number, n: number, up: -1 | 1) =>
    Array.from({ length: n }, (_, k) => <Bead key={`${i}${k}`} x={main[i] + (k + 1) * 9} y={108 + up * (k + 1) * 6.6} />);
  return (
    <Card label="グルコースのつながり方と形（●＝グルコース単位）" zoom>
      <Svg h={240} title="アミロース・アミロペクチン・セルロースの形" maxH="none">
        <T x={4} y={32} s={12} a="start" b>アミロース</T>
        <T x={4} y={48} s={10.5} a="start" color={C.navy}>{'{らせん}状'}</T>
        <polyline points={helix.map(p => `${p.x},${p.y}`).join(' ')} fill="none" stroke={C.muted} strokeWidth={1.2} />
        {helix.filter(p => !p.front).map(p => <circle key={p.x} cx={p.x} cy={p.y} r={4} fill="#fff" stroke={C.muted} strokeWidth={1} />)}
        {helix.filter(p => p.front).map(p => <circle key={p.x} cx={p.x} cy={p.y} r={5} fill="#C9D8EE" stroke={C.navy} strokeWidth={1.4} />)}
        <T x={4} y={106} s={12} a="start" b>アミロペクチン</T>
        <T x={4} y={122} s={10.5} a="start" color={C.navy}>{'{枝分かれ}'}</T>
        {main.map(x => <Bead key={x} x={x} y={108} />)}
        {branch(3, 5, -1)}
        {branch(8, 5, 1)}
        {branch(12, 5, -1)}
        <T x={150} y={86} s={10} color={C.muted}>α-1,6</T>
        <T x={4} y={184} s={12} a="start" b>セルロース</T>
        <T x={4} y={200} s={10.5} a="start" color={C.navy}>{'{直線}状'}</T>
        {[182, 194].map((y, row) => (
          <g key={y}>
            {Array.from({ length: 17 }, (_, i) => {
              const x = 112 + i * 13, d = (i + row) % 2 ? 1 : -1;
              return (
                <g key={i}>
                  <line x1={x} y1={y + row * 14} x2={x} y2={y + row * 14 + d * 9} stroke={C.navy} strokeWidth={1.2} />
                  <Bead x={x} y={y + row * 14} />
                </g>
              );
            })}
          </g>
        ))}
        <T x={216} y={234} s={10.5}>β-1,4：1つおきに裏返り、鎖どうしが水素結合</T>
      </Svg>
    </Card>
  );
}

export function CelluloseUses() {
  return (
    <Splits
      title="セルロースからつくる繊維"
      start={{ t: 'セルロース [C6H7O2(OH)3]n' }}
      branches={[
        { op: '① NaOH と CS2 で溶かす → 希硫酸中へ押し出す', box: { t: '{ビスコースレーヨン}', s: '再生繊維（膜にするとセロハン）' } },
        { op: '② {シュバイツァー試薬}に溶かす → 希硫酸中へ', box: { t: '{銅アンモニアレーヨン}（キュプラ）', s: '再生繊維' } },
        { op: '③ {無水酢酸}でアセチル化', box: { t: 'トリアセチルセルロース' }, more: ['一部を加水分解してジアセチルにし、アセトンに溶かして紡糸 → {アセテート}（半合成繊維）'] },
      ]}
      rest={{ label: '④ 濃硝酸＋濃硫酸でエステル化', t: 'トリニトロセルロース', s: '火薬の原料' }}
    />
  );
}

export function AminoIons() {
  const forms = [
    { x: 48, l: 'COOH', n: 'NH3^+', name: '陽イオン', sub: '{酸性}の水溶液' },
    { x: 166, l: 'COO^−', n: 'NH3^+', name: '{双性イオン}', sub: '等電点付近' },
    { x: 286, l: 'COO^−', n: 'NH2', name: '陰イオン', sub: '{塩基性}の水溶液' },
  ];
  return (
    <Card label="pH によってアミノ酸の電荷が変わる" zoom>
      <Svg h={130} title="アミノ酸の3つの形" maxH="none">
        {forms.map(f => (
          <g key={f.x}>
            <Chain
              atoms={[[f.x - 30, 42, 'R'], [f.x - 4, 42, 'C'], [f.x + 28, 42, f.l], [f.x - 4, 14, 'H'], [f.x - 4, 72, f.n]]}
              bonds={[[0, 1], [1, 2], [1, 3], [1, 4]]}
              fs={12}
            />
            <T x={f.x} y={100} s={12.5} b>{f.name}</T>
            <T x={f.x} y={116} s={10.5} color={C.navy}>{f.sub}</T>
          </g>
        ))}
        {[112, 232].map(x => (
          <g key={x}>
            <Both x={x} y={42} />
            <T x={x} y={30} s={9.5} color={C.muted}>{'OH^(−)'}</T>
            <T x={x} y={60} s={9.5} color={C.muted}>{'H^(+)'}</T>
          </g>
        ))}
      </Svg>
    </Card>
  );
}

export function Electrophoresis() {
  const spot = (x: number, fill: string) => <ellipse cx={x} cy={56} rx={14} ry={10} fill={fill} stroke={C.navy} />;
  return (
    <Card label="電気泳動（pH 6.0 の緩衝液）" zoom>
      <Svg h={126} title="リシン・アラニン・グルタミン酸の移動" maxH="none">
        <rect x={34} y={30} width={272} height={52} rx={4} fill="#FFFDF6" stroke={C.lineStrong} />
        <rect x={4} y={24} width={26} height={64} rx={6} fill="#DBEAFE" stroke={C.navy} />
        <rect x={310} y={24} width={26} height={64} rx={6} fill="#FEE2E2" stroke={C.navy} />
        <T x={17} y={62} s={18} b>−</T>
        <T x={323} y={62} s={17} b>＋</T>
        <line x1={170} y1={24} x2={170} y2={88} stroke={C.muted} strokeDasharray="3 3" />
        <T x={170} y={18} s={10.5} color={C.muted}>はじめの位置</T>
        <Arrow x1={152} y1={56} x2={98} y2={56} />
        <Arrow x1={188} y1={56} x2={242} y2={56} />
        {spot(82, '#C4B5FD')}
        {spot(170, '#C4B5FD')}
        {spot(258, '#C4B5FD')}
        <T x={82} y={102} s={12} b>{'{リシン}'}</T>
        <T x={170} y={102} s={12} b>{'{アラニン}'}</T>
        <T x={258} y={102} s={12} b>{'{グルタミン酸}'}</T>
        <T x={82} y={118} s={10.5} color={C.navy}>陽イオン</T>
        <T x={170} y={118} s={10.5} color={C.navy}>双性イオン</T>
        <T x={258} y={118} s={10.5} color={C.navy}>陰イオン</T>
      </Svg>
    </Card>
  );
}

/** グリシン塩酸塩 0.1 mol/L を NaOH で滴定したときの pH（電荷のつり合いから計算） */
const glyPH = (x: number) => {
  const K1 = 10 ** -2.34, K2 = 10 ** -9.6, c = 0.1;
  let lo = 0, hi = 14;
  for (let i = 0; i < 40; i++) {
    const m = (lo + hi) / 2, h = 10 ** -m, d = h * h + K1 * h + K1 * K2;
    if (h + x * c + (c * h * h) / d - 1e-14 / h - c - (c * K1 * K2) / d > 0) lo = m;
    else hi = m;
  }
  return lo;
};

export function GlycineCurve() {
  const X = (v: number) => 34 + (v / 2.4) * 296, Y = (p: number) => 204 - (p / 13) * 192;
  const pts = Array.from({ length: 241 }, (_, i) => `${X(i / 100)},${Y(glyPH(i / 100))}`).join(' ');
  return (
    <Card label="グリシン塩酸塩を NaOH で滴定する" zoom>
      <Svg h={236} title="グリシンの滴定曲線" maxH="none">
        {[2, 4, 6, 8, 10, 12].map(p => (
          <g key={p}>
            <line x1={34} x2={330} y1={Y(p)} y2={Y(p)} stroke={C.line} />
            <T x={28} y={Y(p) + 4} s={10} a="end">{String(p)}</T>
          </g>
        ))}
        <line x1={34} y1={Y(13)} x2={34} y2={204} stroke={C.ink} />
        <line x1={34} y1={204} x2={332} y2={204} stroke={C.ink} />
        <T x={20} y={12} s={11}>pH</T>
        {[0, 0.5, 1, 1.5, 2].map(v => <T key={v} x={X(v)} y={218} s={10}>{String(v)}</T>)}
        <T x={200} y={233} s={10.5}>加えた NaOH（グリシン 1 mol あたりの mol）</T>
        {[0.5, 1, 1.5].map(v => (
          <line key={v} x1={X(v)} x2={X(v)} y1={Y(glyPH(v))} y2={204} stroke={C.muted} strokeDasharray="3 3" />
        ))}
        <polyline points={pts} fill="none" stroke={C.navy} strokeWidth={2.4} />
        {[0.5, 1, 1.5].map(v => <circle key={v} cx={X(v)} cy={Y(glyPH(v))} r={3.6} fill="#E11D48" />)}
        <T x={X(0.5)} y={Y(4.1)} s={11} b>{'pK_(1)≒2.3'}</T>
        <T x={X(1.06)} y={Y(5.7)} s={11} a="start" b>{'{等電点}≒6.0'}</T>
        <T x={X(1.45)} y={Y(10.7)} s={11} b>{'pK_(2)≒9.6'}</T>
        <T x={X(0.25)} y={Y(0.4)} s={10.5} color={C.navy}>陽イオン</T>
        <T x={X(1)} y={Y(0.4)} s={10.5} color={C.navy}>双性イオン</T>
        <T x={X(1.95)} y={Y(0.4)} s={10.5} color={C.navy}>陰イオン</T>
      </Svg>
    </Card>
  );
}

export function PeptideBond() {
  return (
    <LinkCard
      title="ペプチド結合ができる"
      from={[{ name: 'アミノ酸①', f: 'H2N−CH(R1)−COOH' }, { name: 'アミノ酸②', f: 'H2N−CH(R2)−COOH' }]}
      how="−COOH と −NH2 の間で H2O がとれる（縮合）"
      to={{ name: 'ジペプチド（左が N 末端、右が C 末端）', f: 'H2N−CH(R1)−⟨CO−NH⟩−CH(R2)−COOH' }}
    />
  );
}

export function ProteinLevels() {
  const cell = (x: number, y: number, title: string, note: string) => (
    <g>
      <rect x={x + 2} y={y + 2} width={166} height={112} rx={8} fill="#fff" stroke={C.line} />
      <T x={x + 85} y={y + 92} s={12} b>{title}</T>
      <T x={x + 85} y={y + 107} s={10} color={C.navy}>{note}</T>
    </g>
  );
  const coil = Array.from({ length: 121 }, (_, i) => {
    const t = (i / 120) * Math.PI * 8;
    return `${190 + i * 0.72 + 8 * Math.sin(t)},${40 - 17 * Math.cos(t)}`;
  }).join(' ');
  return (
    <Card label="タンパク質の一次〜四次構造" zoom>
      <Svg h={232} title="タンパク質の構造の階層" maxH="none">
        {cell(0, 0, '一次構造', 'アミノ酸の{配列順序}')}
        {['Gly', 'Ala', 'Ser', 'Cys', 'Lys'].map((r, i) => (
          <g key={r}>
            {i > 0 && <line x1={i * 31 + 9} x2={i * 31 + 16} y1={42} y2={42} stroke={C.ink} strokeWidth={1.6} />}
            <circle cx={i * 31 + 24} cy={42} r={13} fill="#E8EEF5" stroke={C.navy} />
            <T x={i * 31 + 24} y={46} s={10}>{r}</T>
          </g>
        ))}
        {cell(170, 0, '二次構造', '{α-ヘリックス}・{β-シート}')}
        <polyline points={coil} fill="none" stroke={C.navy} strokeWidth={2} />
        <polyline points="286,22 298,34 310,22 322,34 328,28" fill="none" stroke={C.navy} strokeWidth={2} />
        <polyline points="286,50 298,62 310,50 322,62 328,56" fill="none" stroke={C.navy} strokeWidth={2} />
        {[298, 310, 322].map(x => <line key={x} x1={x} x2={x} y1={x === 310 ? 25 : 37} y2={x === 310 ? 49 : 59} stroke={C.muted} strokeDasharray="2 3" />)}
        {cell(0, 116, '三次構造', '側鎖の結合で折りたたむ')}
        <path d="M30 172C20 130 78 126 70 158S108 196 116 160S92 128 134 138S150 184 128 180" fill="none" stroke={C.navy} strokeWidth={2.4} />
        <line x1={68} y1={151} x2={97} y2={140} stroke="#B45309" strokeWidth={2} />
        <T x={60} y={136} s={10} color="#B45309">S−S</T>
        {cell(170, 116, '四次構造', '複数の鎖が集合（ヘモグロビン）')}
        {[[232, 143, '#DBEAFE'], [272, 143, '#FEE2E2'], [232, 174, '#FEE2E2'], [272, 174, '#DBEAFE']].map(([x, y, f], i) => (
          <circle key={i} cx={x as number} cy={y as number} r={20} fill={f as string} stroke={C.navy} />
        ))}
      </Svg>
    </Card>
  );
}

export function EnzymeCurves() {
  const curve = (x0: number, f: (u: number) => number, max: number, color: string, dash?: string) => (
    <polyline
      points={Array.from({ length: 81 }, (_, i) => {
        const u = (i / 80) * max;
        return `${x0 + (i / 80) * 132},${124 - f(u) * 96}`;
      }).join(' ')}
      fill="none" stroke={color} strokeWidth={dash ? 1.6 : 2.2} strokeDasharray={dash}
    />
  );
  /* 白黒でも見分けられるよう、3つの酵素は線の種類で分ける */
  const sample = (cx: number, dash?: string) => <line x1={cx - 16} x2={cx + 16} y1={159} y2={159} stroke={C.ink} strokeWidth={2} strokeDasharray={dash} />;
  const axis = (x0: number, label: string, x: string, ticks: [number, string][]) => (
    <g>
      <line x1={x0} y1={20} x2={x0} y2={124} stroke={C.ink} />
      <line x1={x0} y1={124} x2={x0 + 138} y2={124} stroke={C.ink} />
      <T x={x0 + 70} y={12} s={12} b>{label}</T>
      {ticks.map(([p, s]) => <T key={s} x={x0 + p * 132} y={137} s={10}>{s}</T>)}
      <T x={x0 + 70} y={152} s={10.5}>{x}</T>
    </g>
  );
  const bell = (c: number) => (p: number) => Math.exp(-(((p - c) / 1.5) ** 2)) * 0.86;
  return (
    <Card label="酵素の反応速度と温度・pH" zoom>
      <Svg h={176} title="最適温度と最適pH" maxH="none">
        {axis(22, '最適温度', '温度〔℃〕', [[0, '0'], [0.5, '40'], [1, '80']])}
        {curve(22, t => (t <= 40 ? 0.86 * 2 ** ((t - 40) / 18) : 0.86 * Math.exp(-(((t - 40) / 11) ** 2))), 80, C.navy)}
        {curve(22, t => 0.08 + (t / 80) ** 1.6 * 0.86, 80, C.muted, '4 3')}
        <T x={146} y={28} s={9.5} a="end" color={C.muted}>無機触媒</T>
        {axis(192, '最適pH', 'pH', [[0.17, '2'], [0.58, '7'], [1, '12']])}
        {curve(192, p => bell(2)(p), 12, C.ink)}
        {curve(192, p => bell(7)(p), 12, C.ink, '7 3')}
        {curve(192, p => bell(8.4)(p), 12, C.ink, '2 2.5')}
        <T x={8} y={32} s={10}>速</T>
        <T x={8} y={46} s={10}>度</T>
        {sample(56)}
        {sample(164, '7 3')}
        {sample(283, '2 2.5')}
        <T x={56} y={172} s={10.5}>{'ペプシン（胃）{2}'}</T>
        <T x={164} y={172} s={10.5}>{'アミラーゼ（だ液）{7}'}</T>
        <T x={283} y={172} s={10.5}>{'トリプシン（すい液）{8}'}</T>
      </Svg>
    </Card>
  );
}

export function Inhibition() {
  const X = (s: number) => 36 + (s / 12) * 222, Y = (v: number) => 164 - v * 140;
  const curve = (vmax: number, km: number, color: string) => (
    <polyline
      points={Array.from({ length: 121 }, (_, i) => `${X(i / 10)},${Y((vmax * (i / 10)) / (km + i / 10))}`).join(' ')}
      fill="none" stroke={color} strokeWidth={2.2}
    />
  );
  return (
    <Card label="基質の濃度と反応速度（阻害剤の有無）" zoom>
      <Svg h={196} title="競争阻害と非競争阻害" maxH="none">
        <line x1={36} y1={8} x2={36} y2={164} stroke={C.ink} />
        <line x1={36} y1={164} x2={264} y2={164} stroke={C.ink} />
        <line x1={36} x2={264} y1={Y(1)} y2={Y(1)} stroke={C.muted} strokeDasharray="4 3" />
        <T x={32} y={Y(1) + 4} s={10} a="end">{'V_(max)'}</T>
        {curve(1, 1, C.navy)}
        {curve(1, 3.2, '#B45309')}
        {curve(0.55, 1, '#047857')}
        <T x={266} y={Y(0.93) + 1} s={10.5} a="start" color={C.navy}>阻害剤なし</T>
        <T x={266} y={Y(0.76) + 5} s={10.5} a="start" color="#B45309">{'{競争}阻害'}</T>
        <T x={266} y={Y(0.5) + 4} s={10.5} a="start" color="#047857">{'{非競争}阻害'}</T>
        <T x={150} y={181} s={10.5}>基質の濃度 [S]</T>
        <T x={16} y={90} s={10.5}>v</T>
      </Svg>
      <Note lines={['競争阻害：基質を増やすと、V_(max) は阻害剤がないときと{同じ}になる', '非競争阻害：基質を増やしても、V_(max) は{小さい}まま']} />
    </Card>
  );
}

export function Glutathione() {
  const box = (x: number, w: number, y: number, t: string, fill = '#fff') => (
    <g>
      <rect x={x} y={y} width={w} height={28} rx={8} fill={fill} stroke={C.navy} strokeWidth={1.3} />
      <T x={x + w / 2} y={y + 19} s={12.5} b>{t}</T>
    </g>
  );
  return (
    <Card label="グルタチオン（トリペプチド）と酸化" zoom>
      <Svg h={204} title="グルタチオンの構造とジスルフィド結合" maxH="none">
        {box(6, 106, 24, 'グルタミン酸')}
        {box(150, 84, 24, 'システイン', '#FDF3D7')}
        {box(266, 68, 24, 'グリシン')}
        <line x1={112} y1={38} x2={150} y2={38} stroke="#E11D48" strokeWidth={3} />
        <line x1={234} y1={38} x2={266} y2={38} stroke={C.ink} strokeWidth={1.8} />
        <T x={131} y={16} s={10.5} color="#E11D48" b>{'側鎖の {γ位}で結合'}</T>
        <line x1={192} y1={52} x2={192} y2={66} stroke={C.ink} />
        <T x={192} y={78} s={12} b>SH</T>
        <Arrow x1={130} y1={70} x2={130} y2={112} />
        <T x={122} y={88} s={10.5} a="end" color={C.navy}>{'2分子が{酸化}される'}</T>
        <T x={122} y={102} s={10.5} a="end" color={C.muted}>（H を2個失う）</T>
        {box(24, 92, 120, 'Glu−Cys−Gly')}
        <line x1={70} y1={148} x2={70} y2={160} stroke={C.ink} />
        <T x={70} y={173} s={12} b>S</T>
        <line x1={78} y1={169} x2={118} y2={169} stroke="#B45309" strokeWidth={2.2} />
        <T x={126} y={173} s={12} b>S</T>
        <line x1={126} y1={160} x2={126} y2={148} stroke={C.ink} />
        {box(120, 92, 120, 'Glu−Cys−Gly')}
        <T x={270} y={173} s={11} color="#B45309">{'{ジスルフィド結合}'}</T>
        <T x={118} y={198} s={11}>酸化型 GSSG（分子量は 2M−2）</T>
      </Svg>
    </Card>
  );
}

export function SequencePuzzle() {
  const res = ['Ala', 'Gly', 'Phe', 'Cys', 'Lys'];
  const X = (i: number) => 74 + i * 52;
  const frag = (start: number, len: number, y: number, label: string, strong?: boolean) => (
    <g>
      <T x={4} y={y + 16} s={11} a="start" color={C.navy} b={strong}>{label}</T>
      {res.slice(start, start + len).map((r, k) => (
        <g key={r}>
          <rect x={X(start + k)} y={y} width={46} height={23} rx={6} fill={strong ? C.tint : '#fff'} stroke={C.navy} strokeWidth={strong ? 2 : 1} />
          {k > 0 && <line x1={X(start + k) - 6} x2={X(start + k)} y1={y + 12} y2={y + 12} stroke={C.ink} strokeWidth={2} />}
          <T x={X(start + k) + 23} y={y + 16} s={11.5} b={strong}>{r}</T>
        </g>
      ))}
    </g>
  );
  return (
    <Card label="断片の重なりをつなぐ（左が N 末端）" zoom>
      <Svg h={180} title="ペプチドの配列決定" maxH="none">
        {frag(0, 2, 4, '断片①')}
        {frag(1, 2, 32, '断片②')}
        {frag(2, 2, 60, '断片③')}
        {frag(3, 2, 88, '断片④')}
        <line x1={4} x2={336} y1={122} y2={122} stroke={C.lineStrong} />
        {frag(0, 5, 130, '全体', true)}
        <T x={X(0) + 23} y={170} s={10.5} color={C.navy}>N 末端</T>
        <T x={X(4) + 23} y={170} s={10.5} color={C.navy}>C 末端</T>
      </Svg>
    </Card>
  );
}

const Penta = ({ x, y }: { x: number; y: number }) => (
  <polygon points={[0, 1, 2, 3, 4].map(i => { const a = ((-90 + 72 * i) * Math.PI) / 180; return `${x + 17 * Math.cos(a)},${y + 17 * Math.sin(a)}`; }).join(' ')} fill="#FDF3D7" stroke={C.navy} strokeWidth={1.3} />
);
const Phos = ({ x, y }: { x: number; y: number }) => (
  <g>
    <circle cx={x} cy={y} r={11} fill="#DCFCE7" stroke={C.navy} strokeWidth={1.3} />
    <T x={x} y={y + 4} s={11} b>P</T>
  </g>
);

export function Nucleotide() {
  return (
    <Card label="ヌクレオチド（核酸の単量体）" zoom>
      <Svg h={82} title="リン酸と糖と塩基" maxH="none">
        <Phos x={60} y={30} />
        <line x1={71} y1={30} x2={140} y2={30} stroke={C.ink} strokeWidth={1.5} />
        <Penta x={156} y={30} />
        <line x1={172} y1={28} x2={232} y2={28} stroke={C.ink} strokeWidth={1.5} />
        <rect x={232} y={14} width={66} height={30} rx={6} fill="#E8EEF5" stroke={C.navy} />
        <T x={265} y={34} s={12} b>塩基</T>
        <T x={60} y={66} s={12} b>{'{リン酸}'}</T>
        <T x={156} y={66} s={12} b>{'{五炭糖}'}</T>
        <T x={265} y={66} s={12} b>窒素を含む</T>
        <T x={156} y={80} s={10} color={C.navy}>中央にある</T>
      </Svg>
    </Card>
  );
}

export function DNAPairs() {
  const base = (x: number, y: number, s: string, fill: string) => (
    <g>
      <rect x={x} y={y - 15} width={74} height={30} rx={6} fill={fill} stroke={C.navy} />
      <T x={x + 37} y={y + 4} s={11.5} b>{s}</T>
    </g>
  );
  const pair = (y: number, a: string, b: string, n: number, f1: string, f2: string) => (
    <g>
      <Penta x={46} y={y} />
      <line x1={62} y1={y} x2={68} y2={y} stroke={C.ink} />
      {base(68, y, a, f1)}
      {Array.from({ length: n }, (_, i) => {
        const dy = (i - (n - 1) / 2) * 8;
        return <line key={i} x1={145} x2={195} y1={y + dy} y2={y + dy} stroke="#E11D48" strokeWidth={2} strokeDasharray="3 3" />;
      })}
      {base(198, y, b, f2)}
      <line x1={272} y1={y} x2={278} y2={y} stroke={C.ink} />
      <Penta x={294} y={y} />
      <T x={170} y={y + 32} s={11} color="#E11D48" b>{`水素結合 {${n}}本`}</T>
    </g>
  );
  return (
    <Card label="DNA の塩基対（相補的に向かい合う）" zoom>
      <Svg h={168} title="AとTは2本、GとCは3本の水素結合" maxH="none">
        <line x1={18} y1={8} x2={18} y2={150} stroke={C.navy} strokeWidth={2} />
        <line x1={322} y1={8} x2={322} y2={150} stroke={C.navy} strokeWidth={2} />
        {[[18, 30], [310, 322]].map(([x1, x2]) => [36, 118].map(y => <line key={`${x1}${y}`} x1={x1} x2={x2} y1={y} y2={y} stroke={C.ink} />))}
        {pair(36, 'アデニン A', 'チミン T', 2, '#DBEAFE', '#FEF3C7')}
        {pair(118, 'グアニン G', 'シトシン C', 3, '#DCFCE7', '#FCE7F3')}
        {[18, 322].map(x => [70, 150].map(y => <Phos key={`${x}${y}`} x={x} y={y} />))}
        <T x={170} y={166} s={10.5} color={C.muted}>両側の「糖−リン酸」の鎖が二重らせんをつくる</T>
      </Svg>
    </Card>
  );
}
