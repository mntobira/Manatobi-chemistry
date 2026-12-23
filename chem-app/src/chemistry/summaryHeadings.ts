/**
 * まとめプリントの「見出し」「例題・解答」の行を、ラベル（チップ）と本文に分けて読む。
 * 文言は変えず、飾りの「～」や括弧だけをラベル表示に置き換える。
 */
import type { SummaryBlock, SummaryRun } from './summaryPrint.types';

export interface HeadingParts {
  kind: 'imp' | 'ask';
  label: string;
  no: number | null;
  title: string;
}

/** ①②…／❶❷…／➀➁…／➊➋…／⓵⓶… のどれでも 1〜10 の数にする */
export function circledNumber(ch: string): number | null {
  const c = ch.codePointAt(0) ?? 0;
  for (const base of [0x2460, 0x2776, 0x2780, 0x278a, 0x24f5]) {
    if (c >= base && c < base + 10) return c - base + 1;
  }
  return null;
}

const HEADING_RE = /^(重要事項|(?:(?:[（(]?定期テスト[）)]?(?:や|・)[（(]?(?:受験|入試)[）)]?[でに])|入試に)(?:聞かれる|出やすい)こと) ?([^ ～])? ?～(.+?)～?$/;

export function parseHeading(text: string): HeadingParts | null {
  const s = text.replace(/[\u3000\s]+/g, ' ').trim();
  const m = s.match(HEADING_RE);
  if (!m) return null;
  const no = m[2] ? circledNumber(m[2]) : null;
  if (m[2] && no === null) return null;
  const imp = m[1] === '重要事項';
  const label = /聞かれる/.test(m[1]) ? '定期テスト・受験で聞かれること' : m[1];
  return { kind: imp ? 'imp' : 'ask', label, no, title: m[3].trim() };
}

/** 下付きの数字を含む見出し（(COOH)₂ など）を、1本の文字列にして読めるようにする。できないときは null */
export function headingText(runs: readonly SummaryRun[]): string | null {
  let out = '';
  for (const r of runs) {
    if (!('t' in r) || r.h) return null;
    if (!r.v) out += r.t;
    else if (r.v === 'sub' && /^[0-9]+$/.test(r.t)) out += [...r.t].map(d => `\u2060${'₀₁₂₃₄₅₆₇₈₉'[Number(d)]}`).join('');
    else return null;
  }
  return out;
}

export type LabelKind = 'question' | 'answer' | 'sample' | 'memo' | 'point';

/** 囲み・網かけの短い語が、例題・解答などの「ラベル」かどうか */
export function labelKind(text: string): LabelKind | null {
  const s = text.replace(/^[\u3000 ]+|[\u3000 ]+$/g, '');
  if (/^(?:(?:基本|発展|演習)?例題[\u3000 ]?[0-9０-９]*|P[0-9]+ドリル[A-Z]|プロセス)$/.test(s)) return 'question';
  if (/^(?:以下[^解]{0,8})?解答(?:の指針|・解説|と解説)?$/.test(s)) return 'answer';
  if (/^例[\u3000 ]?[0-9０-９]*$/.test(s)) return 'sample';
  if (s === '覚え方') return 'memo';
  if (s === 'Point' || s === '発展') return 'point';
  return null;
}

export interface LeadLabel {
  kind: 'question' | 'answer' | 'sample';
  label: string;
  /** 本文の先頭から取り除く文字数 */
  cut: number;
}

export function parseLead(text: string): LeadLabel | null {
  let m = text.match(/^[\u3000 ]*[〈<＜（(]?((?:(?:基本|発展|演習)?例題)[\u3000 ]?[0-9０-９]*)[〉>＞）)]?[\u3000 ]*/) ?? text.match(/^[\u3000 ]*(プロセス)(?![^\u3000 ])[\u3000 ]*/);
  if (m) return { kind: 'question', label: m[1].replace(/[\u3000 ]/g, ''), cut: m[0].length };
  m =
    text.match(/^[\u3000 ]*[〈<＜](解答(?:・解説|と解説)?)[〉>＞][\u3000 ]*/) ??
    text.match(/^[\u3000 ]*(解答の指針)[\u3000 ]*/) ??
    text.match(/^[\u3000 ]*(解答)(?![^\u3000 ])[\u3000 ]*/);
  if (m) return { kind: 'answer', label: m[1], cut: m[0].length };
  m = text.match(/^[\u3000 ]*(例[0-9０-９]*)[)）][\u3000 ]*/) ?? text.match(/^[\u3000 ]*(例)[\u3000 ]+/);
  if (m) return { kind: 'sample', label: m[1], cut: m[0].length };
  return null;
}

function headingsOf(b: SummaryBlock): string[] {
  if (b.t === 'p') {
    if (!b.h) return [];
    const raw = b.r.map(r => ('t' in r ? r.t : '')).join('').replace(/[\u3000\s]+/g, ' ').trim();
    return raw ? [parseHeading(raw)?.title ?? raw] : [];
  }
  const inner = b.t === 'tbl' ? b.rows.flatMap(r => r.cells.flatMap(c => c.bl)) : b.t === 'cv' ? b.flow : [];
  return inner.flatMap(headingsOf);
}

/** 目次に出すページ名。前のページから続く内容があるときは「（続き）」を先頭に置く */
export function pageLabels(pages: readonly (readonly SummaryBlock[])[], fallback: string): string[] {
  let last = '';
  return pages.map(blocks => {
    const names = blocks.flatMap(headingsOf);
    const startsWithHeading = blocks[0] ? headingsOf(blocks[0]).length > 0 : false;
    const carried = !startsWithHeading && last ? [`${last}（続き）`] : [];
    if (names.length) last = names[names.length - 1];
    return [...carried, ...names].join('・') || fallback;
  });
}
