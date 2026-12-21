/**
 * docx の図形（矢印・吹き出し・括弧・丸・線・自由曲線）を SVG で描く。
 * 座標は docx と同じ pt（ステージ内では 1pt = 1 単位）。
 */
import { useId, type ReactNode } from 'react';
import type { SummaryShape } from '../../chemistry/summaryPrint.types';

const r2 = (n: number) => Math.round(n * 100) / 100;
const P = (p: number[][]) => p.map(q => `${r2(q[0])},${r2(q[1])}`).join(' ');

export function ShapeGeometry({ s }: { s: SummaryShape }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const { w, h } = s;
  const ss = Math.min(w, h);
  const fill = s.fill ? `#${s.fill}` : 'none';
  const stroke = s.ln ? `#${s.ln}` : 'none';
  const sw = s.ln ? (s.lw ?? 1) : 0;
  const a = (k: string, d: number) => s.adj?.[k] ?? d;
  const base = { fill, stroke, strokeWidth: sw, strokeLinejoin: 'round' as const };
  const arrowId = `ah${uid}`;
  const hasArrow = Boolean(s.he || s.te);
  const markers = hasArrow ? (
    <defs>
      <marker id={arrowId} markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto-start-reverse" markerUnits="strokeWidth">
        <path d="M0,0 L6,3 L0,6 z" fill={stroke} />
      </marker>
    </defs>
  ) : null;
  const mk = {
    markerStart: s.he ? `url(#${arrowId})` : undefined,
    markerEnd: s.te ? `url(#${arrowId})` : undefined,
  };

  let body: ReactNode = null;
  switch (s.g) {
    case 'rect':
    case 'flowChartProcess':
      body = <rect x={0} y={0} width={w} height={h} {...base} />;
      break;
    case 'roundRect':
      body = <rect x={0} y={0} width={w} height={h} rx={(ss * a('adj', 16667)) / 100000} {...base} />;
      break;
    case 'ellipse':
    case 'flowChartConnector':
      body = <ellipse cx={w / 2} cy={h / 2} rx={w / 2} ry={h / 2} {...base} />;
      break;
    case 'line':
    case 'straightConnector1':
      body = <line x1={0} y1={0} x2={w} y2={h} {...base} fill="none" {...mk} />;
      break;
    case 'cust':
      body = (
        <>
          {(s.path ?? []).map((p, i) => (
            <svg key={i} x={0} y={0} width={w} height={Math.max(h, 0.01)} viewBox={`0 0 ${p.w || 1} ${p.h || 1}`} preserveAspectRatio="none" overflow="visible">
              <path d={p.d} fill={p.fill && s.fill ? fill : 'none'} stroke={stroke} strokeWidth={sw} vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" {...mk} />
            </svg>
          ))}
        </>
      );
      break;
    case 'rightArrow': {
      const a1 = a('adj1', 50000);
      const a2 = Math.min(a('adj2', 50000), (100000 * w) / (ss || 1));
      const hl = (ss * a2) / 100000;
      const y1 = (h * (50000 - a1 / 2)) / 100000;
      const y2 = h - y1;
      const x2 = w - hl;
      body = <polygon points={P([[0, y1], [x2, y1], [x2, 0], [w, h / 2], [x2, h], [x2, y2], [0, y2]])} {...base} />;
      break;
    }
    case 'leftRightArrow': {
      const a1 = a('adj1', 50000);
      const a2 = Math.min(a('adj2', 50000), (50000 * w) / (ss || 1));
      const hl = (ss * a2) / 100000;
      const y1 = (h * (50000 - a1 / 2)) / 100000;
      const y2 = h - y1;
      body = <polygon points={P([[0, h / 2], [hl, 0], [hl, y1], [w - hl, y1], [w - hl, 0], [w, h / 2], [w - hl, h], [w - hl, y2], [hl, y2], [hl, h]])} {...base} />;
      break;
    }
    case 'downArrow': {
      const a1 = a('adj1', 50000);
      const a2 = Math.min(a('adj2', 50000), (100000 * h) / (ss || 1));
      const hl = (ss * a2) / 100000;
      const x1 = (w * (50000 - a1 / 2)) / 100000;
      const x2 = w - x1;
      const y2 = h - hl;
      body = <polygon points={P([[x1, 0], [x2, 0], [x2, y2], [w, y2], [w / 2, h], [0, y2], [x1, y2]])} {...base} />;
      break;
    }
    case 'upArrow': {
      const a1 = a('adj1', 50000);
      const a2 = Math.min(a('adj2', 50000), (100000 * h) / (ss || 1));
      const hl = (ss * a2) / 100000;
      const x1 = (w * (50000 - a1 / 2)) / 100000;
      const x2 = w - x1;
      body = <polygon points={P([[x1, h], [x1, hl], [0, hl], [w / 2, 0], [w, hl], [x2, hl], [x2, h]])} {...base} />;
      break;
    }
    case 'bentUpArrow': {
      const th = (ss * Math.min(a('adj1', 25000), 50000)) / 100000;
      const aw2 = (ss * a('adj2', 25000)) / 100000;
      const ah = (ss * a('adj3', 25000)) / 100000;
      const xc = w - aw2;
      const xs1 = xc - th / 2;
      const xs2 = xc + th / 2;
      body = <polygon points={P([[0, h - th], [xs1, h - th], [xs1, ah], [w - 2 * aw2, ah], [xc, 0], [w, ah], [xs2, ah], [xs2, h], [0, h]])} {...base} />;
      break;
    }
    case 'uturnArrow': {
      const th = (ss * a('adj1', 25000)) / 100000;
      const aw2 = (ss * a('adj2', 25000)) / 100000;
      const ah = (ss * a('adj3', 25000)) / 100000;
      const yTip = (h * a('adj5', 75000)) / 100000;
      const xr = w - aw2;
      body = <polygon points={P([[0, h], [0, 0], [xr + th / 2, 0], [xr + th / 2, yTip - ah], [xr + aw2, yTip - ah], [xr, yTip], [xr - aw2, yTip - ah], [xr - th / 2, yTip - ah], [xr - th / 2, th], [th, th], [th, h]])} {...base} />;
      break;
    }
    case 'mathPlus': {
      const t = (ss * a('adj1', 23520)) / 100000 / 2;
      const cx = w / 2;
      const cy = h / 2;
      body = <polygon points={P([[cx - t, 0], [cx + t, 0], [cx + t, cy - t], [w, cy - t], [w, cy + t], [cx + t, cy + t], [cx + t, h], [cx - t, h], [cx - t, cy + t], [0, cy + t], [0, cy - t], [cx - t, cy - t]])} {...base} />;
      break;
    }
    case 'mathMinus': {
      const t = (h * a('adj1', 23520)) / 100000 / 2;
      body = <rect x={0} y={h / 2 - t} width={w} height={t * 2} {...base} />;
      break;
    }
    case 'mathEqual': {
      const t = (h * a('adj1', 23520)) / 100000;
      const gap = (h * a('adj2', 11760)) / 100000;
      const y1 = h / 2 - gap / 2 - t;
      body = (
        <>
          <rect x={0} y={y1} width={w} height={t} {...base} />
          <rect x={0} y={h / 2 + gap / 2} width={w} height={t} {...base} />
        </>
      );
      break;
    }
    case 'mathMultiply': {
      const t = (ss * a('adj1', 23520)) / 100000 / Math.SQRT2 / 2;
      const cx = w / 2;
      const cy = h / 2;
      body = <polygon points={P([[t * 0 + 0, t], [t, 0], [cx, cy - t], [w - t, 0], [w, t], [cx + t, cy], [w, h - t], [w - t, h], [cx, cy + t], [t, h], [0, h - t], [cx - t, cy]])} {...base} />;
      break;
    }
    case 'rightBrace':
    case 'leftBrace': {
      const y1 = Math.min((ss * a('adj1', 8333)) / 100000, h / 4);
      const y3 = (h * a('adj2', 50000)) / 100000;
      const rx = w / 2;
      const d = `M0,0 A${r2(rx)},${r2(y1)} 0 0 1 ${r2(rx)},${r2(y1)} L${r2(rx)},${r2(y3 - y1)} A${r2(rx)},${r2(y1)} 0 0 0 ${r2(w)},${r2(y3)} A${r2(rx)},${r2(y1)} 0 0 0 ${r2(rx)},${r2(y3 + y1)} L${r2(rx)},${r2(h - y1)} A${r2(rx)},${r2(y1)} 0 0 1 0,${r2(h)}`;
      body = <path d={d} {...base} fill="none" transform={s.g === 'leftBrace' ? `translate(${w},0) scale(-1,1)` : undefined} />;
      break;
    }
    case 'leftBracket':
    case 'rightBracket': {
      const y1 = Math.min((ss * a('adj', 8333)) / 100000, h / 2);
      const d = `M${w},0 Q0,0 0,${r2(y1)} L0,${r2(h - y1)} Q0,${h} ${w},${h}`;
      body = <path d={d} {...base} fill="none" transform={s.g === 'rightBracket' ? `translate(${w},0) scale(-1,1)` : undefined} />;
      break;
    }
    case 'wedgeRectCallout':
    case 'wedgeRoundRectCallout':
    case 'wedgeEllipseCallout': {
      const xt = w / 2 + (w * a('adj1', -20833)) / 100000;
      const yt = h / 2 + (h * a('adj2', 62500)) / 100000;
      const dx = xt - w / 2;
      const dy = yt - h / 2;
      const ellipse = s.g === 'wedgeEllipseCallout';
      const bodyEl = ellipse ? (
        <ellipse cx={w / 2} cy={h / 2} rx={w / 2} ry={h / 2} {...base} />
      ) : (
        <rect x={0} y={0} width={w} height={h} rx={s.g === 'wedgeRoundRectCallout' ? (ss * a('adj3', 16667)) / 100000 : 0} {...base} />
      );
      let wedge: ReactNode = null;
      const inside = Math.abs(dx) <= w / 2 && Math.abs(dy) <= h / 2;
      if (!inside) {
        let b1: number[];
        let b2: number[];
        let i1: number[];
        let i2: number[];
        const e = sw + 1.2;
        if (ellipse) {
          const th = Math.atan2(dy / (h / 2), dx / (w / 2));
          const pt = (t: number, k: number) => [w / 2 + (w / 2) * k * Math.cos(t), h / 2 + (h / 2) * k * Math.sin(t)];
          b1 = pt(th - 0.3, 1);
          b2 = pt(th + 0.3, 1);
          i1 = pt(th - 0.3, 0.9);
          i2 = pt(th + 0.3, 0.9);
        } else if (Math.abs(dx * h) > Math.abs(dy * w)) {
          const x = dx > 0 ? w : 0;
          const xi = dx > 0 ? w - e : e;
          const y1 = dy > 0 ? (7 * h) / 12 : (2 * h) / 12;
          const y2 = dy > 0 ? (10 * h) / 12 : (5 * h) / 12;
          b1 = [x, y1];
          b2 = [x, y2];
          i1 = [xi, y1];
          i2 = [xi, y2];
        } else {
          const y = dy > 0 ? h : 0;
          const yi = dy > 0 ? h - e : e;
          const x1 = dx > 0 ? (7 * w) / 12 : (2 * w) / 12;
          const x2 = dx > 0 ? (10 * w) / 12 : (5 * w) / 12;
          b1 = [x1, y];
          b2 = [x2, y];
          i1 = [x1, yi];
          i2 = [x2, yi];
        }
        wedge = (
          <>
            <polygon points={P([i1, b1, [xt, yt], b2, i2])} fill={fill} stroke="none" />
            <polyline points={P([b1, [xt, yt], b2])} fill="none" stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
          </>
        );
      }
      body = (
        <>
          {bodyEl}
          {wedge}
        </>
      );
      break;
    }
    default:
      body = <rect x={0} y={0} width={w} height={h} {...base} />;
  }
  return (
    <svg
      width={Math.max(w, 0.01)}
      height={Math.max(h, 0.01)}
      viewBox={`0 0 ${Math.max(w, 0.01)} ${Math.max(h, 0.01)}`}
      overflow="visible"
      style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible', transform: `scale(${s.fx ? -1 : 1},${s.fy ? -1 : 1})` }}
      aria-hidden="true"
    >
      {markers}
      {body}
    </svg>
  );
}
