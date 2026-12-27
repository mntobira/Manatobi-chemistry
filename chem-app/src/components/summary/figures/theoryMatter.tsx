/** 理論化学（気体・結晶・溶液）の図 */
import { C } from '../summaryTheme';
import { Axes, Ball, BLUE, Box, curve, GREEN, Key, Line, PALE, RED, S, WARM, type Pt } from './theoryBase';
import { Arrow, Card, Svg } from './kit';

export function ThGasGraphs() {
  const hyp = (k: number): Pt[] => curve(v => 132 - (k / v) * 22, k / 5, 1).map(([v, y]) => [22 + v * 130, y]);
  return (
    <Card zoom label="グラフの形で覚える">
      <Svg h={160} title="ボイルの法則とシャルルの法則のグラフ">
        <Axes x={22} y={22} w={135} h={110} xl="V" yl="P（T 一定）" />
        <Line pts={hyp(1)} c={BLUE} />
        <Line pts={hyp(2)} c={RED} />
        <S x={112} y={94} c={RED} a="start">高温</S>
        <S x={60} y={122} c={BLUE} a="start">低温</S>
        <Axes x={190} y={22} w={140} h={110} xl="t〔℃〕" yl="V（P 一定）" />
        <Line pts={[[196, 132], [246, 90]]} c={BLUE} dash />
        <Line pts={[[246, 90], [326, 24]]} c={BLUE} />
        <Line pts={[[246, 132], [246, 90]]} c={C.muted} w={0.8} dash />
        <S x={246} y={146} s={10}>0</S>
        <S x={194} y={146} s={10} a="start">{'{−273}'}</S>
      </Svg>
      <Key lines={['ボイル：T 一定で {PV ＝ 一定}', 'シャルル：P 一定で {V ∝ T（絶対温度）}']} />
    </Card>
  );
}

export function ThLinked() {
  const bulbs = (y: number, open: boolean) => (
    <g>
      <Line pts={[[126, y], [214, y]]} w={6} c={C.muted} />
      <circle cx={86} cy={y} r={38} fill={open ? '#EFE6F6' : PALE} stroke={C.ink} />
      <circle cx={254} cy={y} r={38} fill={open ? '#EFE6F6' : WARM} stroke={C.ink} />
      <Ball x={170} y={y} r={8} f="#fff" s={C.ink} />
      <Line pts={open ? [[162, y], [178, y]] : [[170, y - 8], [170, y + 8]]} w={2.4} />
    </g>
  );
  return (
    <Card zoom label="連結容器は「物質量の保存」">
      <Svg h={208} title="コックを開く前と後の連結容器">
        {bulbs(44, false)}
        <S x={86} y={40} b>A：P_(1)V_(1)</S><S x={86} y={56}>T_(1)</S>
        <S x={254} y={40} b>B：P_(2)V_(2)</S><S x={254} y={56}>T_(2)</S>
        <Arrow x1={170} y1={72} x2={170} y2={112} w={5} head={10} color={BLUE} />
        <S x={180} y={95} a="start" c={BLUE}>コックを開く</S>
        {bulbs(156, true)}
        <S x={86} y={152} b>{'{P′}'}</S><S x={86} y={168}>T_(1)′</S>
        <S x={254} y={152} b>{'{P′}'}</S><S x={254} y={168}>T_(2)′</S>
      </Svg>
      <Key lines={['開く前の n_(A)＋n_(B) ＝ 開いた後の {n_(A)′＋n_(B)′}', '圧力は共通、温度が{低い}側に分子が多く集まる']} />
    </Card>
  );
}

export function ThWaterDisp() {
  return (
    <Card zoom label="水上置換の圧力のつり合い">
      <Svg h={170} title="水上置換で捕集した気体の圧力">
        <Box x={40} y={96} w={170} h={64} f={PALE} s={BLUE} r={2} />
        <path d="M92 150V22Q92 12 102 12H148Q158 12 158 22V150" fill="#fff" stroke={C.ink} strokeWidth={1.4} />
        <Box x={93} y={96} w={64} h={54} f={PALE} s="none" r={0} />
        <Line pts={[[93, 96], [157, 96]]} c={BLUE} />
        {[[108, 36], [140, 46], [118, 70], [146, 80]].map(([x, y]) => <Ball key={`${x}`} x={x!} y={y!} r={5} f={WARM} s={RED} />)}
        {[[130, 28], [106, 58], [134, 66]].map(([x, y]) => <Ball key={`${y}`} x={x!} y={y!} r={4} />)}
        <Arrow x1={60} y1={60} x2={60} y2={92} w={4} head={9} color={GREEN} />
        <Arrow x1={190} y1={60} x2={190} y2={92} w={4} head={9} color={GREEN} />
        <S x={60} y={52} c={GREEN} b>P_(大気)</S>
        <Ball x={232} y={38} r={5} f={WARM} s={RED} /><S x={242} y={42} a="start">捕集した気体</S>
        <Ball x={232} y={62} r={4} /><S x={242} y={66} a="start">水蒸気</S>
        <S x={228} y={112} a="start" s={10}>水面の高さを</S><S x={228} y={126} a="start" s={10}>内外でそろえる</S>
      </Svg>
      <Key lines={['P_(大気) ＝ P_(気体) ＋ {P_(水蒸気)}', 'P_(気体) ＝ {P_(大気) − 飽和水蒸気圧}']} />
    </Card>
  );
}

export function ThVapor() {
  const piston = (x: number, top: number, liquid: number) => (
    <g>
      <Line pts={[[x, 8], [x, 62], [x + 62, 62], [x + 62, 8]]} />
      <Box x={x + 1} y={top} w={60} h={7} f={C.muted} s="none" r={1} />
      {liquid > 0 && <Box x={x + 1} y={61 - liquid} w={60} h={liquid} f={PALE} s={BLUE} r={0} />}
      {[0, 1, 2, 3].map(i => <Ball key={i} x={x + 10 + i * 14} y={top + 16 + (i % 2) * 8} r={3} />)}
    </g>
  );
  const gas: Pt[] = curve(v => 186 - 70 * (150 / v), 150, 312);
  return (
    <Card zoom label="ピストンを広げると圧力はどうなる">
      <Svg h={214} title="気液平衡のときと全部気体のときの圧力と体積">
        {piston(62, 22, 12)}
        {piston(232, 10, 0)}
        <Axes x={40} y={92} w={285} h={104} xl="V" yl="P" />
        <Line pts={[[46, 116], [150, 116]]} c={RED} w={2.6} />
        <Line pts={gas} c={BLUE} w={2.6} />
        <Line pts={[[150, 100], [150, 196]]} c={C.muted} w={0.9} dash />
        <S x={36} y={120} a="end" b c={RED}>P*</S>
        <S x={150} y={210} s={10}>V_(c)</S>
        <S x={95} y={146} b c={RED}>液体あり</S><S x={95} y={162}>{'P ＝ {P*}（一定）'}</S>
        <S x={240} y={120} b c={BLUE}>全部気体</S><S x={240} y={136}>{'{PV ＝ nRT}'}</S>
      </Svg>
      <Key lines={['まず全部気体として P_(仮)＝nRT/V を計算', 'P_(仮) ＞ P* なら {液体が生じ}、圧力は {P*}']} />
    </Card>
  );
}

export function ThPhase() {
  const one = (x: number, name: string, melt: number, atm: number) => (
    <g>
      <Axes x={x} y={26} w={140} h={118} xl="T" yl={name} />
      <Line pts={[[x + 4, 140], [x + 30, 126], [x + 52, 96]]} c={C.ink} />
      <Line pts={[[x + 52, 96], [x + 52 + melt, 34]]} c={BLUE} w={2.4} />
      <Line pts={[[x + 52, 96], [x + 82, 76], [x + 116, 44]]} c={RED} w={2.4} />
      <Line pts={[[x, atm], [x + 138, atm]]} c={C.muted} w={0.8} dash />
      <S x={x + 138} y={atm - 3} a="end" s={9}>1 気圧</S>
      <circle cx={x + 52} cy={96} r={3.5} fill={C.ink} />
      <circle cx={x + 116} cy={44} r={3.5} fill={RED} />
      <S x={x + 58} y={110} a="start" s={9}>三重点</S>
      <S x={x + 116} y={36} s={9}>臨界点</S>
      <S x={x + 24} y={80} b>固</S><S x={x + 68} y={50} b>液</S><S x={x + 104} y={106} b>気</S>
    </g>
  );
  return (
    <Card zoom label="状態図：水と二酸化炭素のちがい">
      <Svg h={162} title="水と二酸化炭素の状態図">
        {one(18, '水 H2O', -18, 70)}
        {one(192, 'CO2', 20, 122)}
      </Svg>
      <Key lines={['水の融解曲線は{右下がり}（加圧すると氷が{融ける}）', 'CO_(2) は三重点が 1 気圧より{上} → 常圧では{昇華}']} />
    </Card>
  );
}

export function ThZ() {
  const py = (z: number) => 150 - z * 80;
  const px = (p: number) => 40 + p * 270;
  const z = (a: number, b: number) => curve(p => 1 - a * p * Math.exp(-p * 3.2) + b * p * p, 0, 1).map(([p, v]): Pt => [px(p), py(v)]);
  return (
    <Card zoom label="実在気体のずれ（Z ＝ PV/nRT）">
      <Svg h={176} title="圧縮率因子と圧力のグラフ（模式図）">
        <Axes x={40} y={14} w={285} h={142} xl="P" yl="Z" />
        <Line pts={[[40, py(1)], [320, py(1)]]} dash w={1.2} />
        <S x={34} y={py(1) + 4} a="end">1</S>
        <Line pts={z(0, 0.62)} c={GREEN} />
        <Line pts={z(1.1, 0.6)} c={BLUE} />
        <Line pts={z(2.6, 0.72)} c={RED} />
        {([['H2・He', GREEN], ['CH4', BLUE], ['CO2', RED]] as const).map(([name, c], i) => (
          <g key={name}>
            <Line pts={[[50, 22 + i * 14], [66, 22 + i * 14]]} c={c} w={2.4} />
            <S x={71} y={26 + i * 14} a="start" c={c} b>{name}</S>
          </g>
        ))}
        <S x={112} y={106} s={10}>{'谷＝{分子間力}'}</S>
        <S x={220} y={24} s={10}>{'上昇＝{分子の体積}'}</S>
      </Svg>
      <Key lines={['理想気体に近いのは {高温・低圧}', '分子間力が{大きい}ほど Z ＜ 1 の谷が深い']} />
    </Card>
  );
}

export function ThCells() {
  const cube = (ox: number, kind: 'bcc' | 'fcc') => {
    const s = 82;
    const at = (x: number, y: number, z: number): Pt => [ox + x * s + z * 34, 132 - y * s - z * 28];
    const edges: [number[], number[]][] = [];
    for (const a of [0, 1]) for (const b of [0, 1]) edges.push([[0, a, b], [1, a, b]], [[a, 0, b], [a, 1, b]], [[a, b, 0], [a, b, 1]]);
    const corners = [0, 1].flatMap(x => [0, 1].flatMap(y => [0, 1].map(z => [x, y, z])));
    const inner = kind === 'bcc' ? [[0.5, 0.5, 0.5]] : [[0.5, 0.5, 0], [0.5, 0.5, 1], [0, 0.5, 0.5], [1, 0.5, 0.5], [0.5, 0, 0.5], [0.5, 1, 0.5]];
    return (
      <g>
        {edges.map(([p, q], i) => <Line key={i} pts={[at(p[0]!, p[1]!, p[2]!), at(q[0]!, q[1]!, q[2]!)]} c={C.muted} w={0.9} />)}
        {corners.map((p, i) => { const [x, y] = at(p[0]!, p[1]!, p[2]!); return <Ball key={i} x={x} y={y} r={7} />; })}
        {inner.map((p, i) => { const [x, y] = at(p[0]!, p[1]!, p[2]!); return <Ball key={`in${i}`} x={x} y={y} r={kind === 'bcc' ? 11 : 8} f={WARM} s={RED} />; })}
      </g>
    );
  };
  return (
    <Card zoom label="体心立方と面心立方">
      <Svg h={182} title="体心立方格子と面心立方格子">
        {cube(28, 'bcc')}
        {cube(202, 'fcc')}
        <S x={86} y={158} b s={12}>体心立方</S><S x={260} y={158} b s={12}>面心立方</S>
        <S x={86} y={175}>{'Z＝{2}・配位数 {8}'}</S><S x={260} y={175}>{'Z＝{4}・配位数 {12}'}</S>
      </Svg>
      <Key lines={['頂点の原子は {1/8}、面の中心は {1/2}、体心は {1} 個分']} />
    </Card>
  );
}

export function ThContact() {
  const a = 74;
  const rb = (Math.sqrt(3) / 4) * a;
  const rf = (Math.SQRT2 / 4) * a;
  const bw = Math.SQRT2 * a;
  return (
    <Card zoom label="どこで原子が接しているか（切断面）">
      <Svg h={188} title="体心立方と面心立方の接触方向">
        <Box x={34} y={40} w={bw} h={a} r={0} />
        {[[34, 40], [34 + bw, 40], [34, 40 + a], [34 + bw, 40 + a]].map(([x, y], i) => <Ball key={i} x={x!} y={y!} r={rb} />)}
        <Ball x={34 + bw / 2} y={40 + a / 2} r={rb} f={WARM} s={RED} />
        <Line pts={[[34, 40 + a], [34 + bw, 40]]} c={RED} w={2} />
        <Box x={224} y={40} w={a} h={a} r={0} />
        {[[224, 40], [224 + a, 40], [224, 40 + a], [224 + a, 40 + a]].map(([x, y], i) => <Ball key={i} x={x!} y={y!} r={rf} />)}
        <Ball x={224 + a / 2} y={40 + a / 2} r={rf} f={WARM} s={RED} />
        <Line pts={[[224, 40 + a], [224 + a, 40]]} c={RED} w={2} />
        <S x={86} y={166} b>体心立方：体対角線</S><S x={86} y={182} c={RED}>{'{√3 a ＝ 4r}'}</S>
        <S x={261} y={166} b>面心立方：面の対角線</S><S x={261} y={182} c={RED}>{'{√2 a ＝ 4r}'}</S>
      </Svg>
    </Card>
  );
}

export function ThIonic() {
  const g = 44;
  return (
    <Card zoom label="イオン結晶は切断面で考える">
      <Svg h={190} title="塩化ナトリウム型と塩化セシウム型の切断面">
        {[0, 1, 2].flatMap(i => [0, 1, 2].map(j => {
          const big = (i + j) % 2 === 0;
          return <Ball key={`${i}${j}`} x={36 + i * g} y={34 + j * g} r={big ? 25 : 16} f={big ? PALE : WARM} s={big ? BLUE : RED} />;
        }))}
        <Line pts={[[36, 34], [124, 34], [124, 122], [36, 122], [36, 34]]} w={1} dash />
        <Box x={204} y={44} w={96} h={68} r={0} />
        {[[204, 44], [300, 44], [204, 112], [300, 112]].map(([x, y], i) => <Ball key={i} x={x!} y={y!} r={31} />)}
        <Ball x={252} y={78} r={28} f={WARM} s={RED} />
        <Line pts={[[204, 112], [300, 44]]} c={RED} w={2} />
        <S x={80} y={168} b>NaCl 型（面）</S><S x={80} y={184} c={RED}>{'{a ＝ 2(r⁺＋r⁻)}'}</S>
        <S x={252} y={168} b>CsCl 型（対角面）</S><S x={252} y={184} c={RED}>{'{√3 a ＝ 2(r⁺＋r⁻)}'}</S>
      </Svg>
      <Key lines={['組の数：CsCl 型 {1}・NaCl 型 {4}・ZnS 型 {4}', '配位数：CsCl 型 {8}・NaCl 型 {6}・ZnS 型 {4}']} />
    </Card>
  );
}

export function ThHydrate() {
  return (
    <Card zoom label="水和物が析出すると水も減る">
      <Svg h={150} title="硫酸銅五水和物の析出の内訳">
        <S x={12} y={14} a="start" b>はじめの溶液 M〔g〕（無水塩 A〔g〕）</S>
        <Box x={12} y={22} w={316} h={24} f={PALE} s={BLUE} />
        <Arrow x1={170} y1={50} x2={170} y2={70} w={4} head={9} color={BLUE} />
        <S x={182} y={65} a="start" c={BLUE}>冷却</S>
        <Box x={12} y={76} w={204} h={28} f={PALE} s={BLUE} />
        <Box x={216} y={76} w={72} h={28} f={WARM} s={RED} />
        <Box x={288} y={76} w={40} h={28} f="#fff" s={RED} />
        <S x={114} y={94}>残った飽和溶液 M−x</S>
        <S x={252} y={94} s={10}>CuSO4</S><S x={308} y={94} s={10}>水</S>
        <Line pts={[[216, 110], [216, 116], [328, 116], [328, 110]]} w={1} />
        <S x={272} y={130} b>析出した結晶 x</S>
        <S x={272} y={146} s={10}>{'{160x/250}　{90x/250}'}</S>
      </Svg>
      <Key lines={['(A − {160x/250}) / (M − {x}) ＝ S / (100＋S)']} />
    </Card>
  );
}

export function ThHenry() {
  const tank = (x: number, top: number, gas: number, aq: number, label: string) => (
    <g>
      <Line pts={[[x, 14], [x, 130], [x + 110, 130], [x + 110, 14]]} />
      <Box x={x + 1} y={top} w={108} h={9} f={C.muted} s="none" r={1} />
      <Box x={x + 1} y={88} w={108} h={41} f={PALE} s={BLUE} r={0} />
      {Array.from({ length: gas }, (_, i) => <Ball key={i} x={x + 14 + (i % 6) * 16} y={top + 18 + Math.floor(i / 6) * 12} r={4} f={WARM} s={RED} />)}
      {Array.from({ length: aq }, (_, i) => <Ball key={`a${i}`} x={x + 20 + (i % 3) * 34} y={101 + Math.floor(i / 3) * 18} r={4} f={WARM} s={RED} />)}
      <S x={x + 55} y={148} b>{label}</S>
    </g>
  );
  return (
    <Card zoom label="ヘンリーの法則">
      <Svg h={156} title="圧力を2倍にすると溶ける気体の量が2倍になる">
        {tank(32, 26, 6, 3, '圧力 P')}
        {tank(198, 48, 6, 6, '圧力 2P')}
      </Svg>
      <Key lines={['溶ける物質量は圧力の {2 倍}（分圧に{比例}）', 'その圧力で測った体積は{一定}']} />
    </Card>
  );
}

export function ThVaporCurve() {
  const f = (k: number) => curve(t => 168 - k * Math.exp((t - 30) / 82), 30, 258);
  return (
    <Card zoom label="蒸気圧降下から沸点上昇へ">
      <Svg h={188} title="純溶媒と溶液の蒸気圧曲線">
        <Axes x={30} y={16} w={296} h={152} xl="温度" yl="蒸気圧" />
        <Line pts={f(10)} c={BLUE} />
        <Line pts={f(7.6)} c={RED} />
        <Line pts={[[30, 48], [320, 48]]} c={C.muted} w={1} dash />
        <S x={36} y={43} a="start" s={10}>大気圧</S>
        <Line pts={[[199, 48], [199, 168]]} c={BLUE} w={0.9} dash />
        <Line pts={[[222, 48], [222, 168]]} c={RED} w={0.9} dash />
        <S x={192} y={40} a="end" c={BLUE} b>純溶媒</S>
        <S x={232} y={40} a="start" c={RED} b>溶液</S>
        <Arrow x1={199} y1={154} x2={222} y2={154} both head={5} />
        <S x={228} y={158} a="start" b>{'{ΔT_(b)}'}</S>
      </Svg>
      <Key lines={['溶質があると蒸気圧が{下がる} → 沸点は{上がる}', 'ΔT_(b) ＝ K_(b) × m × {電離後の粒子数の倍率}']} />
    </Card>
  );
}

export function ThCooling() {
  return (
    <Card zoom label="冷却曲線の読み方">
      <Svg h={190} title="純水と水溶液の冷却曲線">
        <Axes x={30} y={16} w={296} h={154} xl="時間" yl="温度" />
        <Line pts={[[34, 30], [110, 88], [126, 100], [138, 70], [210, 70], [268, 112]]} c={BLUE} />
        <Line pts={[[34, 58], [122, 126], [140, 142], [152, 112], [256, 138], [300, 170]]} c={RED} />
        <Line pts={[[96, 98], [152, 112]]} c={RED} dash w={1.4} />
        <circle cx={96} cy={98} r={4} fill={RED} />
        <S x={176} y={62} c={BLUE} b>純水：水平</S>
        <S x={204} y={152} c={RED} b>水溶液：右下がり</S>
        <S x={132} y={158} s={10}>過冷却</S>
        <S x={92} y={118} c={RED} a="end" s={10}>凝固点</S>
      </Svg>
      <Key lines={['水溶液の凝固点は、右下がりの直線を左へ{延長}して読む', '氷（溶媒）だけが出て溶液が{濃くなる}ので下がり続ける']} />
    </Card>
  );
}

export function ThOsmosis() {
  const u = (x: number, left: number, right: number) => (
    <g>
      <Box x={x + 2} y={left} w={28} h={120 - left} f={PALE} s="none" r={0} />
      <Box x={x + 62} y={right} w={28} h={120 - right} f={WARM} s="none" r={0} />
      <Box x={x + 30} y={96} w={16} h={24} f={PALE} s="none" r={0} />
      <Box x={x + 46} y={96} w={16} h={24} f={WARM} s="none" r={0} />
      <Line pts={[[x + 2, 24], [x + 2, 120], [x + 90, 120], [x + 90, 24]]} />
      <Line pts={[[x + 30, 24], [x + 30, 96], [x + 62, 96], [x + 62, 24]]} />
      <Line pts={[[x + 46, 96], [x + 46, 120]]} c={GREEN} w={3} dash />
    </g>
  );
  return (
    <Card zoom label="浸透と逆浸透">
      <Svg h={178} title="浸透、浸透平衡、逆浸透">
        {u(12, 62, 62)}
        {u(124, 78, 46)}
        {u(236, 46, 84)}
        <Arrow x1={42} y1={108} x2={76} y2={108} head={7} w={3} color={BLUE} />
        <Arrow x1={300} y1={108} x2={266} y2={108} head={7} w={3} color={BLUE} />
        <Box x={299} y={77} w={26} h={7} f={C.muted} s="none" r={1} />
        <Arrow x1={312} y1={48} x2={312} y2={75} head={8} w={4} color={RED} />
        <S x={312} y={40} c={RED} b>P＞π</S>
        <S x={57} y={138} b>浸透</S><S x={57} y={154} s={10}>水→溶液側</S>
        <S x={169} y={138} b>平衡</S><S x={169} y={154} s={10}>液面差 h が残る</S>
        <S x={281} y={138} b>逆浸透</S><S x={281} y={154} s={10}>{'水→{純水側}'}</S>
        <S x={170} y={173} s={10}>左：純水　右：水溶液　点線：半透膜</S>
      </Svg>
      <Key lines={['ΠV ＝ {inRT}（i は電離後の粒子数の倍率）', '逆浸透は、濃くなった溶液の π が加えた圧力に{等しく}なると止まる']} />
    </Card>
  );
}

export function ThColloid() {
  const dots = (pts: number[][], r: number, warm?: boolean) => pts.map(([x, y], i) => <Ball key={i} x={x!} y={y!} r={r} f={warm ? WARM : PALE} s={warm ? RED : BLUE} />);
  return (
    <Card zoom label="コロイドの4つの性質">
      <Svg h={232} title="透析、チンダル現象、電気泳動、凝析">
        <Box x={8} y={8} w={158} h={90} f="#fff" s={C.line} r={8} />
        <Box x={174} y={8} w={158} h={90} f="#fff" s={C.line} r={8} />
        <Box x={8} y={118} w={158} h={90} f="#fff" s={C.line} r={8} />
        <Box x={174} y={118} w={158} h={90} f="#fff" s={C.line} r={8} />
        <circle cx={70} cy={53} r={32} fill={PALE} stroke={GREEN} strokeWidth={2} strokeDasharray="4 3" />
        {dots([[58, 44], [78, 60], [62, 66]], 8, true)}
        <Arrow x1={90} y1={38} x2={132} y2={26} color={BLUE} /><S x={140} y={28} b c={BLUE}>H⁺</S>
        <Arrow x1={98} y1={68} x2={132} y2={80} color={BLUE} /><S x={144} y={84} b c={BLUE}>Cl⁻</S>
        <Line pts={[[182, 53], [324, 53]]} c="#F2C14E" w={12} />
        <Box x={226} y={22} w={56} h={62} f="none" s={C.ink} />
        {dots([[240, 40], [264, 50], [250, 62], [270, 70]], 5, true)}
        <S x={198} y={40} s={10}>光</S>
        <Line pts={[[46, 134], [46, 184], [128, 184], [128, 134]]} w={1.4} />
        {dots([[96, 166], [110, 150], [112, 174]], 7, true)}
        <S x={34} y={146} b s={14}>＋</S><S x={142} y={146} b s={14}>−</S>
        <Arrow x1={56} y1={162} x2={86} y2={162} color={RED} w={2.4} />
        {dots([[232, 172], [248, 162], [260, 176], [244, 182], [266, 160]], 9, true)}
        <S x={300} y={142} b c={BLUE}>PO4^(3−)</S>
        <Arrow x1={296} y1={148} x2={276} y2={160} color={BLUE} />
        <S x={87} y={112} b>透析（半透膜）</S><S x={253} y={112} b>チンダル現象</S>
        <S x={87} y={224} b>電気泳動</S><S x={253} y={224} b>凝析</S>
      </Svg>
      <Key lines={['正コロイドは{陰極}へ移動する', '凝析は、反対符号で価数の{大きい}イオンほど少量で効く']} />
    </Card>
  );
}
