/** 合成高分子: 単量体 → 重合体の結びつき、樹脂・ゴム・機能性高分子のしくみ */
import { C } from '../summaryTheme';
import { Arrow, Card, Note, Svg, T } from './kit';
import { RMap, Steps } from './diagram';
import { Chain, Mols, type Atom, type Bond } from './mol';
import { LinkCard } from './link';
import { F } from './chemtext';

const HOT = '#FDE7C2';

export function AdditionPoly() {
  const mono: Atom[] = [[20, 24, 'H'], [46, 46, 'C'], [20, 68, 'H'], [86, 46, 'C'], [112, 24, 'H'], [112, 68, 'X']];
  const unit: Atom[] = [[208, 46, ''], [238, 46, 'C'], [280, 46, 'C'], [318, 46, ''], [238, 18, 'H'], [238, 74, 'H'], [280, 18, 'H'], [280, 74, 'X']];
  return (
    <Card label="付加重合（二重結合が開いて次々につながる）">
      <Svg h={112} title="ビニル化合物の付加重合" maxH="none">
        <circle cx={112} cy={68} r={10} fill={HOT} />
        <Chain atoms={mono} bonds={[[0, 1], [2, 1], [1, 3, 2], [3, 4], [3, 5]]} />
        <T x={159} y={38} s={11.5} color={C.navy}>{'{付加重合}'}</T>
        <Arrow x1={136} y1={46} x2={184} y2={46} />
        <circle cx={280} cy={74} r={10} fill={HOT} />
        <Chain atoms={unit} bonds={[[0, 1], [1, 2], [2, 3], [1, 4], [1, 5], [2, 6], [2, 7]]} />
        <path d="M220 10H213V84H220M300 10H307V84H300" fill="none" stroke={C.ink} strokeWidth={1.3} />
        <T x={314} y={90} s={12}>n</T>
        <T x={66} y={104} s={11.5} b>単量体（モノマー）</T>
        <T x={260} y={104} s={11.5} b>重合体（ポリマー）</T>
      </Svg>
      <Note lines={['原子の数は変わらないので、繰り返し単位の式量 = 単量体の分子量']} />
    </Card>
  );
}

export function Nylon66() {
  return (
    <LinkCard
      title="ナイロン66（縮合重合）"
      from={[{ name: 'ヘキサメチレンジアミン（分子量 116）', f: 'H2N−(CH2)6−NH2' }, { name: 'アジピン酸（分子量 146）', f: 'HOOC−(CH2)4−COOH' }]}
      how="H2O がとれて{アミド結合}ができる"
      to={{ name: 'ナイロン66（繰り返し単位の式量 226）', f: '[−NH−(CH2)6−⟨NH−CO⟩−(CH2)4−CO−]_(n)' }}
      notes={['数字の 66 は、ジアミンと二価カルボン酸の炭素数（6 と 6）']}
    />
  );
}

export function Nylon6() {
  const cx = 72, cy = 68, r = 42;
  const at = (i: number, rr = r): [number, number] => {
    const a = ((-90 + (360 / 7) * i) * Math.PI) / 180;
    return [cx + rr * Math.cos(a), cy + rr * Math.sin(a)];
  };
  const atoms: Atom[] = [
    [...at(0), 'NH'], [...at(1), 'C'],
    ...[2, 3, 4, 5, 6].map((i): Atom => [...at(i), 'CH2']),
    [...at(1, r + 23), 'O'],
  ];
  const bonds: Bond[] = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 0], [1, 7, 2]];
  return (
    <Card label="ナイロン6（開環重合）">
      <Svg h={138} title="カプロラクタムの開環重合" maxH="none">
        <Chain atoms={atoms} bonds={bonds} fs={11} />
        <T x={72} y={132} s={11}>ε-カプロラクタム（113）</T>
        <T x={169} y={58} s={11} color={C.navy}>{'{開環重合}'}</T>
        <Arrow x1={146} y1={68} x2={192} y2={68} />
        <rect x={200} y={54} width={136} height={28} rx={8} fill={C.tint} stroke={C.navy} strokeWidth={2} />
        <T x={268} y={73} s={11.5} b>{F('[−NH−(CH2)5−CO−]_(n)')}</T>
        <T x={268} y={132} s={11}>ナイロン6（113）</T>
      </Svg>
      <Note lines={['環が開いてつながるだけで、水などはとれない']} />
    </Card>
  );
}

export function PETLink() {
  return (
    <LinkCard
      title="ポリエチレンテレフタラート（PET）"
      from={[{ name: 'テレフタル酸（分子量 166）', f: 'HOOC−C6H4−COOH' }, { name: 'エチレングリコール（分子量 62）', f: 'HO−(CH2)2−OH' }]}
      how="{縮合重合}：H2O がとれて{エステル結合}ができる"
      to={{ name: 'PET（繰り返し単位の式量 192）', f: '[−CO−C6H4−⟨CO−O⟩−(CH2)2−O−]_(n)' }}
    />
  );
}

export function Aramid() {
  return (
    <LinkCard
      title="アラミド繊維（芳香族ポリアミド）"
      from={[{ name: 'p-フェニレンジアミン', f: 'H2N−C6H4−NH2' }, { name: 'テレフタル酸ジクロリド', f: 'ClCO−C6H4−COCl' }]}
      how="{縮合重合}：HCl がとれて{アミド結合}ができる"
      to={{ name: 'ポリ-p-フェニレンテレフタルアミド', f: '[−NH−C6H4−⟨NH−CO⟩−C6H4−CO−]_(n)' }}
      notes={['まっすぐな分子が{水素結合}で束になり、非常に強く熱に強い（防弾服・消防服）']}
    />
  );
}

export function PolyimideSteps() {
  return (
    <Steps
      title="ポリイミドは2段階でつくる"
      items={[
        { t: 'ピロメリット酸二無水物 ＋ 芳香族ジアミン' },
        { via: '室温で重合', how: 'このとき水はとれない' },
        { t: '{ポリアミド酸}', s: '溶媒にとけるので、膜などに成形できる' },
        { via: '加熱', how: '分子内で脱水して環ができる', out: 'H2O' },
        { t: '{ポリイミド}', s: 'イミド結合 −CO−N−CO−。耐熱性がとても高い', end: true },
      ]}
    />
  );
}

export function VinylonSteps() {
  return (
    <Steps
      title="ビニロンができるまで"
      items={[
        { t: '酢酸ビニル', s: 'CH2=CH−OCOCH3' },
        { via: '付加重合' },
        { t: 'ポリ酢酸ビニル', s: '[−CH2−CH(OCOCH3)−]_(n)' },
        { via: 'NaOH 水溶液', how: '{けん化}', out: 'CH3COONa' },
        { t: '{ポリビニルアルコール}（PVA）', s: '[−CH2−CH(OH)−]_(n)　水にとける' },
        { via: '紡糸', how: '飽和 Na2SO4 水溶液の中へ押し出して固める' },
        { via: '{ホルムアルデヒド}水溶液', how: '−OH の一部を{アセタール化}', out: 'H2O' },
        { t: '{ビニロン}', s: '水にとけない。残った −OH で吸湿性がある', end: true },
      ]}
    />
  );
}

export function Acetal() {
  const xs = [0, 22, 50, 78, 106, 132];
  const chain = (x0: number): Atom[] => ['', 'CH2', 'CH', 'CH2', 'CH', ''].map((s, i): Atom => [x0 + xs[i], 26, s]);
  const main: Bond[] = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]];
  const left: Atom[] = [...chain(6), [56, 62, 'OH'], [112, 62, 'OH']];
  const right: Atom[] = [...chain(202), [252, 58, 'O'], [308, 58, 'O'], [280, 84, 'CH2']];
  return (
    <Card label="アセタール化（−OH 2個と HCHO 1分子）">
      <Svg h={122} title="ポリビニルアルコールのアセタール化" maxH="none">
        <Chain atoms={left} bonds={[...main, [2, 6], [4, 7]]} fs={12} />
        <T x={170} y={20} s={11} color={C.navy}>{F('＋HCHO')}</T>
        <Arrow x1={148} y1={28} x2={192} y2={28} />
        <T x={170} y={44} s={11} color={C.navy}>{F('−H2O')}</T>
        <rect x={240} y={49} width={80} height={44} rx={9} fill={HOT} />
        <Chain atoms={right} bonds={[...main, [2, 6], [6, 8], [8, 7], [7, 4]]} fs={12} />
        <T x={74} y={114} s={11.5} b>{'2単位の式量 {88}'}</T>
        <T x={272} y={114} s={11.5} b>{'反応後 {100}（＋12）'}</T>
      </Svg>
    </Card>
  );
}

const wave = (x: number, y: number, len: number, amp = 6) =>
  `M${x} ${y}` + Array.from({ length: Math.floor(len / 24) }, (_, i) => `q6 ${i % 2 ? amp : -amp} 12 0t12 0`).join('');

export function ResinShapes() {
  const ys = [22, 48, 74];
  return (
    <Card label="熱可塑性樹脂と熱硬化性樹脂">
      <Svg h={150} title="鎖状構造と立体網目構造" maxH="none">
        <g fill="none" stroke={C.navy} strokeWidth={1.8}>
          {ys.map((y, i) => <path key={y} d={wave(16 + i * 6, y, 132)} />)}
          {ys.map(y => <path key={`n${y}`} d={wave(196, y, 132)} />)}
        </g>
        <g stroke="#B45309" strokeWidth={2.4}>
          {[208, 244, 280, 316].map(x => <line key={x} x1={x} y1={18} x2={x} y2={78} />)}
        </g>
        <line x1={170} y1={6} x2={170} y2={146} stroke={C.line} />
        <T x={84} y={101} s={12.5} b>{'{熱可塑性}樹脂'}</T>
        <T x={84} y={118} s={11}>鎖状の構造</T>
        <T x={84} y={133} s={11}>熱するとやわらかくなる</T>
        <T x={84} y={146} s={11}>冷やすと固まる</T>
        <T x={256} y={101} s={12.5} b>{'{熱硬化性}樹脂'}</T>
        <T x={256} y={118} s={11}>立体網目構造</T>
        <T x={256} y={133} s={11}>熱して固めると</T>
        <T x={256} y={146} s={11}>再びやわらかくならない</T>
      </Svg>
    </Card>
  );
}

export function PhenolResin() {
  return (
    <RMap
      title="フェノール樹脂の2つの道すじ（付加縮合）"
      h={232}
      nodes={[
        { id: 'a', x: 170, y: 4, w: 210, t: 'フェノール ＋ HCHO', tone: 'fill' },
        { id: 'n', x: 82, y: 76, w: 144, t: '{ノボラック}', s: ['固体（鎖状）'] },
        { id: 'r', x: 258, y: 76, w: 144, t: '{レゾール}', s: ['液体（−CH2OH が多い）'] },
        { id: 'z', x: 170, y: 176, w: 270, t: 'フェノール樹脂', s: ['立体網目構造（熱硬化性）'], tone: 'core' },
      ]}
      edges={[
        { a: 'a', b: 'n', l: '{酸}触媒', at: [86, 54, 'middle'] },
        { a: 'a', b: 'r', l: '{塩基}触媒', at: [256, 54, 'middle'] },
        { a: 'n', b: 'z', ax: 82, l: ['硬化剤を加えて', '加熱'], at: [89, 138, 'start'] },
        { a: 'r', b: 'z', ax: 258, l: '加熱のみ', at: [251, 146, 'end'] },
      ]}
    />
  );
}

export function RubberShape() {
  const bonds: Bond[] = [[0, 1, 2], [0, 2], [0, 3], [1, 4], [1, 5]];
  const mol = (a: string, b: string): Atom[] => [[62, 46, 'C'], [108, 46, 'C'], [34, 18, 'CH3'], [34, 76, '−CH2'], [136, 18, a], [136, 76, b]];
  return (
    <Mols
      title="ポリイソプレンのシス形とトランス形"
      cols={2}
      h={94}
      items={[
        { name: '{シス}形', note: ['天然ゴム（生ゴム）', 'やわらかく弾性がある'], atoms: mol('H', 'CH2−'), bonds },
        { name: '{トランス}形', note: ['グタペルカ', 'かたく弾性にとぼしい'], atoms: mol('CH2−', 'H'), bonds },
      ]}
    />
  );
}

export function DieneAddition() {
  return (
    <LinkCard
      title="ジエンの 1,4-付加重合"
      from={[{ name: '単量体（X = H, CH3, Cl）', f: 'CH2=CX−CH=CH2' }]}
      how="両端の {1,4位} でつながり、二重結合が中央へ移る"
      to={{ name: '重合体', f: '[−CH2−⟨CX=CH⟩−CH2−]_(n)' }}
      notes={['X = H：ブタジエンゴム', 'X = CH3：イソプレンゴム', 'X = Cl：クロロプレンゴム']}
    />
  );
}

export function Vulcanize() {
  const zig = (x: number, y: number) => `M${x} ${y}` + 'l16 -10l16 10'.repeat(4);
  return (
    <Card label="加硫（硫黄で鎖どうしを橋かけする）">
      <Svg h={104} title="硫黄による架橋" maxH="none">
        <g fill="none" stroke={C.ink} strokeWidth={1.8}>
          <path d={zig(20, 26)} />
          <path d={zig(20, 88)} />
          <path d={zig(192, 26)} />
          <path d={zig(192, 88)} />
        </g>
        <Arrow x1={156} y1={52} x2={184} y2={52} />
        <T x={170} y={44} s={11} color={C.navy}>S</T>
        {[224, 288].map(x => (
          <g key={x}>
            <line x1={x} y1={26} x2={x} y2={88} stroke="#B45309" strokeWidth={2.4} />
            <circle cx={x} cy={50} r={9} fill={HOT} stroke="#B45309" />
            <T x={x} y={54} s={11} b>S</T>
          </g>
        ))}
        <T x={84} y={104} s={11}>生ゴム</T>
        <T x={256} y={104} s={11}>{'加硫ゴム（{架橋}構造）'}</T>
      </Svg>
      <Note lines={['弾性・強度・耐久性が増す。硫黄を多量（30〜40％）にすると黒くかたい{エボナイト}']} />
    </Card>
  );
}

export function IonColumns() {
  const col = (x: number, top: string, mid: string) => (
    <g>
      <path d={`M${x} 46H${x + 62}V142L${x + 37} 160V176H${x + 25}V160L${x} 142Z`} fill="#fff" stroke={C.ink} strokeWidth={1.4} />
      <rect x={x + 4} y={66} width={54} height={72} rx={6} fill={C.tint} />
      <T x={x + 31} y={88} s={11.5} b>{top}</T>
      <T x={x + 31} y={104} s={11}>交換樹脂</T>
      <T x={x + 31} y={125} s={11}>{F(mid)}</T>
    </g>
  );
  return (
    <Card label="イオン交換樹脂で食塩水を純水にする" zoom>
      <Svg h={222} title="陽イオン交換樹脂と陰イオン交換樹脂" maxH="none">
        <T x={65} y={16} s={11.5}>NaCl 水溶液</T>
        <Arrow x1={65} y1={22} x2={65} y2={44} />
        {col(34, '{陽}イオン', '−SO3H')}
        <path d="M65 176V194H170V30H275V42" fill="none" stroke={C.ink} strokeWidth={1.6} />
        <path d="M275 46L271 38H279Z" fill={C.ink} />
        <T x={119} y={188} s={12} b>{'{HCl}'}</T>
        {col(244, '{陰}イオン', 'OH型')}
        <Arrow x1={275} y1={176} x2={275} y2={198} />
        <T x={275} y={216} s={12.5} b>{'{純水}'}</T>
        <T x={65} y={216} s={10.5} color={C.navy}>{F('Na^+ → H^+ を放出')}</T>
        <T x={207} y={82} s={10.5} color={C.navy}>{F('Cl^− を')}</T>
        <T x={207} y={96} s={10.5} color={C.navy}>とらえて</T>
        <T x={207} y={116} s={10.5} color={C.navy}>{F('OH^− を')}</T>
        <T x={207} y={130} s={10.5} color={C.navy}>放出</T>
      </Svg>
      <Note lines={['陰イオン交換樹脂の官能基は −N^+(CH3)3OH^−', '使った樹脂は、陽は{希塩酸}、陰は{NaOH} 水溶液を流すと再生できる'].map(F)} />
    </Card>
  );
}

export function Superabsorbent() {
  const net = (x: number, y: number, w: number, h: number) => (
    <g fill="none" stroke={C.ink} strokeWidth={1.3}>
      {[0, 1, 2].map(i => <path key={`h${i}`} d={`M${x} ${y + (h / 2) * i}q${w / 4} 7 ${w / 2} 0t${w / 2} 0`} />)}
      {[0, 1, 2].map(i => <path key={`v${i}`} d={`M${x + (w / 2) * i} ${y}q7 ${h / 4} 0 ${h / 2}t0 ${h / 2}`} />)}
    </g>
  );
  return (
    <Card label="高吸水性樹脂（ポリアクリル酸ナトリウム）">
      <Svg h={150} title="水を吸って網目が広がる" maxH="none">
        {net(22, 42, 68, 56)}
        <T x={56} y={130} s={11}>{F('乾燥：−COONa')}</T>
        <Arrow x1={108} y1={70} x2={162} y2={70} />
        <T x={135} y={62} s={11} color={C.navy}>水を吸う</T>
        {net(190, 16, 128, 108)}
        {[[222, 46], [286, 46], [222, 100], [286, 100]].map(([x, y]) => <T key={`${x}${y}`} x={x} y={y} s={11} b>{F('COO^−')}</T>)}
        <T x={254} y={142} s={11}>{'−COO^(−) どうしが{反発}して広がる'}</T>
      </Svg>
      <Note lines={['電離して内部のイオン濃度が高くなり、{浸透圧}で水が入り込む', '食塩水では濃度の差が小さくなり、吸水量が{減る}']} />
    </Card>
  );
}
