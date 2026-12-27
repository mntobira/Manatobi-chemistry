import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ZoomIn } from 'lucide-react';
import { useEnv } from '../summaryEnv';
import { Mask } from '../summaryMask';
import { C, JP_WRAP } from '../summaryTheme';

/** 図の中の文字の書き方: {語}=赤シートで隠す語、_(x)=下付き、^(x)=上付き */
export interface Seg { t: string; h?: boolean; v?: 'sub' | 'sup' }

export function parseRich(s: string): Seg[] {
  const out: Seg[] = [];
  let h = false;
  for (const m of s.matchAll(/([{}])|([_^])\(([^)]*)\)|([^{}_^]+|[_^])/g)) {
    if (m[1]) h = m[1] === '{';
    else if (m[2]) out.push({ t: m[3], h, v: m[2] === '_' ? 'sub' : 'sup' });
    else out.push({ t: m[4], h });
  }
  return out;
}

export function Rich({ s }: { s: string }) {
  const groups: { h: boolean; segs: Seg[] }[] = [];
  for (const seg of parseRich(s)) {
    const last = groups[groups.length - 1];
    if (last && last.h === Boolean(seg.h)) last.segs.push(seg);
    else groups.push({ h: Boolean(seg.h), segs: [seg] });
  }
  return (
    <>
      {groups.map((g, i) => {
        const body = g.segs.map((x, j) =>
          x.v === 'sub' ? <sub key={j}>{x.t}</sub> : x.v === 'sup' ? <sup key={j}>{x.t}</sup> : <span key={j}>{x.t}</span>,
        );
        return g.h ? (
          <Mask key={i} style={{ fontWeight: 700, textDecoration: 'underline', textUnderlineOffset: 3 }}>{body}</Mask>
        ) : (
          <span key={i}>{body}</span>
        );
      })}
    </>
  );
}

export const useTextPx = () => {
  const { kf } = useEnv();
  return Math.min(15.5, Math.max(12.5, kf * 10.5));
};

/** 図に添える本文（プリントの言葉そのまま） */
export function Note({ lines, tone = 'plain', center }: { lines: string[]; tone?: 'plain' | 'point' | 'bare'; center?: boolean }) {
  const px = useTextPx();
  const box: CSSProperties =
    tone === 'bare'
      ? {}
      : tone === 'point'
        ? { background: '#FFF7E0', border: '1px solid #EBC96B', borderRadius: 10, padding: '5px 9px' }
        : { background: C.tint, borderRadius: 10, padding: '5px 9px' };
  return (
    <div style={{ ...JP_WRAP, ...box, fontSize: px, lineHeight: 1.6, color: C.ink, textAlign: center ? 'center' : 'left' }}>
      {lines.map((l, i) => (
        <div key={i}><Rich s={l} /></div>
      ))}
    </div>
  );
}

export function Card({ children, label, zoom, plain }: { children: ReactNode; label?: string; zoom?: boolean; plain?: boolean }) {
  const [open, setOpen] = useState(false);
  const px = useTextPx();
  const { redSheet } = useEnv();
  const body = <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>{children}</div>;
  return (
    <figure
      data-chem-figure
      style={{ margin: '4px 0 8px', padding: plain ? 0 : '8px 6px', border: plain ? 'none' : `1px solid ${C.line}`, borderRadius: 16, background: '#fff', minWidth: 0 }}
    >
      {(label || zoom) && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 4 }}>
          <span style={{ fontSize: px, fontWeight: 700, color: C.navy }}>{label}</span>
          {zoom && (
            <button
              type="button"
              onClick={() => setOpen(true)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: 11, fontWeight: 700, color: C.navy, background: C.tint, borderRadius: 999, padding: '3px 9px', flexShrink: 0, whiteSpace: 'nowrap' }}
            >
              <ZoomIn size={13} /> 拡大
            </button>
          )}
        </div>
      )}
      {body}
      {open &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="図の拡大表示"
            style={{ filter: redSheet ? 'none' : 'grayscale(1)', position: 'fixed', inset: 0, zIndex: 80, background: 'rgba(31,27,36,.72)', display: 'flex', flexDirection: 'column', padding: 10 }}
          >
            <button type="button" onClick={() => setOpen(false)} style={{ alignSelf: 'flex-end', background: '#fff', borderRadius: 999, padding: '5px 14px', fontSize: 13, fontWeight: 700, color: C.ink, marginBottom: 8 }}>
              閉じる
            </button>
            <div style={{ flex: 1, overflow: 'auto', background: '#fff', borderRadius: 14, padding: 10 }}>
              <div style={{ width: '175%', minWidth: 520 }}>{body}</div>
            </div>
          </div>,
          document.body,
        )}
    </figure>
  );
}

export function Svg({ w = 340, h, maxW, maxH, children, title }: { w?: number; h: number; maxW?: number; maxH?: string; children: ReactNode; title?: string }) {
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      role="img"
      aria-label={title}
      style={{ display: 'block', width: '100%', maxWidth: maxW ?? w * 1.35, maxHeight: maxH ?? '56dvh', margin: '0 auto', fontFamily: 'inherit', overflow: 'visible' }}
    >
      {children}
    </svg>
  );
}

const charW = (ch: string) => {
  if (ch === '′') return 0.22;
  if (ch === '*') return 0.48;
  if (ch === '″') return 0.45;
  if (ch === '−') return 0.6;
  // 上付き・下付き（⁺⁻₂ など）や縦矢印・√ は全角ではない。全角扱いだと横に引き伸ばされる
  if (ch >= '\u2070' && ch <= '\u209F') return 0.4;
  if (ch === '↑' || ch === '↓') return 0.58;
  if (ch === '√') return 0.65;
  return ch.charCodeAt(0) > 0x2000 ? 1 : /[A-Z]/.test(ch) ? 0.68 : /[il1.,:()\[\]・ ]/.test(ch) ? 0.35 : 0.58;
};

function SvgHide({ x, y, w, h, children }: { x: number; y: number; w: number; h: number; children: ReactNode }) {
  const { redSheet, revealAll = false } = useEnv();
  const [open, setOpen] = useState(revealAll);
  useEffect(() => setOpen(revealAll), [redSheet, revealAll]);
  if (!redSheet) return <>{children}</>;
  return (
    <g role="button" tabIndex={0} data-chem-redsheet-mask aria-label="赤シートで隠れている語" onClick={() => setOpen(v => !v)} style={{ cursor: 'pointer' }}>
      <rect x={x} y={y} width={w} height={h} rx={3} fill={open ? '#FFE4E6' : '#F43F5E'} />
      <g style={{ visibility: open ? 'visible' : 'hidden' }}>{children}</g>
    </g>
  );
}

/** 端の空白が削られると、残りの字が textLength まで引き伸ばされるので保つ */
const PRE = { whiteSpace: 'pre' } as const;

/** SVG の文字。{語} は赤シートで隠せる */
export function T({ x, y, children, s = 13, a = 'middle', b, color = C.ink, strike, halo }: {
  x: number; y: number; children: string; s?: number; a?: 'start' | 'middle' | 'end'; b?: boolean; color?: string; strike?: boolean; halo?: boolean;
}) {
  const segs = parseRich(children).map(g => ({ ...g, w: [...g.t].reduce((n, c) => n + charW(c), 0) * s * (g.v ? 0.7 : 1) }));
  const total = segs.reduce((n, g) => n + g.w, 0);
  const start = a === 'middle' ? x - total / 2 : a === 'end' ? x - total : x;
  let cx = start;
  return (
    <g>
      {/* 白フチは先にまとめて敷く（上付き文字のフチが直前の字を欠けさせないように） */}
      {halo && segs.map((g, i) => (
        <text
          key={`h${i}`}
          aria-hidden
          x={start + segs.slice(0, i).reduce((n, p) => n + p.w, 0)}
          y={y + (g.v === 'sub' ? s * 0.22 : g.v === 'sup' ? -s * 0.38 : 0)}
          fontSize={g.v ? s * 0.7 : s}
          fontWeight={b || g.h ? 700 : 400}
          fill="#fff"
          stroke="#fff"
          strokeWidth={3}
          textLength={g.w}
          lengthAdjust="spacingAndGlyphs"
          style={PRE}
        >
          {g.t}
        </text>
      ))}
      {segs.map((g, i) => {
        const at = cx;
        cx += g.w;
        const node = (
          <text
            x={at}
            y={y + (g.v === 'sub' ? s * 0.22 : g.v === 'sup' ? -s * 0.38 : 0)}
            fontSize={g.v ? s * 0.7 : s}
            fontWeight={b || g.h ? 700 : 400}
            fill={color}
            textLength={g.w}
            lengthAdjust="spacingAndGlyphs"
            style={PRE}
          >
            {g.t}
          </text>
        );
        return g.h ? (
          <SvgHide key={i} x={at - 1} y={y - s * 0.9} w={g.w + 2} h={s * 1.18}>{node}</SvgHide>
        ) : (
          <g key={i}>{node}</g>
        );
      })}
      {strike && <line x1={start} x2={start + total} y1={y - s * 0.33} y2={y - s * 0.33} stroke="#DC2626" strokeWidth={1.6} />}
    </g>
  );
}

export function Arrow({ x1, y1, x2, y2, color = C.ink, w = 1.6, head = 6, both, dash }: {
  x1: number; y1: number; x2: number; y2: number; color?: string; w?: number; head?: number; both?: boolean; dash?: boolean;
}) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const tip = (x: number, y: number, d: number) =>
    `M${x} ${y}L${x - head * Math.cos(d - 0.45)} ${y - head * Math.sin(d - 0.45)}L${x - head * Math.cos(d + 0.45)} ${y - head * Math.sin(d + 0.45)}Z`;
  return (
    <g>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={w} strokeDasharray={dash ? '4 3' : undefined} />
      <path d={tip(x2, y2, a)} fill={color} />
      {both && <path d={tip(x1, y1, a + Math.PI)} fill={color} />}
    </g>
  );
}

export const Lead = ({ x1, y1, x2, y2 }: { x1: number; y1: number; x2: number; y2: number }) => (
  <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={C.muted} strokeWidth={0.9} />
);
