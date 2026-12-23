/** 芳香族化合物と分離・構造決定の図 */
import { C } from '../summaryTheme';
import { Arrow, Card, Svg, T } from './kit';
import { RMap, Splits, Steps } from './diagram';
import { Chain, Mols, Ring, type Sub } from './mol';
import { F } from './chemtext';

export function BenzeneMap() {
  return (
    <RMap
      title="ベンゼンの置換反応（上）と付加反応（下）"
      h={304}
      nodes={[
        { id: 'cl', x: 52, y: 4, w: 100, t: 'クロロベンゼン', ring: [[0, 'Cl']] },
        { id: 'no', x: 170, y: 4, w: 104, t: 'ニトロベンゼン', ring: [[0, 'NO2']] },
        { id: 'so', x: 282, y: 4, w: 114, t: 'ベンゼンスルホン酸', ring: [[0, 'SO3H']] },
        { id: 'c', x: 170, y: 144, w: 104, t: 'ベンゼン', ring: [], tone: 'core' },
        { id: 'h', x: 78, y: 262, w: 130, t: 'C6H12', s: ['シクロヘキサン'] },
        { id: 'x', x: 252, y: 262, w: 172, t: 'C6H6Cl6', s: ['ヘキサクロロシクロヘキサン'] },
      ]}
      edges={[
        { a: 'c', b: 'cl', l: ['＋Cl2', '（{Fe}）'], at: [96, 116, 'end'] },
        { a: 'c', b: 'no', ax: 170, l: ['{濃硝酸}', '{濃硫酸}'], at: [175, 108, 'start'] },
        { a: 'c', b: 'so', l: ['{濃硫酸}', '加熱'], at: [244, 116, 'start'] },
        { a: 'c', b: 'h', l: ['＋3H2', '（Ni・高圧）'], at: [108, 228, 'end'] },
        { a: 'c', b: 'x', l: ['＋3Cl2', '{紫外線}'], at: [232, 228, 'start'] },
      ]}
    />
  );
}

const Col = ({ x, y, subs, name, note }: { x: number; y: number; subs: Sub[]; name: string; note?: string }) => (
  <g>
    <Ring cx={x} cy={y} r={15} subs={subs} />
    <T x={x} y={y + 50} s={12} b>{name}</T>
    {note && <T x={x} y={y + 65} s={10.5} color={C.navy}>{note}</T>}
  </g>
);

export function XyleneOxidation() {
  return (
    <Card label="キシレンの側鎖を酸化する（上 → 下）" zoom>
      <Svg h={222} title="キシレンを酸化するとジカルボン酸になる" maxH="none">
        <Col x={57} y={38} subs={[[0, 'CH_(3)'], [1, 'CH_(3)']]} name="o-キシレン" />
        <Col x={170} y={38} subs={[[0, 'CH_(3)'], [2, 'CH_(3)']]} name="m-キシレン" />
        <Col x={283} y={38} subs={[[0, 'CH_(3)'], [3, 'CH_(3)']]} name="p-キシレン" />
        {[57, 170, 283].map(x => <Arrow key={x} x1={x} y1={93} x2={x} y2={112} />)}
        <T x={113} y={107} s={11} color={C.navy}>{'KMnO_(4)'}</T>
        <Col x={57} y={150} subs={[[0, 'COOH'], [1, 'COOH']]} name="{フタル酸}" note="加熱で無水物に" />
        <Col x={170} y={150} subs={[[0, 'COOH'], [2, 'COOH']]} name="イソフタル酸" />
        <Col x={283} y={150} subs={[[0, 'COOH'], [3, 'COOH']]} name="{テレフタル酸}" note="PETの原料" />
      </Svg>
    </Card>
  );
}

export function PhenolCompare() {
  return (
    <Mols
      title="−OH が環に直接つくかどうか"
      items={[
        { name: 'フェノール', note: ['{フェノール類}'], ring: [[0, 'OH']] },
        { name: 'o-クレゾール', note: ['{フェノール類}'], ring: [[0, 'OH'], [1, 'CH3']] },
        { name: 'ベンジルアルコール', note: ['{アルコール}'], ring: [[0, 'CH2OH']] },
      ]}
    />
  );
}

export function CumeneProcess() {
  return (
    <Steps
      title="クメン法"
      items={[
        { t: 'ベンゼン', s: 'C6H6' },
        { via: '＋プロペン', how: '（酸触媒）' },
        { t: '{クメン}', s: 'C6H5CH(CH3)2' },
        { via: 'O2 で酸化' },
        { t: 'クメンヒドロペルオキシド', s: 'C6H5C(CH3)2OOH' },
        { via: '希硫酸で分解' },
        { t: '{フェノール} ＋ {アセトン}', s: 'C6H5OH　CH3COCH3', end: true },
      ]}
    />
  );
}

export function KolbeSchmitt() {
  return (
    <Steps
      title="サリチル酸の合成（コルベ・シュミット法）"
      items={[
        { t: 'ナトリウムフェノキシド', s: 'C6H5ONa' },
        { via: '＋CO2', how: '{高温・高圧}' },
        { t: 'サリチル酸ナトリウム', s: 'C6H4(OH)COONa' },
        { via: '希硫酸を加える' },
        { t: '{サリチル酸}', s: 'C6H4(OH)COOH', end: true },
      ]}
    />
  );
}

export function SalicylicMap() {
  return (
    <RMap
      title="サリチル酸の2つのエステル"
      h={258}
      nodes={[
        { id: 's', x: 170, y: 4, w: 150, t: 'サリチル酸', ring: [[0, 'COOH'], [1, 'OH']], tone: 'core' },
        { id: 'm', x: 86, y: 162, w: 158, t: 'サリチル酸メチル', s: ['外用の消炎鎮痛薬'], ring: [[0, 'COOCH3'], [1, 'OH']] },
        { id: 'a', x: 256, y: 162, w: 158, t: 'アセチルサリチル酸', s: ['解熱鎮痛薬'], ring: [[0, 'COOH'], [1, 'OCOCH3']] },
      ]}
      edges={[
        { a: 's', b: 'm', l: ['＋CH3OH', '（濃H2SO4）', '{エステル化}'], at: [100, 98, 'end'] },
        { a: 's', b: 'a', l: ['＋{無水酢酸}', '{アセチル化}'], at: [238, 108, 'start'] },
      ]}
    />
  );
}

export function AnilineSynthesis() {
  return (
    <Steps
      title="ニトロベンゼンからアニリンをつくる"
      items={[
        { t: 'ニトロベンゼン', s: 'C6H5NO2' },
        { via: '{Sn}（または Fe）＋濃塩酸', how: 'で還元' },
        { t: 'アニリン塩酸塩', s: 'C6H5NH3Cl（水に溶けている）' },
        { via: '{NaOH} 水溶液', how: 'を加える' },
        { t: '{アニリン}', s: 'C6H5NH2（油状で遊離）', end: true },
      ]}
    />
  );
}

export function AzoCoupling() {
  return (
    <RMap
      title="ジアゾ化からアゾ染料まで"
      h={244}
      nodes={[
        { id: 'an', x: 62, y: 4, w: 112, t: 'アニリン', ring: [[0, 'NH2']] },
        { id: 'dz', x: 253, y: 4, w: 170, t: '塩化ベンゼンジアゾニウム', ring: [[0, 'N2Cl']] },
        { id: 'ph', x: 62, y: 150, w: 112, t: 'フェノール', s: ['{N2}も発生'], ring: [[0, 'OH']] },
        { id: 'azo', x: 253, y: 170, w: 170, t: 'p-ヒドロキシアゾベンゼン', s: ['{橙赤色}の染料'], tone: 'core' },
      ]}
      edges={[
        { a: 'an', b: 'dz', ay: 44, l: ['NaNO2', 'HCl', '', '{0〜5℃}'], at: [143, 22] },
        { a: 'dz', b: 'azo', ax: 253, l: ['＋C6H5ONa', '{カップリング}'], at: [258, 120, 'start'] },
        { a: 'dz', b: 'ph', l: ['温めると', '分解'], at: [128, 108, 'end'] },
      ]}
    />
  );
}

export function AzoDye() {
  return (
    <Card label="p-ヒドロキシアゾベンゼンの構造" zoom>
      <Svg h={88} title="2つのベンゼン環がアゾ基でつながる" maxH="none">
        <rect x={116} y={20} width={68} height={32} rx={8} fill="#FDE7C2" />
        <g transform="rotate(30 76 36)"><Ring cx={76} cy={36} r={20} /></g>
        <g transform="rotate(30 224 36)"><Ring cx={224} cy={36} r={20} /></g>
        <Chain
          atoms={[[96, 36, ''], [130, 36, 'N'], [170, 36, 'N'], [204, 36, ''], [244, 36, ''], [274, 36, 'OH']]}
          bonds={[[0, 1], [1, 2, 2], [2, 3], [4, 5]]}
        />
        <T x={150} y={78} s={11.5} color={C.navy} b>{F('{アゾ基} −N=N−')}</T>
      </Svg>
    </Card>
  );
}

export function Isomers7() {
  return (
    <Mols
      title="C₇H₈O の芳香族化合物（5種）"
      items={[
        { name: 'o-クレゾール', ring: [[0, 'CH3'], [1, 'OH']] },
        { name: 'm-クレゾール', ring: [[0, 'CH3'], [2, 'OH']] },
        { name: 'p-クレゾール', ring: [[0, 'CH3'], [3, 'OH']] },
        { name: 'ベンジルアルコール', ring: [[0, 'CH2OH']] },
        { name: 'アニソール', ring: [[0, 'OCH3']] },
      ]}
    />
  );
}

export function XyleneSites() {
  return (
    <Mols
      title="同じ番号の H は、置換すると同じ化合物になる"
      items={[
        { name: 'o-キシレン', note: ['{2}種'], ring: [[0, 'CH3'], [1, 'CH3'], [2, '①'], [3, '②'], [4, '②'], [5, '①']] },
        { name: 'm-キシレン', note: ['{3}種'], ring: [[0, 'CH3'], [2, 'CH3'], [1, '①'], [3, '②'], [4, '③'], [5, '②']] },
        { name: 'p-キシレン', note: ['{1}種'], ring: [[0, 'CH3'], [3, 'CH3'], [1, '①'], [2, '①'], [4, '①'], [5, '①']] },
      ]}
    />
  );
}

export function Extraction() {
  return (
    <Splits
      title="4種類の混合物を分ける"
      start={{ t: 'エーテル溶液', s: 'アニリン・安息香酸・フェノール・ニトロベンゼン' }}
      branches={[
        { op: '① {塩酸}を加えて振る', box: { t: '水層：アニリン塩酸塩', s: 'C6H5NH3Cl' }, more: ['NaOH を加えるとアニリンが遊離'] },
        { op: '② {NaHCO3} 水溶液を加えて振る', box: { t: '水層：安息香酸ナトリウム', s: 'C6H5COONa' }, more: ['塩酸を加えると安息香酸が析出'] },
        { op: '③ {NaOH} 水溶液を加えて振る', box: { t: '水層：ナトリウムフェノキシド', s: 'C6H5ONa' }, more: ['CO2 を通じるとフェノールが遊離'] },
      ]}
      rest={{ label: '残ったエーテル層', t: '{ニトロベンゼン}', s: '中性の物質' }}
    />
  );
}

export function Painkillers() {
  return (
    <Mols
      title="解熱鎮痛薬の構造"
      items={[
        { name: 'アセトアニリド', note: ['アミド'], ring: [[0, 'NHCOCH3']] },
        { name: 'アセトアミノフェン', note: ['アミド＋{−OH}'], ring: [[0, 'NHCOCH3'], [3, 'OH']] },
        { name: 'アセチルサリチル酸', note: ['エステル＋{−COOH}'], ring: [[0, 'OCOCH3'], [1, 'COOH']] },
      ]}
    />
  );
}

export function StructureSteps() {
  return (
    <Steps
      title="構造決定の流れ"
      items={[
        { t: '分子式', s: '元素分析と分子量から' },
        { via: '不飽和度 U を出す' },
        { t: '骨格の候補', s: '二重結合・環・{ベンゼン環}' },
        { via: '試薬との反応を調べる' },
        { t: '{官能基}が決まる' },
        { via: '酸化・加水分解の生成物を調べる', how: '（炭素数を数える）' },
        { t: '{構造式}が決まる', s: '最後に条件をすべて満たすか確かめる', end: true },
      ]}
    />
  );
}

export function ImideSteps() {
  return (
    <Steps
      title="無水フタル酸と第一級アミン"
      items={[
        { t: '無水フタル酸 ＋ R−NH2' },
        { via: '環が開く', how: '（水は出ない）' },
        { t: 'C6H4(COOH)CONHR', s: '{アミド}と −COOH が隣り合う' },
        { via: '加熱する', out: 'H2O がとれる' },
        { t: 'C6H4(CO)2NR', s: '環状の{イミド}', end: true },
      ]}
    />
  );
}
