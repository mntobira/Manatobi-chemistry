/** 理論化学（熱・速さ・平衡・電気化学）の図 */
import { C } from '../summaryTheme';
import { Axes, Ball, BLUE, Box, curve, GREEN, Key, Line, PALE, RED, S, WARM, type Pt } from './theoryBase';
import { Arrow, Card, Svg } from './kit';

const Level = ({ x1, x2, y, label }: { x1: number; x2: number; y: number; label: string }) => (
  <g>
    <Line pts={[[x1, y], [x2, y]]} w={2.2} />
    <S x={x1} y={y - 5} a="start">{label}</S>
  </g>
);

export function ThHess() {
  return (
    <Card zoom label="エネルギー図とヘスの法則">
      <Svg h={188} title="黒鉛の燃焼のエネルギー図">
        <Level x1={20} x2={320} y={26} label="C(黒鉛) ＋ O2" />
        <Level x1={150} x2={320} y={86} label="CO ＋ 1/2 O2" />
        <Level x1={20} x2={320} y={176} label="CO2" />
        <Arrow x1={70} y1={28} x2={70} y2={173} w={3} head={9} color={RED} />
        <S x={78} y={116} a="start" b c={RED}>−394 kJ</S>
        <Arrow x1={222} y1={28} x2={222} y2={83} w={3} head={9} color={BLUE} />
        <S x={230} y={60} a="start" b c={BLUE}>−111 kJ</S>
        <Arrow x1={222} y1={88} x2={222} y2={173} w={3} head={9} color={GREEN} />
        <S x={230} y={136} a="start" b c={GREEN}>{'{−283 kJ}'}</S>
      </Svg>
      <Key lines={['経路が違っても ΔH の{合計}は同じ（−111）＋（−283）＝{−394}', '下向きは{発熱}（ΔH ＜ 0）']} />
    </Card>
  );
}

export function ThBond() {
  return (
    <Card zoom label="結合エネルギーの使い方">
      <Svg h={180} title="塩化水素の生成と結合エネルギー">
        <Level x1={20} x2={320} y={24} label="ばらばらの原子 2H ＋ 2Cl" />
        <Level x1={20} x2={150} y={114} label="H2 ＋ Cl2" />
        <Level x1={190} x2={320} y={170} label="2HCl" />
        <Arrow x1={70} y1={111} x2={70} y2={28} w={3} head={9} color={BLUE} />
        <S x={78} y={60} a="start" b c={BLUE}>切る 436＋243</S>
        <S x={78} y={78} a="start" s={10}>吸熱（＋）</S>
        <Arrow x1={270} y1={28} x2={270} y2={166} w={3} head={9} color={RED} />
        <S x={262} y={92} a="end" b c={RED}>つくる 432×2</S>
        <S x={262} y={110} a="end" s={10}>発熱（−）</S>
        <S x={170} y={152} b>{'ΔH＝{−185 kJ}'}</S>
      </Svg>
      <Key lines={['ΔH ＝ {切る}結合の和 − {つくる}結合の和（すべて気体で）']} />
    </Card>
  );
}

export function ThBornHaber() {
  return (
    <Card zoom label="ボルン・ハーバーサイクル（NaCl）">
      <Svg h={232} title="塩化ナトリウムのボルン・ハーバーサイクル">
        <Level x1={20} x2={170} y={22} label="Na⁺(気) ＋ Cl(気)" />
        <Level x1={190} x2={320} y={80} label="Na⁺(気) ＋ Cl⁻(気)" />
        <Level x1={20} x2={170} y={122} label="Na(気) ＋ Cl(気)" />
        <Level x1={20} x2={170} y={160} label="Na(気) ＋ 1/2 Cl2" />
        <Level x1={20} x2={170} y={192} label="Na(固) ＋ 1/2 Cl2" />
        <Level x1={20} x2={320} y={224} label="NaCl(固)" />
        <Arrow x1={140} y1={190} x2={140} y2={164} color={BLUE} w={2.4} /><S x={176} y={182} a="start" c={BLUE}>昇華 ＋108</S>
        <Arrow x1={140} y1={158} x2={140} y2={126} color={BLUE} w={2.4} /><S x={176} y={146} a="start" c={BLUE}>解離 ＋121</S>
        <Arrow x1={140} y1={120} x2={140} y2={26} color={BLUE} w={2.4} /><S x={132} y={66} a="end" c={BLUE}>イオン化 ＋496</S>
        <Arrow x1={180} y1={22} x2={300} y2={62} color={RED} w={2.4} /><S x={232} y={28} a="start" c={RED}>電子親和力 −349</S>
        <Arrow x1={300} y1={82} x2={300} y2={220} color={RED} w={2.4} /><S x={292} y={116} a="end" c={RED} b>格子 −787</S>
        <Arrow x1={100} y1={194} x2={100} y2={220} color={GREEN} w={2.4} /><S x={110} y={212} a="start" c={GREEN} b>{'生成 {−411}'}</S>
      </Svg>
      <Key lines={['生成 ＝ 昇華 ＋ 解離 ＋ イオン化 − 電子親和力 − {格子エネルギー}']} />
    </Card>
  );
}

export function ThBoltzmann() {
  const f = (t: number) => curve(e => (2 / Math.sqrt(Math.PI)) * t ** -1.5 * Math.sqrt(e) * Math.exp(-e / t), 0, 9, 90)
    .map(([e, v]): Pt => [30 + e * 32, 158 - v * 250]);
  return (
    <Card zoom label="温度と触媒で何が変わるか">
      <Svg h={180} title="分子のエネルギー分布と活性化エネルギー">
        <Axes x={30} y={16} w={296} h={142} xl="分子のエネルギー" yl="分子の割合" />
        <Line pts={f(1.6)} c={BLUE} />
        <Line pts={f(2.6)} c={RED} />
        <Line pts={[[206, 36], [206, 158]]} w={1.6} />
        <Line pts={[[150, 36], [150, 158]]} c={GREEN} w={1.6} dash />
        <S x={212} y={46} a="start" b>E_(a)</S>
        <S x={146} y={32} c={GREEN} b>触媒あり E_(a)′</S>
        <S x={60} y={52} a="start" c={BLUE} b>低温</S>
        <S x={98} y={104} a="start" c={RED} b>高温</S>
        <Arrow x1={200} y1={84} x2={156} y2={84} color={GREEN} />
      </Svg>
      <Key lines={['温度を上げる：山が{低く}右へ。面積（全分子数）は{不変}', '触媒：曲線は変わらず、{E_(a)}が小さくなる']} />
    </Card>
  );
}

export function ThEnergy() {
  const hill = (top: number): Pt[] => [
    ...curve(x => 112 - (112 - top) * Math.sin(((x - 60) / 100) * (Math.PI / 2)) ** 2, 60, 160),
    ...curve(x => top + (150 - top) * (1 - Math.cos(((x - 160) / 100) * (Math.PI / 2)) ** 2), 160, 260),
  ];
  return (
    <Card zoom label="活性化エネルギーと反応エンタルピー">
      <Svg h={188} title="触媒の有無によるエネルギー図">
        <Axes x={24} y={16} w={300} h={154} xl="反応の進み方" yl="エネルギー" />
        <Line pts={[[30, 112], [60, 112], ...hill(32), [318, 150]]} />
        <Line pts={hill(66)} c={GREEN} dash />
        <Line pts={[[30, 112], [300, 112]]} c={C.muted} w={0.8} dash />
        <S x={46} y={106} b>反応物</S><S x={292} y={166} b>生成物</S>
        <Arrow x1={160} y1={112} x2={160} y2={34} color={RED} w={2} />
        <S x={166} y={46} a="start" c={RED} b>E_(a)</S>
        <Arrow x1={130} y1={112} x2={130} y2={76} color={GREEN} w={2} />
        <S x={126} y={98} a="end" c={GREEN} b>触媒</S>
        <Arrow x1={292} y1={112} x2={292} y2={147} color={BLUE} w={2} />
        <S x={286} y={134} a="end" c={BLUE} b>ΔH</S>
      </Svg>
      <Key lines={['触媒は E_(a) を{下げる}が、ΔH と平衡定数は{変えない}', '逆反応の E_(a) ＝ 正反応の E_(a) {−} ΔH']} />
    </Card>
  );
}

export function ThHalfLife() {
  const px = (t: number) => 40 + t * 78;
  const py = (c: number) => 150 - c * 128;
  return (
    <Card zoom label="一次反応は半減期が一定">
      <Svg h={176} title="濃度が半分になる時間が一定のグラフ">
        <Axes x={40} y={18} w={284} h={132} xl="時間" yl="[A]" />
        <Line pts={curve(t => 0.5 ** t, 0, 3.5).map(([t, c]): Pt => [px(t), py(c)])} c={BLUE} w={2.4} />
        {[1, 2, 3].map(n => (
          <g key={n}>
            <Line pts={[[40, py(0.5 ** n)], [px(n), py(0.5 ** n)], [px(n), 150]]} c={C.muted} w={0.9} dash />
            <circle cx={px(n)} cy={py(0.5 ** n)} r={3.5} fill={BLUE} />
            <S x={px(n)} y={164} s={10}>{['T', '2T', '3T'][n - 1]!}</S>
          </g>
        ))}
        <S x={36} y={py(1) + 4} a="end" s={10}>1</S>
        <S x={36} y={py(0.5) + 4} a="end" s={10}>1/2</S>
        <S x={36} y={py(0.25) + 4} a="end" s={10}>1/4</S>
        <S x={36} y={py(0.125) + 4} a="end" s={10}>1/8</S>
      </Svg>
      <Key lines={['どの濃度から測っても半分になる時間が同じ → {一次反応} v＝k[A]', 't_(1/2) ＝ {0.693}/k']} />
    </Card>
  );
}

export function ThYield() {
  const f = (end: number, k: number) => curve(t => 150 - end * (1 - Math.exp(-k * t)), 0, 1).map(([t, y]): Pt => [34 + t * 280, y]);
  return (
    <Card zoom label="グラフの「速さ」と「収率」を別々に読む（発熱反応）">
      <Svg h={176} title="温度と触媒による生成量の時間変化">
        <Axes x={34} y={14} w={290} h={136} xl="時間" yl="生成物の量" />
        <Line pts={f(96, 4)} />
        <Line pts={f(96, 14)} c={GREEN} dash w={2.2} />
        <Line pts={f(64, 14)} c={RED} />
        <Line pts={f(120, 1.8)} c={BLUE} />
        <S x={318} y={38} a="end" c={BLUE} b>低温</S>
        <S x={318} y={74} a="end" b>もと・触媒</S>
        <S x={318} y={102} a="end" c={RED} b>高温</S>
        <S x={70} y={50} a="start" c={GREEN} b>触媒</S>
      </Svg>
      <Key lines={['傾き＝速さ、最後の高さ＝{平衡の量}', '触媒は傾きだけ{急}になり、高さは{同じ}']} />
    </Card>
  );
}

export function ThTitration() {
  const Ka = 2.7e-5;
  const ph = (v: number) => {
    const na = (0.1 * v) / (10 + v), ac = 1 / (10 + v);
    let lo = 0, hi = 14;
    for (let i = 0; i < 40; i++) {
      const m = (lo + hi) / 2, h = 10 ** -m;
      if (h + na - 1e-14 / h - (ac * Ka) / (Ka + h) > 0) lo = m;
      else hi = m;
    }
    return lo;
  };
  const px = (v: number) => 36 + v * 18.5;
  const py = (p: number) => 170 - p * 11;
  const marks: [number, string][] = [[0, '①'], [5, '②'], [10, '③'], [14, '④']];
  return (
    <Card zoom label="弱酸の滴定曲線：4つの点で式が変わる">
      <Svg h={196} title="酢酸を水酸化ナトリウムで滴定する曲線">
        <Axes x={36} y={14} w={290} h={156} xl="NaOH〔mL〕" yl="pH" />
        <Line pts={curve(ph, 0, 15.5, 160).map(([v, p]): Pt => [px(v), py(p)])} c={BLUE} w={2.4} />
        <Line pts={[[36, py(7)], [320, py(7)]]} c={C.muted} w={0.8} dash />
        <S x={32} y={py(7) + 4} a="end" s={10}>7</S>
        {marks.map(([v, m]) => (
          <g key={m}>
            <circle cx={px(v)} cy={py(ph(v))} r={4} fill={RED} />
            <S x={px(v) + (v === 0 ? 10 : -10)} y={py(ph(v)) - 6} b c={RED} s={13}>{m}</S>
          </g>
        ))}
        <S x={px(5)} y={184} s={10}>5</S><S x={px(10)} y={184} s={10}>10</S>
      </Svg>
      <Key lines={['① [H⁺]＝{√(cK_(a))}　② [H⁺]＝{K_(a)}', '③ 塩の加水分解で{塩基性}　④ 余った NaOH で計算']} />
    </Card>
  );
}

export function ThDilution() {
  const px = (x: number) => 44 + x * 72;
  const py = (p: number) => 160 - (p - 2) * 26;
  return (
    <Card zoom label="薄めたときの pH の上がり方">
      <Svg h={186} title="強酸と弱酸の希釈と pH">
        <Axes x={44} y={16} w={280} h={144} xl="希釈倍率" yl="pH" />
        <Line pts={[[44, py(7)], [320, py(7)]]} c={C.muted} w={0.9} dash />
        <S x={38} y={py(7) + 4} a="end" s={10}>7</S>
        <S x={38} y={py(3) + 4} a="end" s={10}>3</S>
        <Line pts={[[px(0), py(3)], [px(2.6), py(5.6)], [px(3.5), py(6.4)]]} c={RED} w={2.4} />
        <Line pts={[[px(0), py(3)], [px(3.5), py(4.75)]]} c={BLUE} w={2.4} />
        {['1', '10', '100', '1000'].map((t, i) => <S key={t} x={px(i)} y={174} s={10}>{t}</S>)}
        <S x={px(2)} y={py(5.6)} c={RED} b>強酸</S>
        <S x={px(3)} y={py(4.5) + 14} c={BLUE} b>弱酸</S>
      </Svg>
      <Key lines={['10 倍に薄めると：強酸は ＋{1}、弱酸は ＋{0.5}', 'いくら薄めても酸は pH 7 を{超えない}']} />
    </Card>
  );
}

export function ThKsp() {
  const beaker = (x: number, solid: boolean) => (
    <g>
      <Box x={x + 2} y={34} w={96} h={72} f={PALE} s="none" r={0} />
      <Line pts={[[x, 14], [x, 108], [x + 100, 108], [x + 100, 14]]} w={1.5} />
      {[[20, 50], [46, 70], [74, 46], [66, 82], [28, 80]].map(([dx, dy], i) => (
        <g key={i}><Ball x={x + dx!} y={dy!} r={7} f={i % 2 ? WARM : '#fff'} s={i % 2 ? RED : BLUE} /><S x={x + dx!} y={dy! + 4} s={10}>{i % 2 ? '−' : '＋'}</S></g>
      ))}
      {solid && [14, 28, 42, 56, 70, 84].map(dx => <Box key={dx} x={x + dx - 6} y={96} w={12} h={11} f={C.muted} s="none" r={2} />)}
    </g>
  );
  return (
    <Card zoom label="沈殿するかは Q と Ksp の比べっこ">
      <Svg h={152} title="イオン濃度の積と溶解度積">
        {beaker(40, false)}
        {beaker(200, true)}
        <S x={90} y={128} b>{'Q ≦ K_(sp)'}</S><S x={90} y={146}>{'{沈殿しない}'}</S>
        <S x={250} y={128} b>{'Q ＞ K_(sp)'}</S><S x={250} y={146}>{'{沈殿する}'}</S>
      </Svg>
      <Key lines={['Q は{混合した後}の濃度で計算する（体積が増えて薄まる）', '沈殿がある水溶液では [陽イオン][陰イオン]＝{K_(sp)}']} />
    </Card>
  );
}

export function ThLead() {
  return (
    <Card zoom label="鉛蓄電池の放電（電子 2 mol あたり）">
      <Svg h={196} title="鉛蓄電池の放電と質量変化">
        <Box x={50} y={70} w={240} h={84} f={PALE} s="none" r={0} />
        <Line pts={[[50, 52], [50, 154], [290, 154], [290, 52]]} w={1.5} />
        <Box x={82} y={46} w={26} h={96} f="#C9C9C9" r={2} />
        <Box x={232} y={46} w={26} h={96} f="#B08968" r={2} />
        <Line pts={[[95, 46], [95, 20], [245, 20], [245, 46]]} w={1.6} />
        <Box x={146} y={8} w={48} h={24} f="#FFF7E0" r={12} /><S x={170} y={25}>豆電球</S>
        <Arrow x1={104} y1={20} x2={140} y2={20} color={BLUE} w={2.4} />
        <S x={122} y={14} c={BLUE} b>e⁻</S>
        <S x={72} y={40} b a="end">− Pb</S><S x={268} y={40} b a="start">＋ PbO2</S>
        <S x={95} y={170} b c={RED}>{'{＋96 g}'}</S><S x={245} y={170} b c={RED}>{'{＋64 g}'}</S>
        <S x={170} y={104} b>希硫酸</S><S x={170} y={122} b c={BLUE}>{'{−160 g}'}</S>
        <S x={170} y={190} s={10}>両方の極板に PbSO4 が付く</S>
      </Svg>
      <Key lines={['H_(2)SO_(4) 2 mol が減り、H_(2)O 2 mol が増える → 濃度は{下がる}', '充電は、正極に電源の{＋}、負極に{−}をつなぐ']} />
    </Card>
  );
}

export function ThSeries() {
  const cell = (x: number, name: string, a: string, b: string) => (
    <g>
      <Box x={x} y={70} w={124} h={66} f={PALE} s="none" r={0} />
      <Line pts={[[x, 56], [x, 136], [x + 124, 136], [x + 124, 56]]} w={1.4} />
      <Box x={x + 18} y={48} w={14} h={72} f="#C9C9C9" r={2} />
      <Box x={x + 92} y={48} w={14} h={72} f="#C9C9C9" r={2} />
      <S x={x + 62} y={92} b>{name}</S>
      <S x={x + 25} y={153} s={10} c={RED}>{a}</S>
      <S x={x + 99} y={153} s={10} c={BLUE}>{b}</S>
    </g>
  );
  return (
    <Card zoom label="直列は同じ電子が全部の槽を通る">
      <Svg h={164} title="直列につないだ2つの電解槽">
        {cell(32, 'AgNO3', '陰極 Ag', '陽極 O2')}
        {cell(190, 'CuSO4', '陰極 Cu', '陽極 O2')}
        <Line pts={[[57, 48], [57, 20], [150, 20]]} /><Line pts={[[190, 20], [289, 20], [289, 48]]} />
        <Line pts={[[131, 48], [131, 36], [215, 36], [215, 48]]} />
        <Line pts={[[150, 10], [150, 30]]} w={3.4} /><Line pts={[[160, 15], [160, 25]]} w={3.4} />
        <Line pts={[[160, 20], [190, 20]]} />
        <S x={146} y={12} a="end">−</S><S x={166} y={12} a="start">＋</S>
        <Arrow x1={120} y1={20} x2={80} y2={20} color={BLUE} w={2.4} /><S x={100} y={13} c={BLUE} b>e⁻</S>
      </Svg>
      <Key lines={['n(e⁻) ＝ I×t / {96500}（t は秒）', 'e⁻ 1 mol で Ag {1}・Cu {1/2}・H_(2) {1/2}・O_(2) {1/4} mol']} />
    </Card>
  );
}

export function ThMembrane() {
  return (
    <Card zoom label="陽イオン交換膜法">
      <Svg h={186} title="食塩水の電気分解と陽イオン交換膜">
        <Box x={30} y={50} w={140} h={104} f={WARM} s="none" r={0} />
        <Box x={170} y={50} w={140} h={104} f={PALE} s="none" r={0} />
        <Line pts={[[30, 40], [30, 154], [310, 154], [310, 40]]} w={1.5} />
        <Line pts={[[170, 40], [170, 154]]} c={GREEN} w={3.4} dash />
        <Box x={56} y={36} w={14} h={100} f="#555" r={2} /><Box x={270} y={36} w={14} h={100} f="#C9C9C9" r={2} />
        <S x={63} y={28} b>陽極 ＋</S><S x={277} y={28} b>陰極 −</S>
        <S x={108} y={74} b c={RED}>{'{Cl2} ↑'}</S><S x={232} y={74} b c={BLUE}>{'{H2} ↑'}</S>
        <S x={128} y={112} b>Na⁺</S><Arrow x1={145} y1={108} x2={196} y2={108} w={3} head={9} color={GREEN} />
        <S x={228} y={130} b>OH⁻</S>
        <S x={100} y={172}>飽和 NaCl 水溶液</S><S x={240} y={172}>{'{NaOH} が濃くなる'}</S>
      </Svg>
      <Key lines={['膜は{陽イオン}だけを通す → 純度の高い NaOH が得られる']} />
    </Card>
  );
}

export function ThRefine() {
  return (
    <Card zoom label="銅の電解精錬">
      <Svg h={184} title="粗銅を陽極、純銅を陰極にした電解">
        <Box x={40} y={46} w={260} h={108} f={PALE} s="none" r={0} />
        <Line pts={[[40, 36], [40, 154], [300, 154], [300, 36]]} w={1.5} />
        <Box x={72} y={30} w={30} h={96} f="#C58B5A" r={2} /><Box x={240} y={30} w={16} h={96} f="#E2A06B" r={2} />
        <S x={87} y={22} b>陽極：粗銅</S><S x={248} y={22} b>陰極：純銅</S>
        <S x={140} y={70} b>Cu^(2+)</S><Arrow x1={162} y1={66} x2={232} y2={66} w={2.6} color={BLUE} />
        <S x={146} y={100}>Zn^(2+)・Fe^(2+)</S><S x={146} y={116} s={10}>溶けたまま残る</S>
        {[62, 78, 94, 110].map(x => <Ball key={x} x={x} y={146} r={6} f="#F2C14E" s={C.ink} />)}
        <S x={130} y={150} a="start">{'陽極泥 {Ag・Au}'}</S>
        <S x={170} y={175} s={10}>電解液：硫酸酸性の CuSO4 水溶液</S>
      </Svg>
      <Key lines={['銅よりイオン化傾向が{大きい}金属は溶けたまま、{小さい}金属は泥になる']} />
    </Card>
  );
}
