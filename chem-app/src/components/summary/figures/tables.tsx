/**
 * 空白や細い列で組まれていた docx の表を、スマホの幅で列がそろう形に組み直したもの（言葉はプリントのまま）。
 */
import type { CSSProperties } from 'react';
import { C, JP_WRAP } from '../summaryTheme';
import { F } from './flow';
import { Card, useTextPx } from './kit';

function Cells({ cells, style }: { cells: readonly string[]; style?: CSSProperties }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 4, ...style }}>
      {cells.map((s, i) => (
        <div key={i} style={{ ...JP_WRAP, textAlign: 'center', lineHeight: 1.5, padding: '4px 3px', border: `1px solid ${C.line}`, borderRadius: 8, whiteSpace: 'pre-line' }}><F s={s} /></div>
      ))}
    </div>
  );
}

function Rows({ head, rows }: { head?: readonly string[]; rows: readonly (readonly [string, readonly string[], boolean?])[] }) {
  const px = useTextPx();
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 7, fontSize: px - 0.5, color: C.ink }}>
      {head && <Cells cells={head} style={{ fontWeight: 800, fontSize: px + 0.5 }} />}
      {rows.map(([label, cells, strike]) => (
        <div key={label}>
          <div style={{ ...JP_WRAP, fontWeight: 700, color: C.navy, borderLeft: `4px solid ${C.navy}`, paddingLeft: 6, lineHeight: 1.4, marginBottom: 3 }}><F s={label} /></div>
          <Cells cells={cells} style={strike ? { textDecoration: 'line-through' } : undefined} />
        </div>
      ))}
    </div>
  );
}

export const CoefTable = () => (
  <Card>
    <Rows
      rows={[
        ['化学反応式', ['N2', '＋　3H2', '→　2NH3']],
        ['物質名', ['窒素', '水素', 'アンモニア']],
        ['反応式の係数', ['1', '3', '2']],
        ['反応のモデル分子の数', ['N2　1分子', 'H2　3分子', 'NH3　2分子']],
        ['物質量（粒子の数）', ['N2　1mol', 'H2　3mol', 'NH3　2mol']],
        ['気体の体積（同温・同圧）※右は標準状態時を表す', ['N2　1mol\n分の体積\n22．4L×1', 'H2　1mol\n分の体積\n22．4L×3', 'NH3　1mol\n分の体積\n22．4L×2']],
        ['質量', ['N2　28g', 'H2　2g', 'NH3　34g'], true],
      ]}
    />
  </Card>
);

export const StateTable = () => (
  <Card>
    <Rows
      head={['固体', '液体', '気体']}
      rows={[
        ['粒子間の引力', ['粒子間の距離が小さく、引力が働く', '粒子間の距離が小さく、引力が働く', '粒子間の距離が大きく、引力はほとんど働かない']],
        ['粒子の熱運動', ['熱運動が小さく、ほぼ一定の位置にとどまってその場でわずかに{振動}する', '熱運動が大きく、自由に動き回る', '{激しく熱運動する}ため、自由に飛び回る']],
        ['形', ['ほぼ一定', '自由に変わる', '自由に変わる']],
        ['体積', ['ほぼ一定', 'ほぼ一定', '非常に大きく、温度や圧力によって変化する']],
      ]}
    />
  </Card>
);
