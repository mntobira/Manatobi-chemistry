/** スマホの幅で読めるように組んだ、反応系統図と工程フロー */
import type { CSSProperties, ReactNode } from 'react';
import { C, JP_WRAP } from '../summaryTheme';
import { Card, Note, Rich, Svg, T, useTextPx } from './kit';
import { F } from './chemtext';
import { Ring, ringBox, type Sub } from './mol';

export interface MNode {
  id: string;
  /** x は箱の中心、y は上端 */
  x: number;
  y: number;
  w: number;
  t: string;
  s?: string[];
  /** 沈殿・水溶液の色（箱の左に帯で示す） */
  c?: string;
  tone?: 'core' | 'gas' | 'fill';
  /** ベンゼン環の置換基（指定すると箱の中に構造式を描く） */
  ring?: Sub[];
}
export interface MEdge {
  a?: string;
  b?: string;
  l?: string | string[];
  /** ラベルの位置 [x, 1行目の y, 揃え] */
  at?: [number, number, ('start' | 'middle' | 'end')?];
  /** 途中の折れ点 */
  pts?: [number, number][];
  /** 縦の矢印を引く x / 横の矢印を引く y */
  ax?: number;
  ay?: number;
  dash?: boolean;
}

export { F };

type P = [number, number];
const ringH = (n: MNode) => (n.ring ? ringBox(n.ring, 15).top + ringBox(n.ring, 15).bottom : 0);
const height = (n: MNode) => 25 + (n.s?.length ?? 0) * 13.5 + ringH(n);

/** 箱の中心から to の向きに出る、箱のふちの点 */
function border(n: MNode, to: P): P {
  const h = height(n), cx = n.x, cy = n.y + h / 2;
  const dx = to[0] - cx, dy = to[1] - cy;
  const k = Math.min(dx ? (n.w / 2) / Math.abs(dx) : Infinity, dy ? (h / 2) / Math.abs(dy) : Infinity);
  return [cx + dx * k, cy + dy * k];
}

function route(e: MEdge, by: Map<string, MNode>): P[] {
  const a = e.a ? by.get(e.a) : undefined;
  const b = e.b ? by.get(e.b) : undefined;
  const pts = e.pts ?? [];
  if (a && b && e.ax !== undefined) {
    const down = b.y > a.y;
    return [[e.ax, down ? a.y + height(a) : a.y], [e.ax, down ? b.y : b.y + height(b)]];
  }
  if (a && b && e.ay !== undefined) {
    const right = b.x > a.x;
    return [[a.x + (right ? a.w / 2 : -a.w / 2), e.ay], [b.x + (right ? -b.w / 2 : b.w / 2), e.ay]];
  }
  const first: P = pts[0] ?? (b ? [b.x, b.y + height(b) / 2] : [0, 0]);
  const last: P = pts[pts.length - 1] ?? (a ? [a.x, a.y + height(a) / 2] : [0, 0]);
  return [...(a ? [border(a, first)] : []), ...pts, ...(b ? [border(b, last)] : [])];
}

function EdgeView({ e, by }: { e: MEdge; by: Map<string, MNode> }) {
  const pts = route(e, by);
  const [x1, y1] = pts[pts.length - 2], [x2, y2] = pts[pts.length - 1];
  const ang = Math.atan2(y2 - y1, x2 - x1);
  const tip = [0.42, -0.42].map(d => `L${x2 - 7 * Math.cos(ang + d)} ${y2 - 7 * Math.sin(ang + d)}`).join('');
  const lines = e.l === undefined ? [] : Array.isArray(e.l) ? e.l : [e.l];
  const mid = Math.floor((pts.length - 1) / 2);
  const [mx1, my1] = pts[mid], [mx2, my2] = pts[mid + 1];
  const vertical = Math.abs(mx2 - mx1) < 4;
  const at = e.at ?? [(mx1 + mx2) / 2 + (vertical ? 5 : 0), (my1 + my2) / 2 - (vertical ? (lines.length - 1) * 6 - 4 : lines.length * 12 - 8), vertical ? 'start' : 'middle'];
  return (
    <g>
      <polyline points={pts.map(p => p.join(',')).join(' ')} fill="none" stroke={C.ink} strokeWidth={1.3} strokeLinejoin="round" strokeDasharray={e.dash ? '4 3' : undefined} />
      <path d={`M${x2} ${y2}${tip}Z`} fill={C.ink} />
      {lines.map((l, i) => (
        <T key={i} x={at[0]} y={at[1] + i * 13} a={at[2] ?? 'middle'} s={11} halo color={C.navy}>{F(l)}</T>
      ))}
    </g>
  );
}

function NodeView({ n }: { n: MNode }) {
  const h = height(n), x = n.x - n.w / 2, rh = ringH(n);
  return (
    <g>
      <rect x={x} y={n.y} width={n.w} height={h} rx={8} fill={n.tone === 'fill' ? C.tint : '#fff'} stroke={C.navy} strokeWidth={n.tone === 'core' ? 2.4 : 1.2} strokeDasharray={n.tone === 'gas' ? '4 3' : undefined} />
      {n.c && <rect x={x + 3} y={n.y + 4} width={5} height={h - 8} rx={2} fill={n.c} stroke={C.muted} strokeWidth={0.6} />}
      {n.ring && <Ring cx={n.x} cy={n.y + ringBox(n.ring, 15).top + 1} r={15} subs={n.ring} fs={11} />}
      <T x={n.x + (n.c ? 3 : 0)} y={n.y + 17 + rh} s={n.ring ? 12 : 13.5} b>{F(n.t)}</T>
      {n.s?.map((l, i) => (
        <T key={i} x={n.x + (n.c ? 3 : 0)} y={n.y + 31 + rh + i * 13.5} s={10.5}>{F(l)}</T>
      ))}
    </g>
  );
}

export function RMap({ title, h, nodes, edges, notes, under }: { title: string; h: number; nodes: MNode[]; edges: MEdge[]; notes?: string[]; under?: ReactNode }) {
  const by = new Map(nodes.map(n => [n.id, n]));
  return (
    <Card label={title} zoom>
      <Svg h={h} title={title} maxH="none">
        {under}
        {edges.map((e, i) => <EdgeView key={i} e={e} by={by} />)}
        {nodes.map(n => <NodeView key={n.id} n={n} />)}
      </Svg>
      {notes && <Note lines={notes.map(F)} />}
    </Card>
  );
}

export interface FlowBox { t: string; s?: string; c?: string; end?: boolean }
export interface FlowArrow { via: string; how?: string; out?: string; loop?: string }
export type FlowItem = FlowBox | FlowArrow;

const boxStyle = (b: FlowBox): CSSProperties => ({
  border: `${b.end ? 2.4 : 1.2}px solid ${C.navy}`,
  ...(b.c ? { borderLeft: `7px solid ${b.c}` } : {}),
  borderRadius: 10,
  background: b.end ? C.tint : '#fff',
  padding: '3px 8px',
  textAlign: 'center',
});

function BoxView({ b }: { b: FlowBox }) {
  const px = useTextPx();
  return (
    <div style={{ ...JP_WRAP, ...boxStyle(b), color: C.ink, lineHeight: 1.45 }}>
      <div style={{ fontSize: px, fontWeight: 800 }}><Rich s={F(b.t)} /></div>
      {b.s && <div style={{ fontSize: px * 0.85 }}><Rich s={F(b.s)} /></div>}
    </div>
  );
}

const Stem = () => (
  <svg width="14" height="100%" viewBox="0 0 14 30" preserveAspectRatio="none" aria-hidden="true" style={{ display: 'block', height: '100%', minHeight: 24 }}>
    <path d="M7 0V23" stroke={C.ink} strokeWidth="1.6" />
    <path d="M7 30L2.5 21H11.5Z" fill={C.ink} />
  </svg>
);

/** 上から下へ読む工程図 */
export function Steps({ title, items, notes }: { title: string; items: FlowItem[]; notes?: string[] }) {
  const px = useTextPx();
  return (
    <Card label={title}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {items.map((it, i) =>
          'via' in it ? (
            <div key={i} style={{ display: 'grid', gridTemplateColumns: '14px 1fr', gap: 8, marginLeft: 14, color: C.ink }}>
              <Stem />
              <div style={{ ...JP_WRAP, fontSize: px * 0.9, lineHeight: 1.45, padding: '2px 0' }}>
                <b style={{ color: C.navy }}><Rich s={F(it.via)} /></b>
                {it.how && <span> <Rich s={F(it.how)} /></span>}
                {it.out && <div style={{ color: C.muted }}>→ <Rich s={F(it.out)} /></div>}
                {it.loop && <div style={{ fontWeight: 700, color: '#9A5B13' }}>↺ <Rich s={F(it.loop)} /></div>}
              </div>
            </div>
          ) : (
            <BoxView key={i} b={it} />
          ),
        )}
      </div>
      {notes && <Note lines={notes.map(F)} />}
    </Card>
  );
}

export interface Branch { op: string; how?: string; box: FlowBox; more?: string[] }

/** 1本の流れから、操作ごとに分かれていく分離の図 */
export function Splits({ title, start, branches, rest, notes }: { title: string; start: FlowBox; branches: Branch[]; rest: FlowBox & { label: string }; notes?: string[] }) {
  const px = useTextPx();
  return (
    <Card label={title}>
      <div style={{ color: C.ink }}>
        <BoxView b={start} />
        {branches.map((br, i) => (
          <div key={i} style={{ marginLeft: 14, borderLeft: `2px solid ${C.ink}`, paddingLeft: 10, paddingTop: 5, paddingBottom: 3 }}>
            <div style={{ ...JP_WRAP, fontSize: px * 0.92, lineHeight: 1.45, fontWeight: 700, color: C.navy }}><Rich s={F(br.op)} /></div>
            {br.how && <div style={{ ...JP_WRAP, fontSize: px * 0.82, lineHeight: 1.45, color: C.muted }}><Rich s={F(br.how)} /></div>}
            <div style={{ display: 'grid', gridTemplateColumns: '18px 1fr', alignItems: 'start', marginTop: 2 }}>
              <span aria-hidden="true" style={{ fontWeight: 700, lineHeight: 2 }}>▶</span>
              <div>
                <BoxView b={br.box} />
                {br.more?.map((m, k) => (
                  <div key={k} style={{ ...JP_WRAP, fontSize: px * 0.82, lineHeight: 1.5 }}>└ <Rich s={F(m)} /></div>
                ))}
              </div>
            </div>
          </div>
        ))}
        <div style={{ marginLeft: 14, borderLeft: `2px solid ${C.ink}`, paddingLeft: 10, paddingBottom: 2, lineHeight: 1.5, fontSize: px * 0.85, fontWeight: 700 }}><Rich s={F(rest.label)} /></div>
        <BoxView b={rest} />
      </div>
      {notes && <Note lines={notes.map(F)} />}
    </Card>
  );
}
