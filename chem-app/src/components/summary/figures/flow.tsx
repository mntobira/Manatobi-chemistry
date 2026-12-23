/**
 * 反応系統図・工程図を、狭い画面でも読める縦並びで描く部品。
 * 化学式はそのまま書く（元素記号のあとの数字は下付きになる）。電荷は ^(2+)、赤シートで隠す語は {語}。
 */
import type { CSSProperties, ReactNode } from 'react';
import { C, JP_WRAP } from '../summaryTheme';
import { Rich, useTextPx } from './kit';

export const chem = (s: string) => s.replace(/(?<=[A-Za-z)\]}])(\d+)/g, '_($1)');

export function F({ s }: { s: string }) {
  return <Rich s={chem(s)} />;
}

/** [物質, 説明] */
export type Node = readonly [string, string?];
/** [試薬・条件, 生成物, 'both'=行き来できる / 'back'=生成物側から戻る] */
export type Edge = readonly [string, Node];

const box = (strong?: boolean): CSSProperties => ({
  border: `${strong ? 2 : 1}px solid ${strong ? C.navy : C.line}`,
  background: strong ? C.tint : '#fff',
  borderRadius: 10,
  padding: '4px 8px',
  textAlign: 'center',
  minWidth: 0,
});

export function Chip({ n, strong, dashed }: { n: Node; strong?: boolean; dashed?: boolean }) {
  const px = useTextPx();
  return (
    <div style={{ ...JP_WRAP, ...box(strong), ...(dashed ? { borderStyle: 'dashed' } : {}), lineHeight: 1.4 }}>
      <div style={{ fontSize: px + 1, fontWeight: 700, color: C.ink }}><F s={n[0]} /></div>
      {n[1] && <div style={{ fontSize: px - 1.5, color: C.muted }}><F s={n[1]} /></div>}
    </div>
  );
}

export function Heading({ children }: { children: string }) {
  const px = useTextPx();
  return <div style={{ ...JP_WRAP, fontSize: px, fontWeight: 700, color: C.navy, borderLeft: `4px solid ${C.navy}`, paddingLeft: 7, lineHeight: 1.4, marginTop: 2 }}><F s={children} /></div>;
}

/** 1つの出発物質から出る反応をまとめた枠 */
export function From({ n, edges, dashed }: { n: Node; edges: readonly Edge[]; dashed?: boolean }) {
  const px = useTextPx();
  return (
    <div style={{ border: `1px solid ${C.line}`, borderRadius: 14, padding: 6, display: 'flex', flexDirection: 'column', gap: 5, background: '#fff' }}>
      <Chip n={n} strong dashed={dashed} />
      {edges.map(([how, to], i) => (
        <div key={i} data-flow-edge style={{ display: 'grid', gridTemplateColumns: 'minmax(0,9fr) 20px minmax(0,11fr)', alignItems: 'center', columnGap: 3 }}>
          <div style={{ ...JP_WRAP, fontSize: px - 1, color: C.ink, textAlign: 'right', lineHeight: 1.4 }}><F s={how} /></div>
          <div aria-label="反応して" style={{ color: C.navy, fontWeight: 700, fontSize: px + 3, textAlign: 'center' }}>→</div>
          <Chip n={to} />
        </div>
      ))}
    </div>
  );
}

export function Down({ label, dashed }: { label?: string; dashed?: boolean }) {
  const px = useTextPx();
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 22px minmax(0,1fr)', alignItems: 'center', minHeight: 22 }}>
      <span />
      <svg width="22" height="24" viewBox="0 0 22 24" aria-label="下へ進む" style={{ display: 'block' }}>
        <line x1="11" y1="0" x2="11" y2="16" stroke={C.navy} strokeWidth="2.4" strokeDasharray={dashed ? '4 3' : undefined} />
        <path d="M11 24L5 14L17 14Z" fill={C.navy} />
      </svg>
      <div style={{ ...JP_WRAP, fontSize: px - 1, fontWeight: 700, color: C.ink, paddingLeft: 4, lineHeight: 1.35 }}>{label && <F s={label} />}</div>
    </div>
  );
}

/** 補足（回収して再利用、など） */
export function Aside({ children, loop }: { children: string; loop?: boolean }) {
  const px = useTextPx();
  return (
    <div style={{ ...JP_WRAP, fontSize: px - 1, lineHeight: 1.5, border: `1px dashed ${C.navy}`, borderRadius: 10, padding: '4px 8px', color: C.ink }}>
      {loop && <span style={{ color: C.navy, fontWeight: 700 }}>↺ </span>}
      <F s={children} />
    </div>
  );
}

export function Stack({ children }: { children: ReactNode }) {
  return <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxWidth: 460, width: '100%', margin: '0 auto' }}>{children}</div>;
}

export function Sheet({ title, children }: { title: string; children: ReactNode }) {
  const px = useTextPx();
  return (
    <figure data-chem-figure aria-label={title} style={{ margin: '4px 0 8px', minWidth: 0 }}>
      <div style={{ ...JP_WRAP, textAlign: 'center', fontSize: px, fontWeight: 700, color: C.navy, marginBottom: 5 }}><F s={title} /></div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 7, maxWidth: 460, margin: '0 auto' }}>{children}</div>
    </figure>
  );
}
