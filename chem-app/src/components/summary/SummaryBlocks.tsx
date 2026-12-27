/**
 * まとめプリント（docx を文字起こししたデータ）を、アプリの部品（文字・表・SVG）で描く。
 * ページ画像は使わない。
 *  - 文章・表 …… 画面幅に合わせて折り返す（文字は読みやすい大きさ）
 *  - 図（図形・吹き出し・矢印・手書き線）…… docx の座標どおりのステージに置き、幅に合わせて縮尺
 */
import { createPortal } from 'react-dom';
import { BookOpen, ZoomIn } from 'lucide-react';
import { Fragment, useContext, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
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
import { Figure } from './figures/registry';
import { Particles } from './figures/lab';
import { GorohBox, PeriodicTableSvg, VideoLink } from './summaryNative';
import { ShapeGeometry } from './summaryShapes';
import { NativeFigure, NoteBox, StateChangeDiagram } from './summaryFigures';
import { hasText as hasTextPara, runsText, isFigureBlock, isStateChangeTable, nativeFigureKind, noteShapes, shapeText, splitFigureFlow } from './summaryClassify';

const PAGE_PT = 523.3;

import { C, JP_WRAP } from './summaryTheme';
import { headingText, labelKind, parseHeading, parseLead, type HeadingParts, type LabelKind, type LeadLabel } from '../../chemistry/summaryHeadings';
import { splitBoxes } from '../../chemistry/summaryPaginate';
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

/** 作図（座標が意味を持つ図）を含むブロックだけを「ステージ」で表示する。それ以外は通常の折り返し表示。 */
function isStageBlock(b: SummaryBlock): boolean {
  return isFigureBlock(b);
}

/* ---------- 文字 ---------- */
function fontPx(sz: number, env: SummaryEnv): number {
  if (env.stage) return sz;
  return Math.max(11, Math.min(sz, 18) * env.kf);
}

/** 式を、括弧の外にある「=」「⇔」の直前で分ける（短い式はそのまま） */
function splitTex(tex: string): string[] {
  if (tex.length < 48) return [tex];
  const out: string[] = [];
  let depth = 0;
  let from = 0;
  for (const m of tex.matchAll(/\\left|\\right|\\[{}]|[{}]|=|⇔/g)) {
    const t = m[0];
    if (t === '{' || t === '\\left') depth += 1;
    else if (t === '}' || t === '\\right') depth -= 1;
    else if ((t === '=' || t === '⇔') && depth === 0 && tex.slice(from, m.index).trim()) {
      out.push(tex.slice(from, m.index));
      from = m.index;
    }
  }
  out.push(tex.slice(from));
  return out;
}

/** 例題・解答・例・覚え方・Point のラベルは、どのページでも同じ形にする */
function labelOf(r: SummaryRun | undefined): { kind: LabelKind; text: string } | null {
  if (!r || !('t' in r) || !(r.bd || r.sh)) return null;
  const kind = labelKind(r.t);
  return kind ? { kind, text: r.t.replace(/^[\u3000 ]+|[\u3000 ]+$/g, '') } : null;
}

const FORMULA_BREAK = /([A-Za-z0-9)）\]］⁺⁻↑↓])(?=[+＋→](?:\d*[A-Z（(［[]|$))/g;

function RunView({ run, env }: { run: SummaryRun; env: SummaryEnv }) {
  // 文章だけが数式として入っている部分は、本文と同じ文字で出す（そこだけ大きくならないように）
  const textOnly = 'm' in run && !run.disp && !env.stage ? run.m.match(/^\\text\{([^{}\\]*)\}$/) : null;
  if (textOnly) return <span style={{ fontSize: fontPx(run.sz ?? 10.5, env) }}>{textOnly[1]}</span>;
  if ('m' in run) {
    // 全角の括弧に \left / \right が付いていると KaTeX が読めないので、半角の括弧に直して組む
    const raw = run.m.replace(/\\left\s*（/g, '\\left(').replace(/\\right\s*）/g, '\\right)');
    const tex = run.b ? `\\boldsymbol{${raw}}` : raw;
    const fs = fontPx(run.sz, env);
    // 長い式は「＝」「⇔」の前で区切って組み、狭い画面では式の切れ目で折り返せるようにする（横スクロールさせない）
    const parts = !env.stage ? splitTex(tex) : [tex];
    const body = (
      <>
        {parts.map((part, i) => {
          const math = (
            <span
              // ぶら下げインデント（text-indent）が式の中まで効くと文字が重なるので打ち消す
              style={{ fontSize: fs, textIndent: 0, display: run.disp ? 'block' : 'inline-block', textAlign: run.disp ? 'center' : undefined }}
              // 分けた別行立ての式は、行間が空きすぎないように行内の組版（大きさは別行立て）にする
              dangerouslySetInnerHTML={{ __html: run.disp && parts.length > 1 ? renderLatex(`\\displaystyle ${part}`, { displayMode: false }) : renderLatex(part, { displayMode: Boolean(run.disp) }) }}
            />
          );
          return (
            <Fragment key={i}>
              {i > 0 && !run.disp && <wbr />}
              {/* 幅の広い別行立ての式は、右端が切れないように画面幅まで縮める */}
              {run.disp && !env.stage ? <FitLine minScale={0.55} deps={[part, fs]}>{math}</FitLine> : math}
            </Fragment>
          );
        })}
      </>
    );
    // 分数などの式にも、本文と同じ下線と赤シートを効かせる
    const lined = run.u ? <span style={{ display: 'inline-block', textIndent: 0, borderBottom: '2px solid #1F1B24' }}>{body}</span> : body;
    return run.h ? <Mask>{lined}</Mask> : lined;
  }
  if ('img' in run) {
    return <ImageView img={run.img} env={env} inline />;
  }
  const t = run as SummaryTextRun;
  const label = env.stage ? null : labelOf(t);
  if (label) return <LeadChip kind={label.kind} label={label.text} />;
  // 「────」の区切りは、文字のままだと2行に割れるので1本の線にする
  if (!env.stage && /^[─―]{6,}$/.test(t.t.trim())) return <span aria-hidden style={{ display: 'block', borderTop: `1px solid ${C.lineStrong}`, margin: '4px 0' }} />;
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
    style.textDecorationStyle = 'solid';
    style.textDecorationColor = t.h ? '#1F1B24' : undefined;
    style.textDecorationThickness = t.u === 't' ? Math.max(2, base * 0.12) : Math.max(1.5, base * 0.1);
    style.textUnderlineOffset = '0.2em';
    style.textDecorationSkipInk = 'none';
  }
  if (t.st) deco.push('line-through');
  if (deco.length) style.textDecorationLine = deco.join(' ');
  if (t.sh) style.background = '#E7E6E6';
  if (t.hl) style.background = HL[t.hl] ?? t.hl;
  if (t.bd) {
    style.border = '1px solid #3B3640';
    style.padding = '0 0.28em';
    style.borderRadius = 3;
    style.background = style.background ?? '#fff';
  }
  if ((t as SummaryTextRun & { gl?: 1 }).gl && !env.stage) {
    // 「＝…」の補足は本文より少し小さく・淡く。1行に収まらないときは、まとまりのまま次の行へ
    style.whiteSpace = 'nowrap';
    style.fontSize = base * 0.88;
    style.color = style.color ?? C.muted;
    style.display = 'inline-block';
    style.fontWeight = 500;
    style.marginLeft = '0.45em';
    style.fontFeatureSettings = '"palt" 0';
  }
  // 用語・ラベルは途中で折り返さない（「ケルビ／ン」のような割れ方を防ぐ）
  if ((t.h || t.bd) && !env.stage && !/.[+＋→]/.test(t.t) && t.t.length <= (env.inCell ? 4 : 10)) {
    style.whiteSpace = 'nowrap';
    if (t.bd) style.display = 'inline-block';
  }
  // ぶら下げインデントが囲み文字などの中まで効くと、枠と文字がずれる
  if (style.display === 'inline-block') style.textIndent = 0;
  // 下付き・上付きだけが次の行に落ちないよう、直前の文字とつなぐ
  // 長い反応式は、化学式の途中ではなく「+」「→」の前で折り返す
  let inner: ReactNode = env.stage ? t.t : t.v ? `\u2060${t.t}` : t.t.replace(FORMULA_BREAK, '$1\u200B');
  if (t.rb) inner = <ruby>{t.t}<rt style={{ fontSize: base * 0.5 }}>{t.rb}</rt></ruby>;
  // 下線つきの上付き・下付きは、下線を本文の位置に引く（符号に線が重なると「＝」に見える）
  if (t.v && t.u) {
    inner = <span style={{ fontSize: base * 0.68, verticalAlign: style.verticalAlign, lineHeight: 0 }}>{inner}</span>;
    style.fontSize = base;
    delete style.verticalAlign;
    delete style.lineHeight;
  }
  const node = t.h ? <Mask style={style}>{inner}</Mask> : <span style={style}>{inner}</span>;
  // 「+」「→」で始まる部分の前は折り返せる（折り返し禁止の枠の外に切れ目を置く）
  return !env.stage && !t.v && /^[+＋→]\d*[A-Z（(［[]/.test(t.t) ? <><wbr />{node}</> : node;
}

/** 続けて囲み文字になっている部分は、1つの枠にまとめる（下付き・上付きごとに枠が割れないように） */
function renderRuns(runs: readonly SummaryRun[], env: SummaryEnv): ReactNode[] {
  const boxed = (r: SummaryRun | undefined): r is SummaryTextRun => !!r && 't' in r && Boolean(r.bd) && !labelOf(r);
  const out: ReactNode[] = [];
  for (let i = 0; i < runs.length; i++) {
    const group: SummaryTextRun[] = [];
    for (let j = i; !env.stage && boxed(runs[j]); j++) group.push(runs[j] as SummaryTextRun);
    if (group.length < 2) {
      out.push(<RunView key={i} run={runs[i]} env={env} />);
      continue;
    }
    const short = group.reduce((n, r) => n + r.t.length, 0) <= 14;
    out.push(
      <span
        key={i}
        style={{ border: '1px solid #3B3640', borderRadius: 3, padding: '0 0.28em', textIndent: 0, boxDecorationBreak: 'clone', WebkitBoxDecorationBreak: 'clone', ...(short ? { display: 'inline-block', whiteSpace: 'nowrap' } : {}) }}
      >
        {group.map((r, k) => <RunView key={k} run={{ ...r, bd: undefined }} env={env} />)}
      </span>,
    );
    i += group.length - 1;
  }
  return out;
}

function lineHeightOf(p: SummaryPara, env: SummaryEnv): string | number {
  if (!env.stage) return env.inCell ? 1.5 : 1.58;
  if (env.inBox) return 1.32;
  const sz = p.msz;
  return `${sz > 14 ? Math.ceil((sz * 1.15) / 18) * 18 : 18}px`;
}

/** 見出しの大きさ（pt 相当。fontPx で画面の倍率がかかる） */
const HEAD_SZ = { part: 15.6, sec: 13.6, sub: 12.5 } as const;

function prepRuns(p: SummaryPara, env: SummaryEnv): SummaryRun[] {
  if (env.stage) return p.r;
  const runs = p.r.map(r => ({ ...r })) as SummaryRun[];
  // 見出しは Word の飾り（囲み罫・二重線）をやめ、アプリの見出しの大きさ・太さにそろえる
  if (p.h && !env.inCell) {
    for (const r of runs) {
      if (!('t' in r)) continue;
      delete r.bd;
      delete r.u;
      r.b = 1;
      if (!r.v) r.sz = HEAD_SZ[p.h];
    }
  }
  // 「❶　用語」の全角空白は、アプリの表示では狭い空きに
  for (const r of runs) {
    if ('t' in r && !r.h) r.t = r.t.replace(/^([❶-❿①-⑳➀-➉])[\u3000 ]+$/, '$1\u2009');
  }
  // 同じ書式で続いている文字は1つにまとめる（Word の編集履歴で細切れになっているため）
  for (let i = runs.length - 2; i >= 0; i--) {
    const a = runs[i], b = runs[i + 1];
    if ('t' in a && 't' in b && !a.h && !b.h && !a.rb && !b.rb) {
      const { t: _ta, ...ka } = a;
      const { t: _tb, ...kb } = b;
      if (JSON.stringify(ka) === JSON.stringify(kb)) {
        a.t += b.t;
        runs.splice(i + 1, 1);
      }
    }
  }
  // 「＝…」「⇒…」など行末の補足は、手前の空白を詰め、折り返すときも「＝」の直前でまとめて次の行へ送る
  for (const r of runs) {
    if ('t' in r && !r.h) r.t = r.t.replace(/[\u3000 ]+(?=[＝⇒])/g, ' ');
  }
  {
    for (let i = 0; i < runs.length; i++) {
      const r = runs[i];
      if (!('t' in r) || r.h || r.v || i !== runs.length - 1) continue;
      const m = r.t.match(/^(.*?[^＝⇒\s]) ?([＝⇒][^＝⇒]{1,18})$/);
      if (m && !m[1].includes('\n')) {
        const tail = { ...r, t: m[2], gl: 1 } as SummaryTextRun & { gl?: 1 };
        r.t = m[1];
        runs.splice(i + 1, 0, tail);
        i++;
      }
    }
  }
  // Word の位置合わせ用の空白は、アプリの表示では不要（字下げ・桁揃えをやめる）
  for (const r of runs) {
    if ('t' in r && !r.h) r.t = r.t.replace(/[\u3000 ]{3,}/g, '\u3000');
  }
  // 「用語…説明　用語…説明」と1行に並んでいる定義は、定義ごとに行を分ける
  if (!env.inCell) {
    for (let i = 0; i + 2 < runs.length; i++) {
      const a = runs[i], b = runs[i + 1], c = runs[i + 2];
      if ('t' in a && !a.h && /[^\u3000 ][\u3000 ]+$/.test(a.t) && 't' in b && b.h && 't' in c && /^…/.test(c.t)) {
        a.t = a.t.replace(/[\u3000 ]+$/, '\n');
      }
    }
  }
  const first = runs[0];
  if (first && 't' in first && !first.h && !p.al) first.t = first.t.replace(/^[\u3000 ]+/, '');
  if (env.inCell) {
    const last = runs[runs.length - 1];
    if (last && 't' in last) last.t = last.t.replace(/[\u3000 ]+$/, '');
  }
  return runs;
}

/** 「①」「・」「※」「例)」などで始まる行は、折り返し時だけ頭をそろえる（ぶら下げ） */
const MARKER_RE = /^(?:[①-⑳❶-❿➀-➉・※●○■□▶▷◆◇]|\(\d+\)|（\d+）|例[)）]|\d+[.．、])/;
function hangOf(p: SummaryPara): number {
  const r0 = p.r[0];
  if (!r0 || !('t' in r0)) return 0;
  const m = r0.t.replace(/^[\u3000 ]+/, '').match(MARKER_RE);
  if (!m) return 0;
  return m[0].length >= 2 ? 1.45 : 1.0;
}

/** 図形の「四角形に回り込む」指定：左右に寄った図形は片側だけ避け、図の途中にあるものは本文を図の下へ送る */
function wrapSpacers(sh: readonly SummaryAnchor[], env: SummaryEnv): ReactNode {
  const wraps = sh.filter(a => a.wrap === 1 && (a.k === 'shape' || a.k === 'img') && a.w > 6 && a.h > 6);
  if (wraps.length === 0) return null;
  const lefts = wraps.map(a => (a.rx ? a.x - env.originX : a.x));
  const middle = wraps.some((a, i) => lefts[i] > 40 && lefts[i] + a.w < env.availPt - 40);
  if (middle) {
    const bottom = Math.max(...sh.filter(a => a.k !== 'ink').map(a => a.y + a.h)) + 2;
    return <span key="wrap-all" aria-hidden="true" data-chem-spacer style={{ float: 'left', width: env.availPt, height: bottom, pointerEvents: 'none' }} />;
  }
  return wraps.map((a, i) => {
    const left = lefts[i];
    const right = left + a.w / 2 > env.availPt / 2;
    const width = right ? Math.max(0, env.availPt - left + 4) : Math.max(0, left + a.w + 4);
    return (
      <span
        key={`wrap${i}`}
        aria-hidden="true"
        data-chem-spacer
        style={{ float: right ? 'right' : 'left', width, height: Math.max(0, a.y + a.h + 2), pointerEvents: 'none' }}
      />
    );
  });
}

/**
 * 1行で読ませたい短い行は、画面幅に合わせて文字をわずかに縮めて1行に収める。
 * 縮めすぎて読みにくくなる場合（minScale 未満）だけ、通常どおり折り返す。
 */
function FitLine({ minScale, minPx = 0, deps, children }: { minScale: number; minPx?: number; deps: readonly unknown[]; children: ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    const host = el?.parentElement;
    if (!el || !host) return;
    const range = document.createRange();
    const textWidth = () => {
      range.selectNodeContents(el);
      // ページ全体を縮小しているときは、画面上の幅を CSS の幅に戻してから比べる
      const scale = host.offsetWidth ? host.getBoundingClientRect().width / host.offsetWidth : 1;
      return range.getBoundingClientRect().width / (scale || 1);
    };
    const run = () => {
      // 1) 折り返す状態で、置ける幅を測る
      el.style.zoom = '';
      el.style.whiteSpace = '';
      const cs = getComputedStyle(host);
      const cw = host.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      if (cw <= 0) return;
      // 2) 折り返さない状態で、1行にしたときの幅を測る
      el.style.whiteSpace = 'nowrap';
      let w = textWidth();
      if (w <= cw + 0.5) {
        el.style.whiteSpace = '';
        return;
      }
      // 3) 縮める。縮小後の実測幅が置ける幅を超えるなら、収まるまで少しずつ追加で縮める
      let z = 1;
      const fontPx = parseFloat(getComputedStyle(el).fontSize) || 13;
      let prev = Infinity;
      for (let i = 0; i < 14 && w > cw + 0.5; i++) {
        // 文字サイズは整数px付近に丸められて、幅が段階的にしか変わらないことがある。変わらないときは強めに縮める
        z *= w >= prev - 0.01 ? 0.97 : (cw / w) * 0.995;
        if (z < minScale || (minPx > 0 && z * fontPx < minPx)) break;
        el.style.zoom = String(Math.floor(z * 1000) / 1000);
        prev = w;
        w = textWidth();
      }
      if (z < minScale || (minPx > 0 && z * fontPx < minPx) || w > cw + 0.5) {
        el.style.zoom = '';
        el.style.whiteSpace = '';
      }
    };
    run();
    let dead = false;
    // Webフォントの読み込みや表示の確定で幅が変わるので、あとからも測り直す
    const again = () => {
      if (!dead) run();
    };
    void document.fonts?.ready.then(again);
    document.fonts?.addEventListener('loadingdone', again);
    const timers = [250, 900, 2200].map(ms => window.setTimeout(again, ms));
    const ro = new ResizeObserver(again);
    ro.observe(host);
    return () => {
      dead = true;
      ro.disconnect();
      document.fonts?.removeEventListener('loadingdone', again);
      timers.forEach(t => window.clearTimeout(t));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return (
    <span ref={ref} style={{ display: 'block', contain: 'inline-size' }}>
      {children}
    </span>
  );
}

/** 「重要事項①」「聞かれること②」は、番号ラベル＋テーマ名の2段に組む */
function HeadingCard({ h, level }: { h: HeadingParts; level: 'sec' | 'sub' | 'part' }) {
  const imp = h.kind === 'imp';
  return (
    <div
      data-chem-para={level}
      data-chem-heading={h.kind}
      style={{
        display: 'flow-root',
        clear: 'both',
        margin: '12px 0 7px',
        padding: '6px 10px 7px',
        borderRadius: 10,
        background: imp ? C.navy : C.tint,
        color: imp ? '#fff' : C.ink,
        textIndent: 0,
      }}
    >
      <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 700, lineHeight: 1.4, color: imp ? '#E8D9C4' : '#8A4B4B' }}>
        {h.no !== null && (
          <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minWidth: 18, height: 18, borderRadius: 999, background: imp ? '#fff' : '#8A4B4B', color: imp ? C.navy : '#fff', fontWeight: 800 }}>
            {h.no}
          </span>
        )}
        {h.label}
      </span>
      <span style={{ display: 'block', marginTop: 2, fontSize: 15, fontWeight: 800, lineHeight: 1.4, ...JP_WRAP }}>{h.title}</span>
    </div>
  );
}

const LEAD_STYLE: Record<LabelKind, CSSProperties> = {
  question: { background: C.navy, color: '#fff' },
  answer: { background: '#FCE7E7', color: '#8A2E2E' },
  sample: { background: C.tint, color: C.ink, border: `1px solid ${C.lineStrong}` },
  memo: { background: '#FFF4D6', color: '#7A4E00', border: '1px solid #E6C673' },
  point: { background: C.navy, color: '#fff' },
};

function LeadChip({ kind, label }: { kind: LabelKind; label: string }) {
  return (
    <span
      data-chem-lead={kind}
      style={{ display: 'inline-block', marginRight: 6, padding: '0 7px', borderRadius: 6, fontSize: 12, fontWeight: 800, lineHeight: '19px', textIndent: 0, verticalAlign: '1px', whiteSpace: 'nowrap', ...LEAD_STYLE[kind] }}
    >
      {label === 'Point' && <BookOpen size={11} color="#F6D9A8" aria-hidden="true" style={{ display: 'inline', verticalAlign: '-1px', marginRight: 4 }} />}
      {label}
    </span>
  );
}

function ParaView({ p }: { p: SummaryPara }) {
  return p.fig ? <Figure id={p.fig} /> : <ParaText p={p} />;
}

function ParaText({ p }: { p: SummaryPara }) {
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
    marginTop: p.sb ? (env.stage ? p.sb * k : Math.min(p.sb * k, 5)) : 0,
    marginBottom: p.sa ? (env.stage ? p.sa * k : Math.min(p.sa * k, 3)) : 0,
    lineHeight: lineHeightOf(p, env),
    whiteSpace: env.noFit ? 'nowrap' : 'pre-wrap',
    overflowWrap: 'anywhere',
    ...(env.stage ? { wordBreak: 'normal' as const } : JP_WRAP),
    textAlign: p.al === 'c' || startsSpaced ? 'center' : p.al === 'r' ? 'right' : p.al === 'j' && env.stage ? 'justify' : 'left',
    position: sh.length ? 'relative' : undefined,
    // 行末に残る下線つきの空白が、紙の外まで伸びないようにする
    overflowX: !env.stage && !sh.length && p.r.some(r => 't' in r && r.u) && !p.r.some(r => 'm' in r) ? 'clip' : undefined,
    minHeight: env.stage && !hasText ? lineHeightOf(p, env) : undefined,
  };
  if (env.stage) {
    if (p.li) style.paddingLeft = p.li * k;
    if (p.fi) style.textIndent = p.fi * k;
  } else {
    const hang = hangOf(p);
    if (hang) {
      style.paddingLeft = `${hang}em`;
      style.textIndent = `${-hang}em`;
    }
  }
  if (p.bb) {
    style.borderBottom = `1.5px solid ${C.lineStrong}`;
    style.paddingBottom = 4;
  }
  if (!env.stage && !env.inCell && p.h) {
    // アプリの読み物画面と同じ見出し（大見出し＝ローズの縦線／重要事項＝点線の下線／小見出し＝くすんだ紫）
    style.color = C.ink;
    style.fontWeight = 800;
    style.lineHeight = 1.4;
    style.whiteSpace = 'nowrap';
    style.letterSpacing = '-0.04em';
    if (p.h === 'part') {
      style.background = '#FBF0EE';
      style.borderRadius = '0 10px 10px 0';
      style.paddingTop = 6;
      style.paddingBottom = 6;
      style.borderLeft = `4px solid ${C.rose}`;
      style.paddingLeft = 10;
      style.margin = '4px 0 10px';
      style.color = C.ink;
    } else if (p.h === 'sec') {
      style.borderBottom = `1.5px dashed ${C.dash}`;
      style.paddingBottom = 5;
      style.margin = '14px 0 8px';
    } else {
      style.margin = (env.depth ?? 0) > 0 ? '8px 0 3px' : '12px 0 5px';
    }
  } else if (p.h === 'part') {
    style.fontSize = fontPx(headSz, env);
    style.fontWeight = 800;
    style.color = C.ink;
  }
  // 見出しは必ず1行（長ければ文字を縮める）。「第1部　物質の構成　　　　1、物質の構成」は区切りの空白を詰めて1行にする
  let eyebrow: SummaryRun[] | null = null;
  let bodyRuns = runs;
  if (!env.stage && !env.inCell && p.h === 'part') {
    bodyRuns = bodyRuns.map(r => ('t' in r ? { ...r, t: r.t.replace(/[\u3000 ]{3,}/g, '　') } : r));
  }
  if (!env.stage && !env.inCell && (p.h === 'sub' || p.h === 'sec')) {
    // 「②　～単体と元素の識別～」のような区切りの空白は1つにして、見出しを必ず1行に収める
    bodyRuns = bodyRuns.map(r => ('t' in r ? { ...r, t: r.t.replace(/[\u3000 ]{2,}/g, ' ').replace(/([①-⑳➀-➉⓵-⓿❶-❿⑴-⒇])[\u3000 ]+(?=～)/g, '$1 ') } : r));
  }
  // 「例題1」「〈解答〉」などの行頭は、チップにして本文と区別する
  let lead: LeadLabel | null = null;
  let leadKind: LabelKind | null = null;
  const head0 = bodyRuns[0];
  if (!env.stage && !p.h && head0 && 't' in head0) {
    const boxedLabel = labelOf(head0);
    if (boxedLabel) {
      // 囲みのラベルは RunView がチップにする。直後の位置合わせ用の空白だけ詰める
      leadKind = boxedLabel.kind;
      while (bodyRuns.length > 1 && 't' in bodyRuns[1] && !bodyRuns[1].h && /^[\u3000 ]*$/.test(bodyRuns[1].t)) bodyRuns = [bodyRuns[0], ...bodyRuns.slice(2)];
      bodyRuns = bodyRuns.map((r, i) => (i === 1 && 't' in r && !r.h ? { ...r, t: r.t.replace(/^[\u3000 ]+/, '') } : r));
    } else if (!head0.h) {
      lead = parseLead(head0.t);
      if (lead) {
        leadKind = lead.kind;
        bodyRuns = [{ ...head0, t: head0.t.slice(lead.cut) }, ...bodyRuns.slice(1)].filter(r => !('t' in r) || r.t !== '');
      }
    }
    if (leadKind) {
      style.paddingLeft = undefined;
      style.textIndent = undefined;
      if (leadKind === 'answer') {
        style.borderTop = `1.5px dashed ${C.dash}`;
        style.paddingTop = 6;
        style.marginTop = 8;
      } else if (leadKind === 'question') {
        style.marginTop = 8;
      }
    }
  }
  const isFlowFloat = !env.stage && fl.length > 0;
  const blockFloats = isFlowFloat && (!hasText || !!p.h || env.availPt * env.ratio < 250);
  const floats = isFlowFloat && !blockFloats ? fl : [];
  const video = fl.some(f => f.src === 'image1.png');
  const goroh = fl.some(f => f.src === 'image6.png');
  const normalFl = fl.filter(f => f.src !== 'image1.png' && f.src !== 'image6.png');
  const flowNotes = !env.stage ? noteShapes(sh) : [];
  const flowImgs = !env.stage ? sh.filter((a): a is SummaryImage => a.k === 'img' && !['image1.png', 'image6.png', 'image35.png'].includes(a.src)) : [];
  if (!env.stage && !hasText && fl.length === 0 && flowNotes.length === 0 && flowImgs.length === 0 && !p.bb) return null;
  const plain = bodyRuns.map(r => ('t' in r ? r.t : 'XX')).join('');
  const hasGloss = bodyRuns.some(r => (r as { gl?: 1 }).gl);
  const lineEnv: SummaryEnv = hasGloss ? { ...env, kf: env.kf * 0.93 } : env;
  // 行ごとに文字の大きさがばらつかないよう、縮めるのはごくわずか（それで入らなければ普通に折り返す）
  const fitMin = p.h ? 0.6 : plain.includes('～') ? 0.8 : hasGloss ? 0.86 : 0.93;
  const fitCand =
    !env.stage && !env.noFit && hasText && (p.h ? !eyebrow : fl.length === 0) && plain.length <= (p.h ? 60 : 44) && !plain.includes('\n') && !bodyRuns.some(r => 'img' in r || 'm' in r);
  // 1行に収めると読めないほど長い見出し（約27文字超）は、区切りの「～」の手前で2つの1行に分ける（文言はそのまま）
  let splitHead: SummaryRun[][] | null = null;
  if (fitCand && p.h && plain.length > 27 && env.availPt * env.ratio < 560) {
    let acc = 0;
    for (let i = 0; i < bodyRuns.length && !splitHead; i++) {
      const r = bodyRuns[i];
      if (!('t' in r)) {
        acc += 2;
        continue;
      }
      const at = r.t.indexOf('～', Math.max(0, 8 - acc));
      if (at > 0 && acc + at >= 8) {
        splitHead = [
          [...bodyRuns.slice(0, i), { ...r, t: r.t.slice(0, at) }],
          [{ ...r, t: r.t.slice(at) }, ...bodyRuns.slice(i + 1)],
        ];
      }
      acc += r.t.length;
    }
  }
  const leadChip = lead && <LeadChip kind={lead.kind} label={lead.label} />;
  const textNode = (
    <>
      {env.stage && wrapSpacers(sh, env)}
      {eyebrow && (
        <span style={{ display: 'block', fontSize: 12, fontWeight: 800, letterSpacing: '.04em', color: C.ink, marginBottom: 2 }}>
          {eyebrow.map((r, i) => ('t' in r ? <Fragment key={i}>{r.t}</Fragment> : null))}
        </span>
      )}
      {!fitCand && leadChip}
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
      {fitCand && splitHead ? (
        splitHead.map((part, pi) => (
          <FitLine key={pi} minScale={fitMin} minPx={9.5} deps={[env.kf, env.availPt, env.redSheet, env.inCell]}>
            {pi === 0 && leadChip}
            {renderRuns(part, lineEnv)}
          </FitLine>
        ))
      ) : fitCand ? (
        <FitLine minScale={fitMin} minPx={p.h ? 9.5 : 0} deps={[env.kf, env.availPt, env.redSheet, env.inCell]}>
          {leadChip}
          {renderRuns(bodyRuns, lineEnv)}
        </FitLine>
      ) : (
        renderRuns(bodyRuns, lineEnv)
      )}
      {!hasText && env.stage ? '\u200b' : null}
    </>
  );
  void floats;
  // 「定期テスト・入試に出やすいこと」は、見出しの指定がない囲み行も含めて同じカードにする
  const headText = !env.stage && !env.inCell && p.h !== 'part' && !sh.length && !fl.length ? headingText(runs) : null;
  const heading = headText ? parseHeading(headText) : null;
  if (heading) return <HeadingCard h={heading} level={p.h && p.h !== 'part' ? p.h : 'sub'} />;
  return (
    <>
      <div style={style} data-chem-para={p.h} data-split={splitHead ? 1 : undefined} hidden={!env.stage && !hasText && fl.length === 0 && !p.bb ? true : undefined}>
        {sh.length > 0 && env.stage ? <div style={{ position: 'relative', zIndex: 1 }}>{textNode}</div> : textNode}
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
      {!env.stage && hasText && (flowNotes.length > 0 || flowImgs.length > 0) && null}
      {!env.stage && <FlowNotes notes={flowNotes} imgs={flowImgs} env={env} />}
      {video && <VideoLink />}
      {goroh && <GorohBox />}
      {!env.stage && normalFl.length > 0 && !blockFloats && <div style={{ clear: 'both' }} />}
    </>
  );
}

/** 吹き出し・枠などの注記と、段落に添えられた画像を、本文の直後に積む（位置の再現はしない） */
function FlowNotes({ notes, imgs, env }: { notes: SummaryShape[]; imgs: SummaryImage[]; env: SummaryEnv }) {
  if (notes.length === 0 && imgs.length === 0) return null;
  const isTag = (s: SummaryShape) => shapeText(s).length <= 12 && (s.bl ?? []).length <= 1;
  const tags = notes.filter(isTag);
  const boxes = notes.filter(s => !isTag(s));
  return (
    <div style={{ display: 'block', clear: 'both', textIndent: 0 }}>
      {imgs.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 8, margin: '4px 0' }}>
          {imgs.map((im, i) => (
            <ZoomImg key={i} im={im} env={env} />
          ))}
        </div>
      )}
      {tags.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '2px 6px', margin: '2px 0' }}>
          {tags.map((s, i) => (
            <NoteBox key={i} s={s} tag />
          ))}
        </div>
      )}
      {boxes.map((s, i) => (
        <NoteBox key={i} s={s} />
      ))}
    </div>
  );
}

/** 小さく表示された図は、タップすると画面いっぱいに拡大して見られる */
function ZoomImg({ im, env }: { im: SummaryImage; env: SummaryEnv }) {
  const [open, setOpen] = useState(false);
  const src = summaryMediaUrl(im.src);
  // 横長の大きな図は、画面の幅に合わせると字が読めないので、大きく出して指で動かせるようにする
  const pan = im.w >= 300 && im.w / im.h >= 1.7;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="図を拡大"
        style={{ position: 'relative', display: 'block', maxWidth: '100%', padding: 0, border: 0, background: 'none', cursor: 'zoom-in', lineHeight: 0 }}
      >
        <img
          src={src}
          alt=""
          width={Math.round(im.w)}
          height={Math.round(im.h)}
          draggable={false}
          loading="lazy"
          decoding="async"
          style={{ width: Math.min(im.w * env.ratio, env.availPt * env.ratio), maxWidth: '100%', height: 'auto', display: 'block' }}
        />
        <span
          aria-hidden="true"
          style={{ position: 'absolute', right: 0, bottom: 0, width: 22, height: 22, borderRadius: 999, background: 'rgba(15,23,42,.72)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
        >
          <ZoomIn size={13} />
        </span>
      </button>
      {open &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            onClick={() => setOpen(false)}
            // 図を指で動かすときに、下のページがめくれないようにする
            onTouchStart={e => e.stopPropagation()}
            onTouchEnd={e => e.stopPropagation()}
            style={{
              filter: env.redSheet ? 'none' : 'grayscale(1)', position: 'fixed', inset: 0, zIndex: 80, background: 'rgba(15,23,42,.78)', display: 'flex', flexDirection: 'column',
              alignItems: 'center', justifyContent: 'center', gap: 8, padding: 12, cursor: 'zoom-out',
            }}
          >
            <div data-chem-zoom style={{ maxWidth: '100%', maxHeight: '86vh', overflow: 'auto', background: '#fff', borderRadius: 12, padding: 8 }}>
              <img
                src={src}
                alt=""
                style={pan ? { display: 'block', width: Math.round(im.w * 1.8), maxWidth: 'none', height: 'auto' } : { display: 'block', width: '100%', maxHeight: '82vh', objectFit: 'contain' }}
              />
            </div>
            <span style={{ color: '#fff', fontSize: 12, fontWeight: 700 }}>{pan ? '横にスライドして見られます・タップで閉じる' : 'タップで閉じる'}</span>
          </div>,
          document.body,
        )}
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
  // 流し込み表示では、ある程度の大きさの図はタップで拡大できるようにする（細かいラベルが読めるように）
  // 文中の画像でも、横いっぱいの図（フローチャートなど）は拡大できるようにする
  if (!env.stage && img.w >= (inline ? 200 : 50) && img.h >= 40) return <ZoomImg im={img} env={env} />;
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
  // 文字のない大きな塗りつぶし図形（図の外枠・背景）は、ほかの図形や文字を隠さないよう最背面に置く
  const backdrop = a.k === 'shape' && !a.rot && !(a.bl && a.bl.length) && Boolean(a.fill) && a.w > 150 && a.h > 100;
  const z = a.z === -1 || backdrop ? 0 : 2;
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
const BD_APP = `1px solid ${C.lineStrong}`;

function cellBorder(tbl: SummaryTable, c: SummaryCell, line: string): CSSProperties {
  const st: CSSProperties = {};
  const all = tbl.bd === 'all';
  const b = c.bd ?? {};
  const side = (name: 'Top' | 'Bottom' | 'Left' | 'Right', ...keys: string[]) => {
    const v = keys.map(k => b[k]).find(x => x !== undefined);
    const on = v === undefined ? all : v === 1;
    (st as Record<string, unknown>)[`border${name}`] = on ? line : 'none';
  };
  side('Top', 'top');
  side('Bottom', 'bottom');
  side('Left', 'left', 'start');
  side('Right', 'right', 'end');
  return st;
}

/* ---------- アプリ向けの表（行ごとのカード） ---------- */
const plainOf = (bl: readonly SummaryBlock[]): string =>
  bl.map(b => (b.t === 'p' ? runsText(b).replace(/[\u3000 ]+/g, ' ').trim() : b.t === 'sp' ? '' : '■■■■■■■■■■■■■■■■')).join('').trim();

interface CardModel {
  group: SummaryBlock[] | null;
  head: SummaryTable['rows'][number] | null;
  body: SummaryCell[][];
}

/** 縦結合の「グループ名」列つき（同素体のスコップ など）を、グループ名＋行ごとの [項目, 説明] に直す */
function cardModel(t: SummaryTable): CardModel | null {
  const n = t.cols.length;
  if (n < 2 || (n > 4 && !t.wide) || t.rows.length < 2) return null;
  const c0 = t.rows[0].cells[0];
  if (n === 3 && (c0.rs ?? 1) === t.rows.length && t.rows.length >= 2) {
    const body = t.rows.map((r, i) => (i === 0 ? r.cells.slice(1) : r.cells));
    if (body.some(r => r.length !== 2 || r.some(c => c.cs > 1 || (c.rs ?? 1) > 1))) return null;
    return { group: c0.bl, head: null, body };
  }
  for (const r of t.rows) {
    if (r.cells.length !== n) return null;
    if (r.cells.some(c => c.cs > 1 || (c.rs ?? 1) > 1)) return null;
  }
  const head = headerRow(t);
  const rows = (head ? t.rows.slice(1) : t.rows).map(r => r.cells);
  if (rows.length === 0) return null;
  return { group: null, head, body: rows };
}

/** セルの中に、複数列の表が入っているか（細い列の中に表が入ると1文字ずつ折れる） */
const hasGrid = (bl: readonly SummaryBlock[]) => bl.some(b => b.t === 'tbl' && b.cols.length >= 2);

/** Word の中央寄せは項目ごとにばらつくので、カードでは左寄せにそろえる。行頭の空白による中央寄せも外す（文字は変えない） */
const alignLeft = (bl: SummaryBlock[]): SummaryBlock[] =>
  bl.map(x =>
    x.t === 'p'
      ? { ...x, al: undefined, r: x.r.map((run, i) => (i === 0 && 't' in run ? { ...run, t: run.t.replace(/^[\u3000 ]+/, '') } : run)) }
      : x,
  );

/** 見出し行と1行ずつの「1項目1枚のカード」に分ける */
const toWideCards = (t: SummaryTable, rows: SummaryTable['rows']): SummaryBlock[] => {
  const [head, ...body] = rows.map(r => ({ cells: r.cells.map((c, gi) => ({ ...c, gi, bl: alignLeft(c.bl) })) }));
  return body.map(row => ({ t: 'tbl', wide: 1, bd: t.bd, cols: head.cells.map(() => 1), rows: [head, row] }));
};

/** カードの中の表は、行ごとのカードに分ける（表1つが1画面より高くなっても、ページをまたげるように） */
function splitInnerTables(blocks: readonly SummaryBlock[]): SummaryBlock[] {
  return blocks.flatMap((b): SummaryBlock[] => {
    if (b.t !== 'tbl' || b.card || b.wide || b.box !== undefined || !isCardTable(b)) return [b];
    const m = cardModel(b);
    return m?.head ? toWideCards(b, b.rows) : [b];
  });
}

/** 列が細くて文が詰まる「項目＋説明」型の表か（Word の列幅は使わず、カードに組み直す） */
export function isCardTable(t: SummaryTable): boolean {
  if (t.card || t.wide) return true;
  const m = cardModel(t);
  if (!m) return false;
  if (m.body.some(r => r.slice(1).some(c => hasGrid(c.bl)))) return true;
  const first = m.body.map(r => plainOf(r[0].bl).length);
  const rest = m.body.flatMap(r => r.slice(1).map(c => plainOf(c.bl).length));
  const avg = (a: number[]) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
  // 2列で説明がとても長い表は、見出し列が少し長くても、見出し→全幅の本文にする（1文字ずつの折り返しを防ぐ）
  if (t.cols.length === 2 && m.head && Math.max(...first) <= 40 && avg(rest) >= 60) return true;
  return Math.max(...first) <= 16 && avg(rest) >= 14;
}

/** 先頭行が「列の見出し」だけ（短い文字のみ）なら、その行を返す */
function headerRow(t: SummaryTable) {
  const r0 = t.rows[0];
  if (!r0 || t.rows.length < 2) return null;
  // 2列の表で色の付いた行は、少し長くても見出し行
  const max = r0.cells.length === 2 && r0.cells.every(c => c.bg) ? 40 : 14;
  const ok = r0.cells.every(c => c.bl.every(b => b.t === 'p') && plainOf(c.bl).length <= max);
  return ok && r0.cells.some(c => plainOf(c.bl) !== '') ? r0 : null;
}

/**
 * 作図（座標で組む図）のまとまりが1画面より高くなるとスクロールになるので、
 * 「例N」の見出し段落ごとに別のまとまりへ分ける（組み直せる図は分けない）。
 */
export function splitCanvases(blocks: readonly SummaryBlock[]): SummaryBlock[] {
  const out: SummaryBlock[] = [];
  const isExample = (b: SummaryBlock) => {
    if (b.t !== 'p') return false;
    const r0 = b.r[0];
    return Boolean(r0 && 't' in r0 && r0.bd && /^例\d/.test(r0.t));
  };
  for (const b of blocks) {
    if (b.t !== 'cv' || nativeFigureKind(b) || b.flow.length < 6) {
      out.push(b);
      continue;
    }
    const chunks: SummaryBlock[][] = [[]];
    for (const x of b.flow) {
      const cur = chunks[chunks.length - 1];
      if (isExample(x) && cur.some(y => y.t === 'p' && (y.sh?.length ?? 0) > 0)) chunks.push([x]);
      else cur.push(x);
    }
    for (const flow of chunks) if (flow.length) out.push({ ...b, flow });
  }
  return out;
}

/**
 * スマホでは1文字ずつ折れてしまう5列の表（物質の種類・正塩の種類）は、1項目1枚のカードに組み替える。
 * 「物質の種類」の表は項目が横に並んでいるので、縦横を入れ替える。文言はそのまま。
 */
export function splitWideTables(blocks: readonly SummaryBlock[]): SummaryBlock[] {
  return blocks.flatMap((b): SummaryBlock[] => {
    if (b.t === 'cv') return [{ ...b, flow: splitWideTables(b.flow) }];
    if (b.t !== 'tbl') return [b];
    const title = b.rows[0] ? plainOf(b.rows[0].cells[0].bl) : '';
    const n = b.cols.length;
    const plainGrid = b.rows.every(r => r.cells.length === n && r.cells.every(c => c.cs === 1 && (c.rs ?? 1) === 1));
    const target = (n === 5 && /^((物質|正塩)の)?種類$/.test(title)) || (n === 3 && title === '価数');
    if (!plainGrid || !target) {
      return [{ ...b, rows: b.rows.map(r => ({ ...r, cells: r.cells.map(c => ({ ...c, bl: splitWideTables(c.bl) })) })) }];
    }
    const grid = b.rows.map(r => r.cells);
    const rows = title === '物質の種類' ? grid[0].map((_, k) => grid.map(r => r[k])) : grid;
    return toWideCards(b, rows.map(cells => ({ cells })));
  });
}

/**
 * 「項目＋説明」型の表は、カード（行）ごと、さらに「見出し＋最初の列」「次の列…」の断片に分ける。
 * 1枚のカードが1画面より高くなっても、ページをまたいで表示できる（スクロールさせないため）。
 */
export function splitCardTables(blocks: readonly SummaryBlock[]): SummaryBlock[] {
  const out: SummaryBlock[] = [];
  /** 1行ぶんのカードを断片にする。hd は表の見出しにあたる行（次のカードと同じページに置く） */
  const emit = (t: SummaryTable, row0: SummaryTable['rows'][number], head: SummaryTable['rows'][number] | null, hd = false) => {
    // セルの中の入れ子の枠（原油の分留 など）や表も断片に分け、ページをまたげるようにする
    const row = { ...row0, cells: row0.cells.map((c, k) => (k > 0 ? { ...c, bl: splitInnerTables(splitBoxes(c.bl)) } : c)) };
    const parts: { k: number; b: number }[] = [{ k: 0, b: -1 }];
    row.cells.forEach((c, k) => {
      if (k > 0) c.bl.forEach((_, bi) => parts.push({ k, b: bi }));
    });
    parts.forEach((pt, i) =>
      out.push({ ...t, card: 1, cpart: { i, n: parts.length, ...pt, ...(hd ? { hd: 1 as const } : {}) }, rows: head ? [head, row] : [row] }),
    );
  };
  for (const b of blocks) {
    if (b.t !== 'tbl' || b.card || b.wide) {
      out.push(b);
      continue;
    }
    const m = cardModel(b);
    if (!m) {
      liftGridRows(b, out, row => emit(b, row, null));
      continue;
    }
    if (!isCardTable(b)) {
      out.push(b);
      continue;
    }
    if (m.group) {
      // グループ名（同素体のスコップ など）は見出しとして単独の断片にする
      out.push({ ...b, card: 1, cpart: { i: 0, n: 1, k: -2, b: -1 }, rows: [{ cells: [{ gi: 0, cs: 1, bl: m.group }] }] });
      m.body.forEach(cells => emit(b, { cells }, null));
    } else {
      const head = m.head ? b.rows[0] : null;
      const rows = head ? b.rows.slice(1) : b.rows;
      // 「○○周りの化合物｜性質・特徴…」のような短い1行目は、表の見出し
      const titleRow = !head && rows.length > 1 && rows[0].cells.every(c => c.bl.every(x => x.t === 'p') && plainOf(c.bl).length <= 40);
      rows.forEach((row, i) => emit(b, row, head, titleRow && i === 0));
    }
  }
  return out;
}

/**
 * 結合セルがあってカードにできない表は、表の入った行だけをカードに抜き出す（lift）。
 * 抜き出す行の前後は、表のまま out に残す。
 */
function liftGridRows(t: SummaryTable, out: SummaryBlock[], lift: (row: SummaryTable['rows'][number]) => void) {
  const liftable = (r: SummaryTable['rows'][number]) =>
    t.cols.length === 2 && r.cells.length === 2 && r.cells.every(c => c.cs === 1 && (c.rs ?? 1) === 1) && hasGrid(r.cells[1].bl);
  let rest: SummaryTable['rows'] = [];
  let until = 0;
  let lifted = false;
  t.rows.forEach((row, i) => {
    if (i >= until && liftable(row)) {
      if (rest.length) out.push({ ...t, rows: rest });
      rest = [];
      lift(row);
      lifted = true;
    } else rest.push(row);
    for (const c of row.cells) until = Math.max(until, i + (c.rs ?? 1));
  });
  if (!lifted) out.push(t);
  else if (rest.length) out.push({ ...t, rows: rest });
}

/** カード1枚を分けた断片（見出し／各列）。断片をつなげると1枚のカードに見える */
function CardPiece({ t }: { t: SummaryTable }) {
  const env = useEnv();
  const { i: pi, n, k, b: bi } = t.cpart as NonNullable<SummaryTable['cpart']>;
  const hasHead = t.rows.length === 2;
  const row = t.rows[t.rows.length - 1];
  const head = hasHead ? t.rows[0] : null;
  const inner: SummaryEnv = { ...env, inCell: false, depth: (env.depth ?? 0) + 1, availPt: Math.max(120, env.availPt - 24), originX: 0 };
  const fs = Math.max(11, 9 * env.kf);
  const first = pi === 0;
  const last = pi === n - 1;
  const edge = `1px solid ${C.line}`;
  const box: CSSProperties = {
    borderLeft: edge,
    borderRight: edge,
    borderTop: first ? edge : undefined,
    borderBottom: last ? edge : undefined,
    borderRadius: `${first ? 12 : 0}px ${first ? 12 : 0}px ${last ? 12 : 0}px ${last ? 12 : 0}px`,
    background: '#fff',
    margin: `${first ? 6 : 0}px 0 ${last ? 8 : 0}px`,
    overflow: 'hidden',
    boxShadow: last ? '0 1px 2px rgba(60,50,30,.06)' : undefined,
  };
  if (k === -2) {
    return (
      <p data-chem-cardgroup style={{ margin: '4px 0 0', fontWeight: 800, fontSize: fs * 1.15, color: C.muted }}>
        <span style={{ display: 'inline-block', width: 4, height: '1em', background: C.rose, borderRadius: 2, marginRight: 6, verticalAlign: '-2px' }} />
        {plainOf(row.cells[0].bl)}
      </p>
    );
  }
  if (first) {
    const title = row.cells[0];
    return (
      <section data-chem-cardpiece style={box}>
        <header style={{ padding: '5px 12px', background: title.bg ? `#${title.bg}` : C.tint, borderBottom: last ? undefined : `1px solid ${C.line}`, fontWeight: 800, color: C.ink }}>
          <EnvContext.Provider value={{ ...inner, kf: env.kf * 1.04 }}>
            <Blocks blocks={title.bl} />
          </EnvContext.Provider>
        </header>
      </section>
    );
  }
  const c = row.cells[k];
  const label = head && bi === 0 ? plainOf(head.cells[k].bl) : '';
  return (
    <section data-chem-cardpiece style={box}>
      <div style={{ padding: `${pi === 1 || bi === 0 ? 5 : 1}px 12px ${last ? 8 : 1}px` }}>
        {label && (
          <span style={{ display: 'inline-block', fontSize: fs, fontWeight: 700, color: C.ink, background: C.tint, borderRadius: 6, padding: '0 6px', marginBottom: 1 }}>
            {label}
          </span>
        )}
        <EnvContext.Provider value={inner}>
          <Blocks blocks={[c.bl[bi]]} />
        </EnvContext.Provider>
      </div>
    </section>
  );
}

/** 列の多い表の1項目：見出しの下に「項目名｜内容」を横に並べる */
function WideCard({ t }: { t: SummaryTable }) {
  const env = useEnv();
  const [head, row] = t.rows;
  const [title, ...cols] = row.cells;
  const inner: SummaryEnv = { ...env, inCell: true, availPt: Math.max(120, env.availPt - 110), originX: 0 };
  const fs = Math.max(11, 9 * env.kf);
  return (
    <section data-chem-cards style={{ border: `1px solid ${C.line}`, borderRadius: 12, background: '#fff', overflow: 'hidden', margin: '6px 0 8px', textAlign: 'left' }}>
      <header style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '5px 10px', background: C.tint, borderBottom: `1px solid ${C.line}`, fontWeight: 800, color: C.ink }}>
        <span style={{ flexShrink: 0, fontSize: fs * 0.9, color: C.muted }}>{plainOf(head.cells[0].bl)}</span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <EnvContext.Provider value={inner}>
            <Blocks blocks={title.bl} />
          </EnvContext.Provider>
        </div>
      </header>
      <dl style={{ display: 'grid', gridTemplateColumns: 'max-content minmax(0, 1fr)', gap: '4px 10px', margin: 0, padding: '6px 10px 8px', alignItems: 'baseline' }}>
        {cols.map((c, i) => (
          <Fragment key={i}>
            <dt style={{ fontSize: fs, fontWeight: 700, color: C.ink, background: C.tint, borderRadius: 6, padding: '0 6px', justifySelf: 'start' }}>{plainOf(head.cells[i + 1].bl)}</dt>
            <dd style={{ margin: 0, minWidth: 0 }}>
              <EnvContext.Provider value={inner}>
                <Blocks blocks={c.bl} />
              </EnvContext.Provider>
            </dd>
          </Fragment>
        ))}
      </dl>
    </section>
  );
}

function CardTable({ t }: { t: SummaryTable }) {
  const env = useEnv();
  if (t.cpart) return <CardPiece t={t} />;
  if (t.wide) return <WideCard t={t} />;
  const model = cardModel(t) as CardModel;
  const { head, group } = model;
  const body = model.body.map(cells => ({ cells }));
  const inner: SummaryEnv = { ...env, inCell: false, availPt: Math.max(120, env.availPt - 24), originX: 0 };
  const fs = Math.max(11, 9 * env.kf);
  return (
    <div data-chem-cards style={{ display: 'grid', gap: 8, margin: '6px 0 10px' }}>
      {group && (
        <p style={{ margin: '2px 0 0', fontWeight: 800, fontSize: fs * 1.15, color: C.muted }}>
          <span style={{ display: 'inline-block', width: 4, height: '1em', background: C.rose, borderRadius: 2, marginRight: 6, verticalAlign: '-2px' }} />
          {plainOf(group)}
        </p>
      )}
      {body.map((r, ri) => {
        const [title, ...cols] = r.cells;
        const labelOf = (ci: number) => (head ? plainOf(head.cells[ci + 1].bl) : '');
        const short = cols.map(c => c.bl.every(b => b.t === 'p') && plainOf(c.bl).length <= 12 && plainOf(c.bl).length > 0);
        return (
          <section
            key={ri}
            style={{ border: `1px solid ${C.line}`, borderRadius: 12, background: '#fff', overflow: 'hidden', boxShadow: '0 1px 2px rgba(60,50,30,.06)' }}
          >
            <header style={{ padding: '6px 12px', background: title.bg ? `#${title.bg}` : C.tint, borderBottom: `1px solid ${C.line}`, fontWeight: 800, color: C.ink }}>
              <EnvContext.Provider value={{ ...inner, kf: env.kf * 1.04 }}>
                <Blocks blocks={title.bl} />
              </EnvContext.Provider>
            </header>
            <div style={{ padding: '8px 12px 10px', display: 'grid', gap: 8 }}>
              {short.some(Boolean) && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 14px' }}>
                  {cols.map((c, ci) =>
                    short[ci] ? (
                      <div key={ci} style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                        {labelOf(ci) && <span style={{ fontSize: fs, fontWeight: 700, color: C.ink, background: C.tint, borderRadius: 6, padding: '0 6px' }}>{labelOf(ci)}</span>}
                        <EnvContext.Provider value={inner}>
                          <span style={{ fontWeight: 600 }}><Blocks blocks={c.bl} /></span>
                        </EnvContext.Provider>
                      </div>
                    ) : null,
                  )}
                </div>
              )}
              {cols.map((c, ci) =>
                short[ci] ? null : (
                  <div key={ci}>
                    {labelOf(ci) && (
                      <span style={{ display: 'inline-block', fontSize: fs, fontWeight: 700, color: C.ink, background: C.tint, borderRadius: 6, padding: '0 6px', marginBottom: 2 }}>
                        {labelOf(ci)}
                      </span>
                    )}
                    <EnvContext.Provider value={inner}>
                      <Blocks blocks={c.bl} />
                    </EnvContext.Provider>
                  </div>
                ),
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}

/** 「化学式／（色）」の組を横に並べた罫線なしの表。空のセルは数えない */
function colorItems(t: SummaryTable) {
  if (t.bd === 'all' || t.cols.length < 3) return null;
  const cells = t.rows.flatMap(r => r.cells).filter(c => plainOf(c.bl).trim() !== '');
  const ok =
    cells.length >= 3 &&
    cells.every(c => c.bl.length === 2 && c.bl.every(b => b.t === 'p') && /^\s*（[^（）]{1,8}）\s*$/.test(plainOf([c.bl[1]])));
  return ok ? cells : null;
}

/** 列幅に押し込まず、画面の幅に合わせて折り返す（「（白色）」が途中で折れない） */
function ColorList({ cells }: { cells: NonNullable<ReturnType<typeof colorItems>> }) {
  const env = useEnv();
  const inner: SummaryEnv = { ...env, inCell: true, availPt: 120, originX: 0 };
  return (
    <div data-chem-colors style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(88px, 1fr))', gap: 5, margin: '3px 0 9px' }}>
      {cells.map((c, i) => (
        <div key={i} style={{ minWidth: 0, border: `1px solid ${C.line}`, borderRadius: 10, background: '#fff', padding: '3px 4px', whiteSpace: 'nowrap' }}>
          <EnvContext.Provider value={inner}>
            <Blocks blocks={c.bl} />
          </EnvContext.Provider>
        </div>
      ))}
    </div>
  );
}

function TableView({ t }: { t: SummaryTable }) {
  const env = useEnv();
  const colors = env.stage ? null : colorItems(t);
  if (colors) return <ColorList cells={colors} />;
  if (!env.stage && isCardTable(t)) return <CardTable t={t} />;
  const app = !env.stage;
  // アプリ表示では細すぎる列（縦に1文字ずつ折り返す原因）に下限を設ける
  const rawTotal = t.cols.reduce((a, b) => a + b, 0) || 1;
  const cols = app && t.cols.length >= 2 ? t.cols.map(w => Math.max(w, rawTotal * (t.cols.length <= 4 ? 0.2 : 0.1))) : t.cols;
  const total = cols.reduce((a, b) => a + b, 0) || 1;
  const single = t.cols.length === 1;
  // 1列だけの罫線つき表（Point 枠・まとめ枠）は、アプリの囲みカードにする
  const box = app && single && t.bd === 'all' && t.rows.length >= 1;
  const cellKf = app && t.cols.length >= 3 ? env.kf * 0.93 : env.kf;
  const offs: number[] = [];
  cols.reduce((acc, w, i) => ((offs[i] = acc), acc + w), 0);
  const scale = env.stage ? 1 : Math.min(1, env.availPt / total);
  const depth = env.depth ?? 0;
  if (box) {
    const inner: SummaryEnv = { ...env, inCell: false, depth: depth + 1, availPt: Math.max(60, env.availPt - 14), originX: env.originX + 7 };
    const seg = t.seg ?? 'only';
    const top = seg === 'only' || seg === 'first';
    const bottom = seg === 'only' || seg === 'last';
    const R = depth === 0 ? 14 : 10;
    const edge = `1px solid ${C.line}`;
    return (
      <div
        data-chem-box
        data-seg={seg}
        style={{
          display: 'flow-root',
          margin: `${top ? (depth === 0 ? 8 : 5) : 0}px 0 ${bottom ? (depth === 0 ? 10 : 5) : 0}px`,
          padding: `${top ? (depth === 0 ? 8 : 5) : 0}px ${depth === 0 ? 7 : 6}px ${bottom ? (depth === 0 ? 7 : 4) : 0}px ${depth === 0 ? 9 : 7}px`,
          borderRadius: `${top ? R : 0}px ${top ? R : 0}px ${bottom ? R : 0}px ${bottom ? R : 0}px`,
          background: depth === 0 ? '#FFFCF4' : '#fff',
          borderTop: top ? edge : undefined,
          borderBottom: bottom ? edge : undefined,
          borderRight: edge,
          borderLeft: `3px solid ${depth === 0 ? C.navy : C.rose}`,
          boxShadow: depth === 0 && bottom ? '0 1px 2px rgba(60,50,30,.07)' : undefined,
        }}
      >
        {t.rows.map((r, ri) =>
          r.cells.map((c, ci) => (
            <EnvContext.Provider key={`${ri}-${ci}`} value={inner}>
              <Blocks blocks={c.bl} />
            </EnvContext.Provider>
          )),
        )}
      </div>
    );
  }
  return (
    <table
      data-chem-table
      style={{
        width: env.stage ? total : '100%',
        tableLayout: 'fixed',
        borderCollapse: 'collapse',
        borderSpacing: 0,
        margin: single ? '2px 0 4px' : app ? `${!t.seg || t.seg === 'first' ? 8 : 0}px 0 ${!t.seg || t.seg === 'last' ? 10 : 0}px` : '2px 0 6px',
        background: 'transparent',
      }}
    >
      <colgroup>
        {cols.map((w, i) => (
          <col key={i} style={{ width: env.stage ? w : `${(w / total) * 100}%` }} />
        ))}
      </colgroup>
      <tbody>
        {t.rows.map((r, ri) => (
          <tr key={ri} style={env.stage && r.h ? { height: r.h } : undefined}>
            {r.cells.map((c, ci) => {
              const cellW = cols.slice(c.gi, c.gi + c.cs).reduce((a, b) => a + b, 0) * scale;
              const inner: SummaryEnv = {
                ...env,
                kf: cellKf,
                inCell: true,
                availPt: Math.max(20, cellW - 10.8),
                originX: env.originX + (offs[c.gi] ?? 0) + 5.4,
              };
              // 表の中の短い数値（0.44 など）は、途中で折り返さない
              const num = app && /^[-−+±]?[0-9０-９][0-9０-９.．,，\s]{0,7}$/.test(plainOf(c.bl).trim());
              return (
                <td
                  key={ci}
                  data-num={num ? '' : undefined}
                  colSpan={c.cs > 1 ? c.cs : undefined}
                  rowSpan={c.rs && c.rs > 1 ? c.rs : undefined}
                  style={{
                    ...cellBorder(t, c, env.stage ? BD : BD_APP),
                    ...(app && (t.seg === 'mid' || t.seg === 'last') ? { borderTop: 'none' } : null),
                    background: c.bg ? (env.stage ? `#${c.bg}` : c.bg === 'D1D1D1' ? C.tint : `#${c.bg}`) : undefined,
                    verticalAlign: c.va === 'center' ? 'middle' : c.va === 'bottom' ? 'bottom' : 'top',
                    padding: env.stage ? '0 5.4px' : num ? '6px 1px' : t.cols.length >= 5 ? '5px 4px' : '6px 8px',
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
/** 文字のない段落に図形だけが載っている連続部分（表のセルの中の矢印図・電子式など）を探す */
function drawingRunEnd(blocks: readonly SummaryBlock[], i: number): number {
  let j = i;
  let n = 0;
  while (j < blocks.length) {
    const b = blocks[j];
    if (b.t !== 'p' || hasTextPara(b)) break;
    const an = (b.sh ?? []).filter(a => a.k !== 'img' || (b.sh ?? []).some(o => o.k !== 'img'));
    if (an.length === 0) break;
    n += an.length;
    j++;
  }
  return n >= 4 ? j : i;
}

export function Blocks({ blocks }: { blocks: readonly SummaryBlock[] }) {
  const env = useEnv();
  const out: ReactNode[] = [];
  for (let i = 0; i < blocks.length; ) {
    const end = env.stage ? i : drawingRunEnd(blocks, i);
    if (end > i) {
      const run = blocks.slice(i, end);
      // 枠の中などで「cv」に包まれていない作図でも、組み直せる図（結合の流れ など）はHTMLの図にする
      const pseudo: SummaryBlock = { t: 'cv', fw: PAGE_PT, flow: [...run] };
      const nk = nativeFigureKind(pseudo);
      if (nk) {
        out.push(<NativeFigure key={i} kind={nk} b={pseudo} />);
        i = end;
        continue;
      }
      const right = Math.max(...run.flatMap(b => (b.t === 'p' ? b.sh ?? [] : []).map(a => a.x + a.w)));
      out.push(<StageView key={i} blocks={run} fw={Math.min(PAGE_PT, Math.max(220, Math.ceil(right) + 8))} />);
      i = end;
      continue;
    }
    out.push(
      <Fragment key={i}>
        <BlockView b={blocks[i]} />
      </Fragment>,
    );
    i++;
  }
  return <>{out}</>;
}

function BlockView({ b }: { b: SummaryBlock }) {
  const env = useEnv();
  if (b.t === 'sp') return env.stage ? <div style={{ height: b.h }} aria-hidden="true" /> : null;
  if (b.t === 'p') return <ParaView p={b} />;
  if (b.t === 'tbl') return <TableView t={b} />;
  // cv: 図のまとまり
  return <CanvasView b={b} />;
}

/** 図のまとまり：組み直せる図はHTMLで、座標が必要な作図だけステージで、それ以外は通常の文章＋注記で表示 */
function CanvasView({ b }: { b: Extract<SummaryBlock, { t: 'cv' }> }) {
  const env = useEnv();
  if (env.stage) return <StageView blocks={b.flow} fw={b.fw} />;
  const kind = nativeFigureKind(b);
  if (kind) {
    const { lead, trail } = splitFigureFlow(b.flow);
    return (
      <>
        <Blocks blocks={lead.filter(x => x.t === 'p')} />
        <NativeFigure kind={kind} b={b} />
        <Blocks blocks={trail} />
      </>
    );
  }
  if (isFigureBlock(b)) return <StageView blocks={b.flow} fw={b.fw} />;
  return <Blocks blocks={b.flow} />;
}

/** 図のあるまとまり：docx と同じ座標（幅 523.3pt）に並べ、ページ幅に合わせて縮尺する */
export function StageView({ blocks, fw = PAGE_PT }: { blocks: readonly SummaryBlock[]; fw?: number }) {
  const env = useContext(EnvContext);
  const [open, setOpen] = useState(false);
  const outer = env.availPt * env.ratio;
  const zoom = Math.min(1.6, outer / fw);
  const mk = (z: number): SummaryEnv => ({ ...env, stage: true, kf: 1, ratio: 1, inBox: false, inCell: false, availPt: fw, originX: env.originX });
  const inner = mk(zoom);
  const canZoom = zoom < 0.98;
  const clipRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const [fitH, setFitH] = useState<number | null>(null);
  // 回り込み用の見えない詰め物で縦に伸びた分を削り、実際に描かれた範囲に高さを合わせる
  useLayoutEffect(() => {
    const clip = clipRef.current;
    const root = innerRef.current;
    if (!clip || !root) return;
    const top = clip.getBoundingClientRect().top;
    let bottom = 0;
    root.querySelectorAll('*').forEach(el => {
      if (el.closest('[data-chem-spacer]')) return;
      const r = (el as HTMLElement).getBoundingClientRect();
      if (r.height > 0 || r.width > 0) bottom = Math.max(bottom, r.bottom - top);
    });
    const full = Math.max(clip.scrollHeight, clip.getBoundingClientRect().height);
    setFitH(bottom > 0 && bottom < full - 8 ? Math.ceil(bottom) + 4 : null);
  }, [blocks, zoom, fw, env.redSheet]);
  return (
    <div data-chem-stage style={{ width: outer, maxWidth: '100%', margin: '2px 0 6px', position: 'relative', isolation: 'isolate' }}>
      <div ref={clipRef} style={{ height: fitH ?? undefined, overflow: fitH ? 'hidden' : undefined }}>
      <div ref={innerRef} style={{ width: fw, zoom, position: 'relative' }}>
        <EnvContext.Provider value={inner}>
          <Blocks blocks={blocks} />
        </EnvContext.Provider>
      </div>
      </div>
      {canZoom && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="図を拡大"
          style={{
            display: 'flex', alignItems: 'center', gap: 4, margin: '4px 0 0 auto',
            padding: '4px 10px', borderRadius: 999, border: '1px solid #cbd5e1', background: 'rgba(255,255,255,.94)',
            color: '#334155', fontSize: 12, fontWeight: 700, boxShadow: '0 1px 3px rgba(0,0,0,.12)',
          }}
        >
          <ZoomIn size={14} />
          拡大
        </button>
      )}
      {open &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            style={{ filter: env.redSheet ? 'none' : 'grayscale(1)', position: 'fixed', inset: 0, zIndex: 80, background: 'rgba(15,23,42,.8)', display: 'flex', flexDirection: 'column' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', color: '#fff', fontSize: 13 }}>
              <span>ドラッグでスクロールできます</span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="閉じる"
                style={{ padding: '6px 14px', borderRadius: 999, background: '#fff', color: '#0f172a', fontWeight: 700, fontSize: 13, border: 0 }}
              >
                閉じる
              </button>
            </div>
            <div style={{ flex: 1, overflow: 'auto', margin: '0 8px 12px', background: '#fff', borderRadius: 12, padding: 8 }}>
              <div style={{ width: fw, zoom: Math.max(1.15, zoom * 1.8), position: 'relative', isolation: 'isolate' }}>
                <EnvContext.Provider value={mk(1)}>
                  <Blocks blocks={blocks} />
                </EnvContext.Provider>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}

/** 最上位ブロック 1 個。図のあるものはステージ、それ以外は折り返し表示 */
/** 三態の絵（画像）＋状態変化の図＋比較表を、縦に並べて表示 */
function StateChangeTable({ t }: { t: SummaryTable }) {
  const env = useEnv();
  const img = t.rows.flatMap(r => r.cells.flatMap(c => c.bl.flatMap(p => (p.t === 'p' ? (p.sh ?? []) : [])))).find((a): a is SummaryImage => a.k === 'img');
  const rest: SummaryTable = { ...t, rows: t.rows.slice(1) };
  return (
    <>
      <p style={{ margin: '6px 0 2px', fontWeight: 700, fontSize: fontPx(11, env) }}>粒子の関係と図</p>
      {img && <Particles />}
      <StateChangeDiagram />
      <TableView t={rest} />
    </>
  );
}

/** 表や図がシートの幅を超えるときだけ、そのブロックを縮めて収める（横にはみ出さない） */
function FitWidth({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    let dead = false;
    const run = () => {
      if (dead) return;
      el.style.zoom = '';
      // 数式などは縮めると置ける幅も変わるので、収まるまで繰り返す（下限 0.75）
      let z = 1;
      for (let i = 0; i < 5 && el.scrollWidth - el.clientWidth > 1 && z > 0.75; i++) {
        z = Math.max(0.75, Math.floor(z * (el.clientWidth / el.scrollWidth) * 995) / 1000);
        el.style.zoom = String(z);
      }
    };
    run();
    void document.fonts?.ready.then(run);
    const timers = [300, 1000, 2300].map(ms => window.setTimeout(run, ms));
    el.addEventListener('load', run, true);
    return () => {
      dead = true;
      timers.forEach(t => window.clearTimeout(t));
      el.removeEventListener('load', run, true);
    };
  });
  return (
    <div ref={ref} data-chem-fit style={{ display: 'flow-root' }}>
      {children}
    </div>
  );
}

export function TopBlock({ b }: { b: SummaryBlock }) {
  return (
    <FitWidth>
      <TopBlockBody b={b} />
    </FitWidth>
  );
}

function TopBlockBody({ b }: { b: SummaryBlock }) {
  if (b.t === 'cv') return <CanvasView b={b} />;
  if (b.t === 'tbl' && isStateChangeTable(b)) return <StateChangeTable t={b} />;
  // 表・段落は原則アプリの通常レイアウト。座標が意味を持つ作図（電子式・グラフなど）を含むものだけステージ。
  if (isStageBlock(b)) return <StageView blocks={[b]} fw={b.t === 'tbl' ? Math.max(PAGE_PT, b.cols.reduce((a, c) => a + c, 0)) : PAGE_PT} />;
  return <BlockView b={b} />;
}
