import { C } from '../summaryTheme';
import { Arrow, Card, Note, Svg, T } from './kit';
import { Atom, Bohr } from './atoms';

export function IonFormation() {
  return (
    <Card zoom>
      <Svg h={112} title="ナトリウム原子が電子を捨てて陽イオンになる">
        <Bohr cx={74} cy={56} shells={[2, 8, 1]} r0={14} dr={12} nucleus="Na" />
        <Arrow x1={130} y1={56} x2={208} y2={56} w={3} head={10} />
        <T x={170} y={46} s={11} b>電子を1個捨てる</T>
        <Bohr cx={262} cy={56} shells={[2, 8]} r0={14} dr={12} nucleus="Na^(+)" />
      </Svg>
      <Svg h={112} title="塩素原子が電子を受け取って陰イオンになる">
        <Bohr cx={74} cy={56} shells={[2, 8, 7]} r0={14} dr={12} nucleus="Cl" />
        <Arrow x1={130} y1={56} x2={208} y2={56} w={3} head={10} />
        <T x={170} y={46} s={11} b>電子を1個受け取る</T>
        <Bohr cx={262} cy={56} shells={[2, 8, 8]} r0={14} dr={12} nucleus="Cl^(-)" />
      </Svg>
    </Card>
  );
}

export function NeIons() {
  const ions: [string, number][] = [['O^(2―)', 8], ['F^(―)', 9], ['Na^(+)', 11], ['Mg^(2+)', 12], ['Al^(3+)', 13]];
  const px = (i: number) => 36 + i * 67;
  const row = (y: number, label: string, from: string, to: string, color: string) => (
    <g>
      <T x={170} y={y - 7} s={12} b>{label}</T>
      <Arrow x1={40} y1={y} x2={300} y2={y} color={color} w={4} head={11} />
      <T x={20} y={y + 4} s={13} b>{from}</T>
      <T x={322} y={y + 4} s={13} b>{to}</T>
    </g>
  );
  return (
    <Card zoom>
      <Svg h={196} title="Ne型の電子配置をもつイオンの大きさ">
        {ions.map(([s, z], i) => (
          <g key={s}>
            <Bohr cx={px(i)} cy={38} shells={[2, 8]} r0={11} dr={14 - i * 1.2} nucleus={`＋${z}`} dot={2} />
            <T x={px(i)} y={82} s={13} b>{s}</T>
          </g>
        ))}
        {row(112, '陽子の数（原子核の正の電荷）', '少', '多', C.navy)}
        {row(146, '原子核が電子を引きつける力', '弱', '強', '#E0567A')}
        {row(180, 'イオン半径', '大', '小', '#059669')}
      </Svg>
    </Card>
  );
}

const EL = ['水素', 'ヘリウム', 'リチウム', 'ベリリウム', 'ホウ素', '炭素', '窒素', '酸素', 'フッ素', 'ネオン', 'ナトリウム', 'マグネシウム', 'アルミニウム', 'ケイ素', 'リン', '硫黄', '塩素', 'アルゴン', 'カリウム', 'カルシウム'];
const SY = ['H', 'He', 'Li', 'Be', 'B', 'C', 'N', 'O', 'F', 'Ne', 'Na', 'Mg', 'Al', 'Si', 'P', 'S', 'Cl', 'Ar', 'K', 'Ca'];
const shellsOf = (z: number) => (z <= 2 ? [z] : z <= 10 ? [2, z - 2] : z <= 18 ? [2, 8, z - 10] : [2, 8, 8, z - 18]);

function Cell({ z }: { z: number }) {
  const outer = z === 2 ? 2 : shellsOf(z)[shellsOf(z).length - 1];
  const at = (k: number) => (z === 2 ? (k === 0 ? 2 : 0) : (outer > k ? 1 : 0) + (outer > k + 4 ? 1 : 0)) as 0 | 1 | 2;
  return (
    <div style={{ border: `1px solid ${C.line}`, borderRadius: 8, minWidth: 0 }}>
      <Svg w={68} h={136} maxW={120} title={EL[z - 1]}>
        <T x={4} y={12} a="start" s={10} color={C.muted}>{String(z)}</T>
        <Bohr cx={34} cy={46} shells={shellsOf(z)} r0={10} dr={7.5} dot={1.9} />
        <Atom s={SY[z - 1]} x={34} y={100} size={18} spread={SY[z - 1].length > 1 ? 0.9 : 0.68} t={at(0)} r={at(1)} b={at(2)} l={at(3)} />
        <T x={34} y={130} s={EL[z - 1].length > 5 ? 9.5 : 11} b>{EL[z - 1]}</T>
      </Svg>
    </div>
  );
}
function ElectronCards({ a, b }: { a: number; b: number }) {
  return (
    <Card label={`原子番号 ${a}〜${b}`} zoom>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: 3 }}>
        {Array.from({ length: b - a + 1 }, (_, i) => <Cell key={i} z={a + i} />)}
      </div>
    </Card>
  );
}
export const ElectronTable1 = () => <ElectronCards a={1} b={10} />;
export const ElectronTable2 = () => (
  <>
    <ElectronCards a={11} b={20} />
    <Note center tone="point" lines={['{最外殻電子}の数は族の{一桁目}に{一致}{する}', '＝{価電子}は{希ガス}を除いて、族の{一桁目}と{一致}{する}']} />
  </>
);
