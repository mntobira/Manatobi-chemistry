/** 構造式（ベンゼン環・鎖式）の描画部品 */
import { C } from '../summaryTheme';
import { Card, Note, Svg, T } from './kit';
import { F } from './chemtext';

/** 置換基 [位置 0=上,1=右上,2=右下,3=下,4=左下,5=左上, 文字] */
export type Sub = [number, string];

const pt = (cx: number, cy: number, r: number, i: number): [number, number] => {
  const a = ((-90 + 60 * i) * Math.PI) / 180;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
};

export function Ring({ cx, cy, r = 16, subs = [], fs = 11.5, sat }: { cx: number; cy: number; r?: number; subs?: Sub[]; fs?: number; sat?: boolean }) {
  return (
    <g stroke={C.ink} strokeWidth={1.3}>
      <path d={`M${[0, 1, 2, 3, 4, 5].map(i => pt(cx, cy, r, i).join(' ')).join('L')}Z`} fill="none" />
      {!sat && [0, 2, 4].map(i => {
        const a = pt(cx, cy, r - 3.6, i), b = pt(cx, cy, r - 3.6, i + 1);
        return <line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />;
      })}
      {subs.map(([i, label]) => {
        const a = pt(cx, cy, r, i), b = pt(cx, cy, r + 7, i), t = pt(cx, cy, r + 9.5, i);
        const mid = i === 0 || i === 3;
        return (
          <g key={i}>
            <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />
            <g stroke="none">
              <T x={t[0]} y={mid ? t[1] + (i === 0 ? 0 : 8) : t[1] + 4} a={mid ? 'middle' : i < 3 ? 'start' : 'end'} s={fs}>{F(label)}</T>
            </g>
          </g>
        );
      })}
    </g>
  );
}

/** 環の上下に必要な余白 */
export const ringBox = (subs: Sub[], r = 16) => {
  const has = (i: number) => subs.some(s => s[0] === i);
  const top = has(0) ? r + 19 : subs.some(s => s[0] === 1 || s[0] === 5) ? r + 6 : r + 2;
  const bottom = has(3) ? r + 19 : subs.some(s => s[0] === 2 || s[0] === 4) ? r + 6 : r + 2;
  return { top, bottom };
};

export type Atom = [number, number, string];
/** [原子i, 原子j, 本数, 'w'=手前 'h'=奥] */
export type Bond = [number, number, number?, ('w' | 'h')?];

export function Chain({ atoms, bonds, fs = 13 }: { atoms: Atom[]; bonds: Bond[]; fs?: number }) {
  const gap = (s: string, dx: number, dy: number) => {
    if (!s) return 0;
    const w = s.replace(/[_^()]/g, '').length * fs * 0.33 + 2;
    const len = Math.hypot(dx, dy) || 1;
    return Math.min(Math.abs(dx) > 0.01 ? w / (Math.abs(dx) / len) : 99, Math.abs(dy) > 0.01 ? (fs * 0.55) / (Math.abs(dy) / len) : 99);
  };
  return (
    <g>
      {bonds.map(([i, j, n = 1, k], idx) => {
        const [ax, ay, as] = atoms[i], [bx, by, bs] = atoms[j];
        const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
        const p = [ax + ux * gap(as, dx, dy), ay + uy * gap(as, dx, dy)];
        const q = [bx - ux * gap(bs, dx, dy), by - uy * gap(bs, dx, dy)];
        if (k === 'w') return <path key={idx} d={`M${p[0]} ${p[1]}L${q[0] - uy * 4} ${q[1] + ux * 4}L${q[0] + uy * 4} ${q[1] - ux * 4}Z`} fill={C.ink} />;
        if (k === 'h') return <line key={idx} x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke={C.ink} strokeWidth={6} strokeDasharray="1.4 2.6" />;
        const off = n === 1 ? [0] : n === 2 ? [-2.4, 2.4] : [-3.6, 0, 3.6];
        return off.map(o => <line key={`${idx}${o}`} x1={p[0] - uy * o} y1={p[1] + ux * o} x2={q[0] - uy * o} y2={q[1] + ux * o} stroke={C.ink} strokeWidth={1.4} />);
      })}
      {atoms.map(([x, y, s], i) => (s ? <T key={i} x={x} y={y + fs * 0.36} s={fs}>{F(s)}</T> : null))}
    </g>
  );
}

export interface MolItem {
  name: string;
  note?: string[];
  ring?: Sub[];
  sat?: boolean;
  atoms?: Atom[];
  bonds?: Bond[];
}

/** 構造式を並べて見比べる図。atoms の座標は 1 マスの幅(340/cols)×高さ h の中で指定する */
export function Mols({ title, items, cols = 3, h = 92, notes }: { title: string; items: MolItem[]; cols?: number; h?: number; notes?: string[] }) {
  const w = 340 / cols;
  const rows = Math.ceil(items.length / cols);
  const extra = Math.max(0, ...items.map(it => it.note?.length ?? 0));
  const cell = h + 20 + extra * 13;
  return (
    <Card label={title} zoom>
      <Svg h={rows * cell} title={title} maxH="none">
        {items.map((it, i) => {
          const n = items.length - Math.floor(i / cols) * cols;
          const x = (i % cols) * w + (n < cols ? ((cols - n) * w) / 2 : 0), y = Math.floor(i / cols) * cell;
          return (
            <g key={i} transform={`translate(${x} ${y})`}>
              <rect x={2} y={2} width={w - 4} height={cell - 4} rx={8} fill="#fff" stroke={C.line} />
              {it.ring && <Ring cx={w / 2} cy={h / 2 + 2} r={cols > 3 ? 14 : 17} subs={it.ring} sat={it.sat} />}
              {it.atoms && <Chain atoms={it.atoms} bonds={it.bonds ?? []} />}
              <T x={w / 2} y={h + 12} s={12} b>{F(it.name)}</T>
              {it.note?.map((l, k) => <T key={k} x={w / 2} y={h + 26 + k * 13} s={10.5} color={C.navy}>{F(l)}</T>)}
            </g>
          );
        })}
      </Svg>
      {notes && <Note lines={notes.map(F)} />}
    </Card>
  );
}
