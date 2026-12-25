/**
 * 印刷レイアウトの座標に頼らず、アプリの通常レイアウト（HTML/CSS）で組み直した図と注記。
 * 文言・書式は docx の図形に入っているものをそのまま使う（言い換え・省略なし）。
 */
import type { CSSProperties, ReactNode } from 'react';
import { ArrowDown, ArrowLeft, ArrowLeftRight, ArrowRight } from 'lucide-react';
import type { SummaryBlock, SummaryShape } from '../../chemistry/summaryPrint.types';
import { EnvContext, useEnv } from './summaryEnv';
import { anchorsOf, shapeText, type NativeFigureKind } from './summaryClassify';
import { Blocks } from './SummaryBlocks';
import { C } from './summaryTheme';

const INK = C.ink;

/** 図形の中の文章（書式つき）を、折り返しレイアウトで表示 */
export function ShapeText({ s, align = 'center', nowrap = false }: { s: SummaryShape; align?: 'center' | 'left'; nowrap?: boolean }) {
  const env = useEnv();
  const inner = { ...env, stage: false, inBox: false, inCell: true, kf: align === 'left' ? env.kf * 0.9 : env.kf, noFit: nowrap, availPt: nowrap ? 400 : Math.max(60, s.w - 14) };
  return (
    <EnvContext.Provider value={inner}>
      <div style={{ textAlign: align, whiteSpace: nowrap ? 'nowrap' : undefined }}>
        <Blocks blocks={s.bl ?? []} />
      </div>
    </EnvContext.Provider>
  );
}

function shapesOf(b: SummaryBlock): SummaryShape[] {
  return anchorsOf(b).filter((a): a is SummaryShape => a.k === 'shape' && Boolean(a.bl && a.bl.length));
}

function pick(list: readonly SummaryShape[], pred: (t: string, s: SummaryShape) => boolean): SummaryShape | undefined {
  return list.find(s => pred(shapeText(s), s));
}

/** 角丸の見出しボックス（図の「名前」部分） */
function NameBox({ s, tone = 'plain', style }: { s?: SummaryShape; tone?: 'plain' | 'strong'; style?: CSSProperties }) {
  if (!s) return null;
  return (
    <div
      style={{
        border: `1.5px solid ${C.lineStrong}`,
        borderRadius: 999,
        background: tone === 'strong' ? C.tint : '#fff',
        padding: '2px 14px',
        minWidth: 'max-content',
        flexShrink: 0,
        whiteSpace: 'nowrap',
        boxShadow: '0 1px 2px rgba(60,50,30,.08)',
        ...style,
      }}
    >
      <ShapeText s={s} nowrap />
    </div>
  );
}

/* ───────── 枝分かれ（ツリー）: 分類図・物質量マップ共通 ───────── */
interface TNode {
  box?: SummaryShape;
  /** 箱のよこに添える文章（説明・例・換算式） */
  side?: (SummaryShape | undefined)[];
  /** 親との行き来を示す矢印（双方向） */
  swap?: boolean;
  kids?: TNode[];
}

function TreeItem({ n, last }: { n: TNode; last: boolean }) {
  return (
    <div style={{ position: 'relative', paddingLeft: 16, paddingTop: 4, paddingBottom: 4 }}>
      <span aria-hidden="true" style={{ position: 'absolute', left: 0, top: 0, height: last ? 22 : '100%', borderLeft: `2px solid ${INK}` }} />
      <span aria-hidden="true" style={{ position: 'absolute', left: 0, top: 22, width: 11, borderTop: `2px solid ${INK}` }} />
      <TreeBody n={n} />
    </div>
  );
}

function TreeBody({ n }: { n: TNode }) {
  const sides = (n.side ?? []).filter((x): x is SummaryShape => Boolean(x));
  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        {n.swap && <ArrowLeftRight size={16} aria-hidden="true" style={{ color: INK, flexShrink: 0 }} strokeWidth={2.4} />}
        <NameBox s={n.box} />
        {sides.length > 0 && (
          <div style={{ flex: '1 1 150px', minWidth: 0 }}>
            {sides.map((s, i) => (
              <ShapeText key={i} s={s} align="left" />
            ))}
          </div>
        )}
      </div>
      {n.kids && n.kids.length > 0 && (
        <div style={{ marginLeft: 10, marginTop: 3 }}>
          {n.kids.map((k, i) => (
            <TreeItem key={i} n={k} last={i === n.kids!.length - 1} />
          ))}
        </div>
      )}
    </>
  );
}

function Tree({ root }: { root: TNode }) {
  return (
    <div data-chem-figure style={{ margin: '6px 0 10px', padding: '8px 6px 4px', border: `1px solid ${C.line}`, borderRadius: 16, background: '#fff' }}>
      <TreeBody n={root} />
    </div>
  );
}

/** m1-1：物質の分類（純物質・混合物／単体・化合物） */
function NativeTree({ b }: { b: SummaryBlock }) {
  const L = shapesOf(b);
  const exact = (k: string) => pick(L, t => t === k);
  const starts = (k: string) => pick(L, t => t.startsWith(k));
  const root: TNode = {
    box: exact('物質'),
    kids: [
      {
        box: exact('純物質'),
        side: [starts('1種類の物質でできたもの')],
        kids: [
          { box: exact('単体'), side: [starts('1種類の元素でできたもの'), exact('酸素、窒素、鉄')] },
          { box: exact('化合物'), side: [starts('2種類以上の元素でできたもの'), exact('水、塩化ナトリウム')] },
        ],
      },
      {
        box: exact('混合物'),
        side: [starts('2種類以上の純物質でできたもの'), starts('空気、海水')],
      },
    ],
  };
  return <Tree root={root} />;
}

/** c1-1 / c1-3：物質量を中心にした換算の関係図 */
function NativeMol({ b }: { b: SummaryBlock }) {
  const L = shapesOf(b);
  const has = (k: string) => pick(L, t => t.includes(k));
  const root: TNode = {
    box: has('物質量'),
    kids: [
      { swap: true, box: has('標準状態での体積'), side: [has('22．4L')] },
      { swap: true, box: has('アボガドロ定数'), side: [has('6．0×10')] },
      {
        swap: true,
        box: pick(L, t => t.includes('質量') && t.includes('（g）')),
        side: [has('1mol＝M')],
        kids: [
          { swap: true, box: pick(L, t => t.includes('体積') && t.includes('mL')), side: [has('密度')] },
          { swap: true, box: pick(L, t => t.includes('質量') && t.includes('（kg）')), side: [has('1kg＝1000g')] },
        ],
      },
    ],
  };
  return <Tree root={root} />;
}

/** m3-2：原子・イオン・分子から結合・結晶への流れ */
function NativeBond({ b }: { b: SummaryBlock }) {
  const L = shapesOf(b);
  const byX = (k: string) => L.filter(s => shapeText(s) === k).sort((a, c) => a.x - c.x);
  const [atomM, atomN] = byX('原子');
  const metal = pick(L, t => t === '金属元素の原子');
  const nonmetal = pick(L, t => t === '非金属元素の原子');
  const cation = pick(L, t => t === '陽イオン');
  const anion = pick(L, t => t === '陰イオン');
  const mol = pick(L, t => t === '分子');
  const bm = pick(L, t => t === '金属結合');
  const bi = pick(L, t => t === 'イオン結合');
  const bv = pick(L, t => t === '分子間力');
  const bc = pick(L, t => t === '共有結合');
  const cell = (s: SummaryShape | undefined, col: string): ReactNode =>
    s ? <NameBox s={s} style={{ gridColumn: col, textAlign: 'center', minWidth: 0, padding: '2px 3px', overflow: 'hidden' }} /> : null;
  const arrow = (col: string): ReactNode => (
    <div aria-hidden="true" style={{ gridColumn: col, display: 'flex', justifyContent: 'center', padding: '2px 0' }}>
      <ArrowDown size={22} strokeWidth={3} style={{ color: INK }} />
    </div>
  );
  const env = useEnv();
  return (
    <EnvContext.Provider value={{ ...env, kf: env.kf * 0.82 }}>
    <div
      data-chem-figure
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(5, minmax(0, 1fr))',
        columnGap: 6,
        margin: '6px 0 10px',
        padding: '10px 6px',
        border: `1px solid ${C.line}`,
        borderRadius: 16,
        background: '#fff',
        alignItems: 'stretch',
      }}
    >
      {cell(metal, '1 / 3')}
      {cell(nonmetal, '3 / 6')}
      {arrow('1')}
      {arrow('2')}
      {arrow('3')}
      {arrow('4')}
      {arrow('5')}
      {cell(atomM, '1')}
      {cell(cation, '2')}
      {cell(anion, '3')}
      {cell(mol, '4')}
      {cell(atomN, '5')}
      {arrow('1')}
      {arrow('2 / 4')}
      {arrow('4')}
      {arrow('5')}
      {cell(bm, '1')}
      {cell(bi, '2 / 4')}
      {cell(bv, '4')}
      {cell(bc, '5')}
    </div>
    </EnvContext.Provider>
  );
}

export function NativeFigure({ kind, b }: { kind: NativeFigureKind; b: SummaryBlock }) {
  if (kind === 'tree') return <NativeTree b={b} />;
  if (kind === 'mol') return <NativeMol b={b} />;
  return <NativeBond b={b} />;
}

/* ───────── 注記（吹き出し・枠・補足）───────── */
const WEDGE = /wedge/;

/** 本文の直後に置く、補足ボックス（印刷では図形で本文の横に浮いていたもの） */
export function NoteBox({ s, tag = false }: { s: SummaryShape; tag?: boolean }) {
  const callout = WEDGE.test(s.g);
  const framed = Boolean(s.ln && s.ln !== 'FFFFFF');
  const base: CSSProperties = {
    margin: '4px 0 6px',
    padding: tag ? '2px 9px' : '6px 10px',
    borderRadius: tag ? 999 : 8,
    background: callout ? '#FFF7E0' : framed ? '#fff' : C.tint,
    border: callout ? '1px solid #EBC96B' : `1px solid ${framed ? C.lineStrong : C.line}`,
    borderLeft: tag ? undefined : callout ? '4px solid #E0A526' : framed ? `4px solid ${C.ink}` : `4px solid ${C.lineStrong}`,
  };
  return (
    <div style={tag ? { ...base, display: 'inline-block', margin: '2px 6px 4px 0' } : base} data-chem-note>
      <ShapeText s={s} align="left" nowrap={tag} />
    </div>
  );
}

/* ───────── 三態と状態変化（融解・凝固・蒸発・凝縮・昇華・凝華）───────── */
function StateBox({ label }: { label: string }) {
  return (
    <div style={{ border: `1.5px solid ${INK}`, borderRadius: 8, background: '#fff', padding: '8px 4px', textAlign: 'center', fontWeight: 800, fontSize: 16 }}>{label}</div>
  );
}

function StateArrows({ fwd, back }: { fwd: string; back: string }) {
  const lab: CSSProperties = { fontSize: 13, fontWeight: 800, textDecoration: 'underline', textUnderlineOffset: 3 };
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4, padding: '0 4px' }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', lineHeight: 1.1 }}>
        <span style={lab}>{fwd}</span>
        <ArrowRight size={26} strokeWidth={3} aria-hidden="true" />
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', lineHeight: 1.1 }}>
        <ArrowLeft size={26} strokeWidth={3} aria-hidden="true" />
        <span style={lab}>{back}</span>
      </div>
    </div>
  );
}

export function StateChangeDiagram() {
  const lab: CSSProperties = { fontSize: 13, fontWeight: 800, textDecoration: 'underline', textUnderlineOffset: 3 };
  return (
    <div data-chem-figure style={{ margin: '6px 0 8px', padding: '10px 8px', border: `1px solid ${C.line}`, borderRadius: 16, background: '#fff' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1.1fr) minmax(0,1fr) minmax(0,1.1fr) minmax(0,1fr)', alignItems: 'center' }}>
        <StateBox label="固体" />
        <StateArrows fwd="融解" back="凝固" />
        <StateBox label="液体" />
        <StateArrows fwd="蒸発" back="凝縮" />
        <StateBox label="気体" />
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-around', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: 13 }}>固体</span>
          <ArrowRight size={22} strokeWidth={3} aria-hidden="true" />
          <span style={{ fontSize: 13 }}>気体</span>
          <span style={lab}>昇華</span>
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: 13 }}>気体</span>
          <ArrowRight size={22} strokeWidth={3} aria-hidden="true" />
          <span style={{ fontSize: 13 }}>固体</span>
          <span style={lab}>凝華</span>
        </span>
      </div>
    </div>
  );
}
