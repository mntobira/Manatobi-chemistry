/** 酸素を含む脂肪族化合物の図 */
import { C } from '../summaryTheme';
import { Card, Lead, Note, Svg, T } from './kit';
import { RMap } from './diagram';
import { Chain, Mols, type Atom, type Bond } from './mol';

export function AlcoholClasses() {
  const bonds: Bond[] = [[0, 1], [0, 2], [0, 3], [0, 4]];
  const at = (l: string, t: string, b: string): Atom[] => [[52, 46, 'C'], [18, 46, l], [52, 14, t], [52, 78, b], [90, 46, 'OH']];
  return (
    <Mols
      title="第一級・第二級・第三級アルコール"
      cols={3}
      items={[
        { name: '第一級', note: ['炭素が{1}個'], atoms: at('R', 'H', 'H'), bonds },
        { name: '第二級', note: ['炭素が{2}個'], atoms: at('R', 'R′', 'H'), bonds },
        { name: '第三級', note: ['炭素が{3}個'], atoms: at('R', 'R′', 'R″'), bonds },
      ]}
      notes={['数えるのは、−OH がついた C に直接つながる炭素。メタノールは第一級に分類する']}
    />
  );
}

export function AlcoholOxidation() {
  return (
    <RMap
      title="酸化のされ方は級数で決まる"
      h={196}
      nodes={[
        { id: 'a', x: 48, y: 4, w: 88, t: '第一級', s: ['RCH2OH'], tone: 'core' },
        { id: 'b', x: 172, y: 4, w: 96, t: 'アルデヒド', s: ['RCHO'] },
        { id: 'c', x: 292, y: 4, w: 92, t: 'カルボン酸', s: ['RCOOH'] },
        { id: 'd', x: 48, y: 78, w: 88, t: '第二級', s: ['R2CHOH'], tone: 'core' },
        { id: 'e', x: 172, y: 78, w: 96, t: 'ケトン', s: ['R2C=O'] },
        { id: 'f', x: 48, y: 152, w: 88, t: '第三級', s: ['R3COH'], tone: 'core' },
        { id: 'g', x: 172, y: 152, w: 96, t: '変化しにくい', tone: 'gas' },
      ]}
      edges={[
        { a: 'a', b: 'b', ay: 23, l: '酸化', at: [108, 17] },
        { a: 'b', b: 'c', ay: 23, l: '酸化', at: [233, 17] },
        { a: 'd', b: 'e', ay: 97, l: '酸化', at: [108, 91] },
        { a: 'f', b: 'g', ay: 165, l: '✕', at: [108, 160], dash: true },
      ]}
      notes={['逆向き（{還元}）では、アルデヒドは第一級、ケトンは第二級アルコールになる']}
    />
  );
}

export function EthanolMap() {
  return (
    <RMap
      title="エタノールを中心にした反応"
      h={262}
      nodes={[
        { id: 'na', x: 54, y: 4, w: 104, t: 'C2H5ONa', s: ['{H2}も発生'] },
        { id: 'ether', x: 170, y: 4, w: 108, t: 'C2H5OC2H5', s: ['ジエチルエーテル'] },
        { id: 'ene', x: 288, y: 4, w: 96, t: 'CH2=CH2', s: ['エチレン'] },
        { id: 'c', x: 170, y: 116, w: 130, t: 'C2H5OH', s: ['エタノール'], tone: 'core' },
        { id: 'es', x: 56, y: 220, w: 108, t: 'CH3COOC2H5', s: ['酢酸エチル'] },
        { id: 'al', x: 170, y: 220, w: 104, t: 'CH3CHO', s: ['アセトアルデヒド'] },
        { id: 'ac', x: 290, y: 220, w: 92, t: 'CH3COOH', s: ['酢酸'] },
      ]}
      edges={[
        { a: 'c', b: 'na', l: '＋{Na}', at: [112, 92, 'end'] },
        { a: 'c', b: 'ether', ax: 170, l: ['濃H2SO4', '{130〜140℃}'], at: [175, 66, 'start'] },
        { a: 'c', b: 'ene', l: ['濃H2SO4', '{160〜170℃}'], at: [247, 92, 'start'] },
        { a: 'c', b: 'es', l: ['＋CH3COOH', '（濃H2SO4）'], at: [108, 180, 'end'] },
        { a: 'c', b: 'al', ax: 170, l: '酸化', at: [175, 190, 'start'] },
        { a: 'al', b: 'ac', ay: 239, l: '酸化', at: [232, 233] },
      ]}
    />
  );
}

const Tube = ({ x }: { x: number }) => <path d={`M${x - 16} 22v96a16 16 0 0 0 32 0v-96`} fill="none" stroke={C.ink} strokeWidth={1.6} />;

export function AldehydeTests() {
  return (
    <Card label="銀鏡反応とフェーリング液の還元" zoom>
      <Svg h={196} title="銀鏡反応とフェーリング液の実験" maxH="none">
        {[12, 182].map(x => (
          <g key={x}>
            <rect x={x + 8} y={72} width={128} height={70} fill="#E3F0FA" />
            <path d={`M${x + 8} 62v80h128v-80`} fill="none" stroke={C.ink} strokeWidth={1.6} />
          </g>
        ))}
        {/* 銀鏡：試験管の内側が銀色 */}
        <path d="M70 58v60a16 16 0 0 0 32 0v-60z" fill="#C9CDD3" />
        <path d="M76 66v50" stroke="#fff" strokeWidth={4} />
        <Tube x={86} />
        {/* フェーリング：赤色沈殿 */}
        <path d="M240 58v60a16 16 0 0 0 32 0v-60z" fill="#CFE0F7" />
        <path d="M240 108v10a16 16 0 0 0 32 0v-10q-16 6-32 0z" fill="#B4432F" />
        <Tube x={256} />
        <Lead x1={100} y1={76} x2={118} y2={50} />
        <T x={104} y={44} a="start" s={12} b>{'{銀}が付着'}</T>
        <Lead x1={270} y1={116} x2={290} y2={50} />
        <T x={266} y={44} a="start" s={12} b>{'{赤色}沈殿'}</T>
        <T x={84} y={160} s={12.5} b>銀鏡反応</T>
        <T x={84} y={176} s={11}>アンモニア性硝酸銀</T>
        <T x={84} y={190} s={11}>温水で温める</T>
        <T x={254} y={160} s={12.5} b>フェーリング液</T>
        <T x={254} y={176} s={11}>加えて加熱</T>
        <T x={254} y={190} s={11}>{'沈殿は Cu_(2)O'}</T>
      </Svg>
    </Card>
  );
}

export function IodoformParts() {
  const bonds = (top: number): Bond[] => [[0, 1], [1, 2], [1, 3, top]];
  const at = (mid: string, top: string): Atom[] => [[36, 52, 'H3C'], [84, 52, mid], [132, 52, 'R'], [84, 16, top]];
  return (
    <Mols
      title="ヨードホルム反応を示す部分構造"
      cols={2}
      items={[
        { name: 'アセチル基 CH3CO−', atoms: at('C', 'O'), bonds: bonds(2) },
        { name: 'CH3CH(OH)−', atoms: at('CH', 'OH'), bonds: bonds(1) },
      ]}
      notes={['R は{H か炭化水素基}。R の位置が −OH や −OR の酢酸・エステルは{陰性}']}
    />
  );
}

export function MaleicFumaric() {
  const bonds: Bond[] = [[0, 1, 2], [0, 2], [0, 3], [1, 4], [1, 5]];
  const mol = (a: string, b: string, c: string, d: string): Atom[] => [
    [66, 46, 'C'], [104, 46, 'C'], [34, 18, a], [34, 74, b], [136, 18, c], [136, 74, d],
  ];
  return (
    <Mols
      title="シス形のマレイン酸、トランス形のフマル酸"
      cols={2}
      items={[
        { name: '{マレイン酸}', note: ['−COOH が同じ側'], atoms: mol('HOOC', 'H', 'COOH', 'H'), bonds },
        { name: '{フマル酸}', note: ['−COOH が反対側'], atoms: mol('HOOC', 'H', 'H', 'COOH'), bonds },
      ]}
    />
  );
}

export function AceticDimer() {
  const atoms: Atom[] = [
    [66, 42, 'H3C'], [108, 42, 'C'], [138, 18, 'O'], [138, 66, 'O'], [168, 66, 'H'],
    [274, 42, 'CH3'], [232, 42, 'C'], [202, 66, 'O'], [202, 18, 'O'], [172, 18, 'H'],
  ];
  const bonds: Bond[] = [[0, 1], [1, 2, 2], [1, 3], [3, 4], [5, 6], [6, 7, 2], [6, 8], [8, 9]];
  return (
    <Card label="酢酸は水素結合で2分子がつながる（二量体）" zoom>
      <Svg h={100} title="酢酸の二量体" maxH="none">
        <Chain atoms={atoms} bonds={bonds} />
        <line x1={146} y1={18} x2={164} y2={18} stroke={C.rose} strokeWidth={2} strokeDasharray="3 3" />
        <line x1={176} y1={66} x2={194} y2={66} stroke={C.rose} strokeWidth={2} strokeDasharray="3 3" />
        <T x={170} y={94} s={11.5} color={C.rose} b>点線が水素結合</T>
      </Svg>
      <Note lines={['ベンゼン中などでは二量体になるため、見かけの分子量は約{120}（酢酸は 60）']} />
    </Card>
  );
}

export function EsterCycle() {
  return (
    <RMap
      title="エステルをつくる・こわす"
      h={150}
      nodes={[
        { id: 'a', x: 66, y: 10, w: 128, t: '酸＋アルコール', s: ['RCOOH　R′OH'] },
        { id: 'b', x: 274, y: 10, w: 128, t: 'エステル＋水', s: ['RCOOR′　H2O'], tone: 'core' },
        { id: 's', x: 274, y: 104, w: 128, t: '塩＋アルコール', s: ['RCOONa　R′OH'], tone: 'fill' },
      ]}
      edges={[
        { a: 'a', b: 'b', ay: 21, l: '{エステル化}', at: [170, 15] },
        { a: 'b', b: 'a', ay: 38, l: '加水分解', at: [170, 53] },
        { a: 'b', b: 's', ax: 274, l: ['＋NaOH', '{けん化}（不可逆）'], at: [268, 72, 'end'] },
      ]}
    />
  );
}

export function FatStructure() {
  const ys = [30, 72, 114];
  const atoms: Atom[] = ys.flatMap((y, i): Atom[] => [
    [78, y, i === 1 ? 'CH' : 'CH2'], [122, y, 'O'], [164, y, 'C'], [214, y, `R^(${i + 1})`], [164, y - 21, 'O'],
  ]);
  const bonds: Bond[] = ys.flatMap((_, i): Bond[] => [[5 * i, 5 * i + 1], [5 * i + 1, 5 * i + 2], [5 * i + 2, 5 * i + 3], [5 * i + 2, 5 * i + 4, 2]]);
  bonds.push([0, 5], [5, 10]);
  return (
    <Card label="油脂（グリセリンのトリエステル）の構造" zoom>
      <Svg h={152} title="油脂の構造式" maxH="none">
        <rect x={56} y={16} width={46} height={112} rx={8} fill="#E3F0FA" />
        <rect x={148} y={0} width={88} height={128} rx={8} fill="#FDF0D5" />
        <Chain atoms={atoms} bonds={bonds} />
        <T x={79} y={146} s={11.5} b>グリセリン部分</T>
        <T x={194} y={146} s={11.5} b>脂肪酸部分</T>
        <T x={250} y={70} a="start" s={11} color={C.navy}>{'{エステル結合}'}</T>
        <T x={250} y={86} a="start" s={11} color={C.navy}>が3つ</T>
      </Svg>
      <Note lines={['油脂 1 mol を完全にけん化するには NaOH が{3} mol 必要']} center />
    </Card>
  );
}

export function Micelle() {
  const n = 14, cx = 250, cy = 76, r = 56;
  return (
    <Card label="セッケン分子とミセル" zoom>
      <Svg h={160} title="セッケンが油を包みこむ様子" maxH="none">
        {/* 1分子の模式図 */}
        <path d="M14 60l10-9 10 9 10-9 10 9 10-9 10 9 10-9 10 9" fill="none" stroke="#B7791F" strokeWidth={3} strokeLinejoin="round" />
        <circle cx={101} cy={56} r={10} fill="#6BA7DD" stroke={C.ink} />
        <T x={48} y={38} s={11.5} b>{'{疎水基}'}</T>
        <T x={48} y={82} s={10.5}>炭化水素基</T>
        <T x={108} y={38} s={11.5} b>{'{親水基}'}</T>
        <T x={108} y={82} s={10.5}>{'−COO^(−)'}</T>
        {/* ミセル */}
        <circle cx={cx} cy={cy} r={26} fill="#F6D58C" />
        {Array.from({ length: n }, (_, i) => {
          const a = (i / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
          return (
            <g key={i}>
              <line x1={cx + 20 * c} y1={cy + 20 * s} x2={cx + (r - 6) * c} y2={cy + (r - 6) * s} stroke="#B7791F" strokeWidth={2.4} />
              <circle cx={cx + r * c} cy={cy + r * s} r={7} fill="#6BA7DD" stroke={C.ink} strokeWidth={0.8} />
            </g>
          );
        })}
        <T x={cx} y={cy + 4} s={11.5} b>油汚れ</T>
        <T x={250} y={153} s={12} b>{'{ミセル}'}</T>
        <T x={96} y={124} s={11.5}>疎水基を内側（油の側）に、</T>
        <T x={96} y={141} s={11.5}>親水基を外側（水の側）に向ける</T>
      </Svg>
    </Card>
  );
}
