/**
 * まとめプリント（docx を文字起こししたデータ）を、アプリの部品（文字・表・SVG）で描く。
 * ページ画像は使わない。
 *  - 文章・表 …… 画面幅に合わせて折り返す（文字は読みやすい大きさ）
 *  - 図（図形・吹き出し・矢印・手書き線）…… docx の座標どおりのステージに置き、幅に合わせて縮尺
 */
import { Fragment, useContext, type CSSProperties, type ReactNode } from 'react';
import { renderLatex } from '../../utils/mathTypeset';
import { summaryMediaUrl } from '../../chemistry/summaryPrintMap';
import type {
  SummaryAnchor,
  SummaryBlock,
  SummaryCell,
  SummaryImage,
  SummaryPara,
  SummaryRun,
  SummaryShape,
  SummaryTable,
  SummaryTextRun,
} from '../../chemistry/summaryPrint.types';
import { EnvContext, useEnv, type SummaryEnv } from './summaryEnv';
import { Mask } from './summaryMask';
import { GorohBox, PeriodicTableSvg, VideoLink } from './summaryNative';
import { ShapeGeometry } from './summaryShapes';

const PAGE_PT = 523.3;
const HL: Record<string, string> = {
  yellow: '#FFF200',
  cyan: '#00FFFF',
  green: '#00FF00',
  magenta: '#FF00FF',
  red: '#FF0000',
  blue: '#0000FF',
  lightGray: '#D3D3D3',
};

/* ---------- 先に「図形があるか」を調べる ---------- */
export function hasShapes(b: SummaryBlock | readonly SummaryBlock[]): boolean {
  if (Array.isArray(b)) return b.some(x => hasShapes(x));
  const blk = b as SummaryBlock;
  if (blk.t === 'cv') return true;
  if (blk.t === 'p') {
    return (blk.sh ?? []).some(a => a.k !== 'img' || (blk.sh ?? []).some(o => o.k !== 'img')) || (blk.sh ?? []).some(a => a.k === 'shape' && hasShapes(a.bl ?? []));
  }
  if (blk.t === 'tbl') return blk.rows.some(r => r.cells.some(c => hasShapes(c.bl)));
  return false;
}

function isStageBlock(b: SummaryBlock): boolean {
  if (b.t === 'cv') return true;
  if (b.t === 'p') return (b.sh ?? []).length > 0 && (b.sh ?? []).some(a => a.k !== 'img');
  if (b.t === 'tbl') return b.rows.some(r => r.cells.some(c => c.bl.some(isStageBlock) || c.bl.some(x => x.t === 'p' && (x.sh ?? []).length > 0)));
  return false;
}

/* ---------- 文字 ---------- */
function fontPx(sz: number, env: SummaryEnv): number {
  if (env.stage) return sz;
  return Math.max(11, Math.min(sz, 18) * env.kf);
}

function RunView({ run, env }: { run: SummaryRun; env: SummaryEnv }) {
  if ('m' in run) {
    const html = renderLatex(run.m, { displayMode: Boolean(run.disp) });
    const fs = fontPx(run.sz, env);
    return (
      <span
        style={{ fontSize: fs, display: run.disp ? 'block' : 'inline-block', textAlign: run.disp ? 'center' : undefined }}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  }
  if ('img' in run) {
    return <ImageView img={run.img} env={env} inline />;
  }
  const t = run as SummaryTextRun;
  const base = fontPx(t.sz, env);
  const style: CSSProperties = { fontSize: t.v ? base * 0.68 : base };
  if (t.b) style.fontWeight = 700;
  if (t.i) style.fontStyle = 'italic';
  if (t.c) style.color = `#${t.c}`;
  if (t.v) {
    style.verticalAlign = t.v === 'sub' ? 'sub' : 'super';
    style.lineHeight = 0;
  }
  const deco: string[] = [];
  if (t.u) {
    deco.push('underline');
    if (t.u === 'w') style.textDecorationStyle = 'wavy';
    else if (t.u === 'd') style.textDecorationStyle = 'double';
    else style.textDecorationStyle = 'solid';
    if (t.u === 't') style.textDecorationThickness = Math.max(2, base * 0.14);
    style.textUnderlineOffset = t.u === 'w' ? '0.18em' : '0.15em';
  }
  if (t.st) deco.push('line-through');
  if (deco.length) style.textDecorationLine = deco.join(' ');
  if (t.sh) style.background = '#E7E6E6';
  if (t.hl) style.background = HL[t.hl] ?? t.hl;
  if (t.bd) {
    style.border = '1px solid #222';
    style.padding = '0 0.2em';
  }
  let inner: ReactNode = t.t;
  if (t.rb) inner = <ruby>{t.t}<rt style={{ fontSize: base * 0.5 }}>{t.rb}</rt></ruby>;
  if (t.h) return <Mask style={style}>{inner}</Mask>;
  return <span style={style}>{inner}</span>;
}

function lineHeightOf(p: SummaryPara, env: SummaryEnv): string | number {
  if (!env.stage) return env.inCell ? 1.5 : 1.62;
  if (env.inBox) return 1.32;
  const sz = p.msz;
  return `${sz > 14 ? Math.ceil((sz * 1.15) / 18) * 18 : 18}px`;
}

function prepRuns(p: SummaryPara, env: SummaryEnv): SummaryRun[] {
  if (env.stage) return p.r;
  const runs = p.r.map(r => ({ ...r })) as SummaryRun[];
  // 位置合わせ用の長い空白を詰める
  for (const r of runs) {
    if ('t' in r && !r.h) r.t = r.t.replace(/[\u3000 ]{3,}/g, '\u3000\u3000');
  }
  if (env.inCell) {
    const first = runs[0];
    if (first && 't' in first) first.t = first.t.replace(/^[\u3000 ]{2,}/, '');
    const last = runs[runs.length - 1];
    if (last && 't' in last) last.t = last.t.replace(/[\u3000 ]+$/, '');
  }
  return runs;
}

/** 図形の「四角形に回り込む」指定：左右に寄った図形は片側だけ避け、図の途中にあるものは本文を図の下へ送る */
function wrapSpacers(sh: readonly SummaryAnchor[], env: SummaryEnv): ReactNode {
  const wraps = sh.filter(a => a.wrap === 1 && (a.k === 'shape' || a.k === 'img') && a.w > 6 && a.h > 6);
  if (wraps.length === 0) return null;
  const lefts = wraps.map(a => (a.rx ? a.x - env.originX : a.x));
  const middle = wraps.some((a, i) => lefts[i] > 40 && lefts[i] + a.w < env.availPt - 40);
  if (middle) {
    const bottom = Math.max(...sh.filter(a => a.k !== 'ink').map(a => a.y + a.h)) + 2;
    return <span key="wrap-all" aria-hidden="true" style={{ float: 'left', width: env.availPt, height: bottom, pointerEvents: 'none' }} />;
  }
  return wraps.map((a, i) => {
    const left = lefts[i];
    const right = left + a.w / 2 > env.availPt / 2;
    const width = right ? Math.max(0, env.availPt - left + 4) : Math.max(0, left + a.w + 4);
    return (
      <span
        key={`wrap${i}`}
        aria-hidden="true"
        style={{ float: right ? 'right' : 'left', width, height: Math.max(0, a.y + a.h + 2), pointerEvents: 'none' }}
      />
    );
  });
}

function ParaView({ p }: { p: SummaryPara }) {
  const env = useEnv();
  const sh = p.sh ?? [];
  const fl = p.fl ?? [];
  const runs = prepRuns(p, env);
  const k = env.stage ? 1 : env.ratio;
  const hasText = runs.some(r => ('t' in r && r.t.trim() !== '') || 'm' in r || 'img' in r);
  const headSz = p.h === 'part' ? Math.min(p.msz, 18) : p.msz;
  const startsSpaced = env.inCell && !env.stage && p.r[0] && 't' in p.r[0] && /^[\u3000 ]{2,}/.test(p.r[0].t) && p.r.reduce((n, r) => n + ('t' in r ? r.t.length : 4), 0) < 14;
  const style: CSSProperties = {
    margin: 0,
    marginTop: p.sb ? (p.sb * k) : p.h === 'sec' ? 8 : p.h === 'sub' ? 6 : 0,
    marginBottom: p.sa ? p.sa * k + (env.stage ? 0 : 1) : 0,
    lineHeight: lineHeightOf(p, env),
    whiteSpace: 'pre-wrap',
    overflowWrap: 'anywhere',
    wordBreak: 'normal',
    textAlign: p.al === 'c' || startsSpaced ? 'center' : p.al === 'r' ? 'right' : p.al === 'j' ? 'justify' : 'left',
    position: sh.length ? 'relative' : undefined,
    minHeight: env.stage && !hasText ? lineHeightOf(p, env) : undefined,
  };
  if (p.li) style.paddingLeft = p.li * k;
  if (p.fi) style.textIndent = p.fi * k;
  if (p.bb) {
    style.borderBottom = '1.5px solid #222';
    style.paddingBottom = 3;
  }
  if (p.h === 'part') {
    style.fontSize = fontPx(headSz, env);
    style.fontWeight = 800;
    style.color = '#1E293B';
    style.paddingBottom = 4;
    style.marginTop = 4;
    style.marginBottom = 8;
  }
  const isFlowFloat = !env.stage && fl.length > 0;
  const blockFloats = isFlowFloat && (!hasText || env.availPt * env.ratio < 250);
  const floats = isFlowFloat && !blockFloats ? fl : [];
  const video = fl.some(f => f.src === 'image1.png');
  const goroh = fl.some(f => f.src === 'image6.png');
  const normalFl = fl.filter(f => f.src !== 'image1.png' && f.src !== 'image6.png');
  const textNode = (
    <>
      {env.stage && wrapSpacers(sh, env)}
      {!env.stage &&
        !blockFloats &&
        normalFl.map((f, i) => {
          const right = (f.x ?? 0) + f.w / 2 > env.availPt / 2;
          return (
            <span
              key={i}
              style={{ float: right ? 'right' : 'left', margin: right ? '2px 0 4px 8px' : '2px 8px 4px 0', lineHeight: 0 }}
            >
              <ImageView img={f} env={env} />
            </span>
          );
        })}
      {runs.map((r, i) => (
        <RunView key={i} run={r} env={env} />
      ))}
      {!hasText && env.stage ? '\u200b' : null}
    </>
  );
  void floats;
  return (
    <>
      <div style={style} data-chem-para={p.h}>
        {sh.length > 0 ? <div style={{ position: 'relative', zIndex: 1 }}>{textNode}</div> : textNode}
        {sh.map((a, i) => (
          <AnchorView key={i} a={a} env={env} />
        ))}
      </div>
      {blockFloats && normalFl.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 8, margin: '4px 0 6px', clear: 'both' }}>
          {normalFl.map((f, i) => (
            <ImageView key={i} img={f} env={env} />
          ))}
        </div>
      )}
      {video && <VideoLink />}
      {goroh && <GorohBox />}
      {!env.stage && normalFl.length > 0 && !blockFloats && <div style={{ clear: 'both' }} />}
    </>
  );
}

/* ---------- 画像 ---------- */
function ImageView({ img, env, inline }: { img: SummaryImage; env: SummaryEnv; inline?: boolean }) {
  const k = env.stage ? 1 : env.ratio;
  const w = img.w * k;
  const h = img.h * k;
  if (img.src === 'image35.png') {
    return (
      <span style={{ position: 'relative', display: 'inline-block', width: w, height: h }}>
        <PeriodicTableSvg width={w} height={h} />
      </span>
    );
  }
  if (img.src === 'image1.png' || img.src === 'image6.png') return null;
  return (
    <img
      src={summaryMediaUrl(img.src)}
      alt=""
      width={w}
      height={h}
      loading="lazy"
      decoding="async"
      draggable={false}
      style={{ width: w, height: h, maxWidth: 'none', display: inline ? 'inline-block' : 'block', verticalAlign: 'middle' }}
    />
  );
}

/* ---------- 図形・手書き線（段落の上端を基準に絶対配置） ---------- */
function AnchorView({ a, env }: { a: SummaryAnchor; env: SummaryEnv }) {
  if (!env.stage) return null;
  const left = a.rx ? a.x - env.originX : a.x;
  const z = a.z === -1 ? 0 : 2;
  if (a.k === 'img') {
    if (a.src === 'image35.png') {
      return (
        <div style={{ position: 'absolute', left, top: a.y, width: a.w, height: a.h, zIndex: z }}>
          <PeriodicTableSvg width={a.w} height={a.h} />
        </div>
      );
    }
    return (
      <img
        src={summaryMediaUrl(a.src)}
        alt=""
        draggable={false}
        decoding="async"
        style={{ position: 'absolute', left, top: a.y, width: a.w, height: a.h, maxWidth: 'none', zIndex: z }}
      />
    );
  }
  if (a.k === 'ink') {
    return (
      <svg
        width={Math.max(a.w, 1)}
        height={Math.max(a.h, 1)}
        overflow="visible"
        style={{ position: 'absolute', left, top: a.y, overflow: 'visible', zIndex: z, pointerEvents: 'none' }}
        aria-hidden="true"
      >
        <path d={a.ink.d} fill="none" stroke={`#${a.ink.color}`} strokeWidth={Math.max(a.ink.width, 0.9)} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return <ShapeView s={a} env={env} left={left} z={z} />;
}

function ShapeView({ s: s0, env, left, z }: { s: SummaryShape; env: SummaryEnv; left: number; z: number }) {
  const ins = s0.ins ?? [7.2, 3.6, 7.2, 3.6];
  const marginX = s0.rx ? s0.x : env.originX + s0.x;
  // 文字入りの図形がページ右端からはみ出す場合は、文章が切れないよう幅を詰める
  const s: SummaryShape =
    s0.bl && s0.bl.length > 0 && !s0.rot && marginX + s0.w > PAGE_PT
      ? { ...s0, w: Math.max(70, PAGE_PT - marginX - 1) }
      : s0;
  const inner: SummaryEnv = {
    ...env,
    stage: true,
    kf: 1,
    inBox: true,
    inCell: false,
    availPt: Math.max(20, s.w - ins[0] - ins[2]),
    originX: marginX + ins[0],
  };
  return (
    <div
      style={{
        position: 'absolute',
        left,
        top: s.y,
        width: s.w,
        height: s.h,
        zIndex: z,
        transform: s.rot ? `rotate(${s.rot}deg)` : undefined,
        textIndent: 0,
        pointerEvents: s.bl ? 'auto' : 'none',
      }}
    >
      <ShapeGeometry s={s} />
      {s.bl && s.bl.length > 0 && (
        <EnvContext.Provider value={inner}>
          <div
            style={{
              position: 'absolute',
              inset: 0,
              padding: `${ins[1]}px ${ins[2]}px ${ins[3]}px ${ins[0]}px`,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: s.va === 'ctr' ? 'center' : s.va === 'b' ? 'flex-end' : 'flex-start',
              color: s.tc ? `#${s.tc}` : undefined,
              boxSizing: 'border-box',
            }}
          >
            <Blocks blocks={s.bl} />
          </div>
        </EnvContext.Provider>
      )}
    </div>
  );
}

/* ---------- 表 ---------- */
const BD = '1px solid #1f2937';

function cellBorder(tbl: SummaryTable, c: SummaryCell): CSSProperties {
  const st: CSSProperties = {};
  const all = tbl.bd === 'all';
  const b = c.bd ?? {};
  const side = (name: 'Top' | 'Bottom' | 'Left' | 'Right', ...keys: string[]) => {
    const v = keys.map(k => b[k]).find(x => x !== undefined);
    const on = v === undefined ? all : v === 1;
    (st as Record<string, unknown>)[`border${name}`] = on ? BD : 'none';
  };
  side('Top', 'top');
  side('Bottom', 'bottom');
  side('Left', 'left', 'start');
  side('Right', 'right', 'end');
  return st;
}

function TableView({ t }: { t: SummaryTable }) {
  const env = useEnv();
  const total = t.cols.reduce((a, b) => a + b, 0) || 1;
  const k = env.stage ? 1 : env.ratio;
  const single = t.cols.length === 1;
  const cellKf = !env.stage && t.cols.length >= 3 ? env.kf * 0.93 : env.kf;
  const offs: number[] = [];
  t.cols.reduce((acc, w, i) => ((offs[i] = acc), acc + w), 0);
  const scale = env.stage ? 1 : Math.min(1, env.availPt / total);
  return (
    <table
      data-chem-table
      style={{
        width: env.stage ? total : '100%',
        tableLayout: 'fixed',
        borderCollapse: 'collapse',
        borderSpacing: 0,
        margin: single ? '2px 0 4px' : '2px 0 6px',
        background: 'transparent',
      }}
    >
      <colgroup>
        {t.cols.map((w, i) => (
          <col key={i} style={{ width: env.stage ? w : `${(w / total) * 100}%` }} />
        ))}
      </colgroup>
      <tbody>
        {t.rows.map((r, ri) => (
          <tr key={ri} style={env.stage && r.h ? { height: r.h } : undefined}>
            {r.cells.map((c, ci) => {
              const cellW = t.cols.slice(c.gi, c.gi + c.cs).reduce((a, b) => a + b, 0) * scale;
              const inner: SummaryEnv = {
                ...env,
                kf: cellKf,
                inCell: true,
                availPt: Math.max(20, cellW - 10.8),
                originX: env.originX + (offs[c.gi] ?? 0) + 5.4,
              };
              return (
                <td
                  key={ci}
                  colSpan={c.cs > 1 ? c.cs : undefined}
                  rowSpan={c.rs && c.rs > 1 ? c.rs : undefined}
                  style={{
                    ...cellBorder(t, c),
                    background: c.bg ? `#${c.bg}` : undefined,
                    verticalAlign: c.va === 'center' ? 'middle' : c.va === 'bottom' ? 'bottom' : 'top',
                    padding: env.stage ? '0 5.4px' : `${3 * k + 1}px ${Math.max(4, 5.4 * k)}px`,
                    position: 'relative',
                    overflow: env.stage ? 'visible' : undefined,
                  }}
                >
                  <EnvContext.Provider value={inner}>
                    <Blocks blocks={c.bl} />
                  </EnvContext.Provider>
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/* ---------- ブロック列 ---------- */
export function Blocks({ blocks }: { blocks: readonly SummaryBlock[] }) {
  return (
    <>
      {blocks.map((b, i) => (
        <Fragment key={i}>
          <BlockView b={b} />
        </Fragment>
      ))}
    </>
  );
}

function BlockView({ b }: { b: SummaryBlock }) {
  const env = useEnv();
  if (b.t === 'sp') return env.stage ? <div style={{ height: b.h }} aria-hidden="true" /> : null;
  if (b.t === 'p') return <ParaView p={b} />;
  if (b.t === 'tbl') return <TableView t={b} />;
  // cv: 図のまとまり（ステージ）
  return <StageView blocks={b.flow} fw={b.fw} />;
}

/** 図のあるまとまり：docx と同じ座標（幅 523.3pt）に並べ、ページ幅に合わせて縮尺する */
export function StageView({ blocks, fw = PAGE_PT }: { blocks: readonly SummaryBlock[]; fw?: number }) {
  const env = useContext(EnvContext);
  const outer = env.availPt * env.ratio;
  const zoom = Math.min(1.6, outer / fw);
  const inner: SummaryEnv = { ...env, stage: true, kf: 1, ratio: 1, inBox: false, inCell: false, availPt: fw, originX: env.originX };
  return (
    <div data-chem-stage style={{ width: outer, maxWidth: '100%', margin: '2px 0 6px', position: 'relative', isolation: 'isolate' }}>
      <div style={{ width: fw, zoom, position: 'relative' }}>
        <EnvContext.Provider value={inner}>
          <Blocks blocks={blocks} />
        </EnvContext.Provider>
      </div>
    </div>
  );
}

/** 最上位ブロック 1 個。図のあるものはステージ、それ以外は折り返し表示 */
export function TopBlock({ b }: { b: SummaryBlock }) {
  if (b.t === 'cv') return <StageView blocks={b.flow} fw={b.fw} />;
  if (isStageBlock(b)) return <StageView blocks={[b]} fw={b.t === 'tbl' ? Math.max(PAGE_PT, b.cols.reduce((a, c) => a + c, 0)) : PAGE_PT} />;
  return <BlockView b={b} />;
}
