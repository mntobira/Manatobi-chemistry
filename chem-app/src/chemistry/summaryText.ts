/**
 * まとめプリントの本文を取り出して検索用にそろえる（画面に依存しない葉モジュール）。
 */
import type { SummaryBlock } from './summaryPrint.types';

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻';
const SUB = '₀₁₂₃₄₅₆₇₈₉';
const script = (table: string, digits: string) =>
  [...digits].map(c => table[c === '+' ? 10 : c === '-' || c === '−' ? 11 : Number(c)] ?? c).join('');

/** 分数 \frac{a}{b} を「a/b」にする（分子・分母が式ならかっこで囲む） */
function slashFractions(src: string): string {
  const head = /\\[dt]?frac\s*(?=\{)/.exec(src);
  if (!head) return src;
  let i = head.index + head[0].length;
  const parts: string[] = [];
  while (parts.length < 2 && src[i] === '{') {
    let depth = 0;
    let j = i;
    for (; j < src.length; j++) {
      if (src[j] === '{') depth++;
      else if (src[j] === '}' && --depth === 0) break;
    }
    const inner = slashFractions(src.slice(i + 1, j)).trim();
    parts.push(/[×÷+=\s-]/.test(inner) ? `(${inner})` : inner);
    i = j + 1;
  }
  return src.slice(0, head.index) + parts.join('/') + slashFractions(src.slice(i));
}

/** 数式（LaTeX / mhchem）の命令と記号を外して、読める文字だけにする */
export function plainMath(src: string): string {
  const symbols = src
    .replace(/\\times/g, '×')
    .replace(/\\div/g, '÷')
    .replace(/\\(?:to|rightarrow)(?![a-zA-Z])/g, '→')
    .replace(/\\approx(?![a-zA-Z])/g, '≈')
    .replace(/\\Delta(?![a-zA-Z])/g, 'Δ')
    .replace(/\\varepsilon(?![a-zA-Z])/g, 'ε')
    .replace(/\\(ln|log|max)(?![a-zA-Z])/g, '$1')
    .replace(/\\%/g, '%')
    .replace(/\\(?:mathrm|text|boldsymbol|left|right)(?![a-zA-Z])/g, '')
    .replace(/\^(?:\{([0-9+\-−]+)\}|([0-9+−-]))/g, (_, a?: string, b?: string) => script(SUP, (a ?? b)!))
    .replace(/_(?:\{([0-9]+)\}|([0-9]))/g, (_, a?: string, b?: string) => script(SUB, (a ?? b)!));
  return slashFractions(symbols)
    .replace(/\\[a-zA-Z]+/g, ' ')
    .replace(/[\\{}_^$]/g, '');
}

/** 全角半角・大文字小文字・カタカナひらがな・下付き数字（₂→2）の違いと空白を無視して比べる */
export function foldForSearch(text: string): string {
  return text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\u30a1-\u30f6]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0x60))
    .replace(/[\u2212\u2010\u2013\u2014\u2015]/g, '-')
    .replace(/\s+/g, '');
}

/** 元の文の中で、言葉（foldForSearch 済み）がある範囲。空白や全角半角の違いで位置がずれないように対応を取る */
export function locate(text: string, word: string): [number, number] | null {
  let folded = '';
  const origin: number[] = [];
  let index = 0;
  for (const ch of text) {
    const piece = foldForSearch(ch);
    for (let k = 0; k < piece.length; k++) origin.push(index);
    folded += piece;
    index += ch.length;
  }
  const hit = word ? folded.indexOf(word) : -1;
  if (hit < 0) return null;
  const last = origin[hit + word.length - 1]!;
  return [origin[hit]!, last + String.fromCodePoint(text.codePointAt(last)!).length];
}

/** 段落ごとの本文（表・図形の中も含む）。下付き・上付きは前後とつなげて1行にする */
export function blockLines(blocks: readonly SummaryBlock[], out: string[] = []): string[] {
  for (const b of blocks) {
    if (b.t === 'p') {
      const line = b.r.map(r => ('t' in r ? r.t : 'm' in r ? plainMath(r.m) : '')).join('').trim();
      if (line) out.push(line);
      for (const anchor of b.sh ?? []) if (anchor.k === 'shape' && anchor.bl) blockLines(anchor.bl, out);
    } else if (b.t === 'tbl') {
      for (const row of b.rows) for (const cell of row.cells) blockLines(cell.bl, out);
    } else if (b.t === 'cv') {
      blockLines(b.flow, out);
    }
  }
  return out;
}
