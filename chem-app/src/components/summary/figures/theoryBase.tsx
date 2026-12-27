/** 理論化学の図で共通して使う線・枠・軸（registry には登録しない） */
import { C } from '../summaryTheme';
import { chem } from './flow';
import { Note, T } from './kit';

export const BLUE = '#1D4E89';
export const RED = '#C2410C';
export const GREEN = '#2F6F4E';
export const PALE = '#DCE9F5';
export const WARM = '#FBE3CF';

export type Pt = [number, number];
const toPath = (pts: Pt[]) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');
export const curve = (f: (x: number) => number, a: number, b: number, n = 48): Pt[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const x = a + ((b - a) * i) / n;
    return [x, f(x)];
  });
export const Line = ({ pts, c = C.ink, w = 1.8, dash }: { pts: Pt[]; c?: string; w?: number; dash?: boolean }) => (
  <path d={toPath(pts)} fill="none" stroke={c} strokeWidth={w} strokeDasharray={dash ? '4 3' : undefined} />
);
export const Box = ({ x, y, w, h, f = '#fff', s = C.ink, r = 4 }: { x: number; y: number; w: number; h: number; f?: string; s?: string; r?: number }) => (
  <rect x={x} y={y} width={w} height={h} rx={r} fill={f} stroke={s} strokeWidth={1.2} />
);
export const Ball = ({ x, y, r, f = PALE, s = BLUE }: { x: number; y: number; r: number; f?: string; s?: string }) => (
  <circle cx={x} cy={y} r={r} fill={f} stroke={s} strokeWidth={1.2} />
);
export function S({ x, y, children, s = 11, a, b, c, halo }: {
  x: number; y: number; children: string; s?: number; a?: 'start' | 'middle' | 'end'; b?: boolean; c?: string; halo?: boolean;
}) {
  return <T x={x} y={y} s={s} a={a} b={b} color={c} halo={halo}>{chem(children)}</T>;
}
export const Axes = ({ x, y, w, h, xl, yl }: { x: number; y: number; w: number; h: number; xl: string; yl: string }) => (
  <g>
    <Line pts={[[x, y], [x, y + h], [x + w, y + h]]} w={1.2} />
    <S x={x + w} y={y + h + 14} a="end" s={10}>{xl}</S>
    <S x={x - 4} y={y - 5} a="start" s={10}>{yl}</S>
  </g>
);
export const Key = ({ lines }: { lines: string[] }) => <Note tone="point" lines={lines.map(chem)} />;
