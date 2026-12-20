/**
 * まとめプリント用の「表示だけ」の整形ヘルパー（教材データの文言は 1 文字も変えない）
 *  ・`P_全` `n_A` `C_nH_{2n+2}` のような `_` 記法を下付き文字にする
 *  ・`->` `=>` を `→` `⇒` にそろえる
 *  ・`／` で並んだ複数の式を 1 行ずつに分ける（括弧の中の `／` は分けない）
 *  ・`⇒` でつながる式を「ステップ」に分ける
 *  ・表の見出しから「正しい側／誤答側」の色分けを決める
 */

/** 下付き記法 `X_y` → `X<sub>y</sub>`。LaTeX（`$`・`\`）や HTML を含む文字列は触らない。 */
export function subscriptize(text: string): string {
  if (!text || text.includes('$') || text.includes('\\') || text.includes('<')) return text;
  return text
    .replace(/([A-Za-zΔ)])_\{([A-Za-z0-9+\-−×\u4e00-\u9fff]{1,10})\}/g, '$1<sub>$2</sub>')
    .replace(/([A-Za-zΔ)])_([\u4e00-\u9fff]{1,8})/g, '$1<sub>$2</sub>')
    .replace(/([A-Za-zΔ)])_([0-9]+)/g, '$1<sub>$2</sub>')
    .replace(/([A-Za-zΔ)])_([A-Za-z])(?![a-z0-9])/g, '$1<sub>$2</sub>');
}

/** `->` `=>` をきれいな記号に。式の意味は変えない。 */
export function tidyArrows(text: string): string {
  if (!text || text.includes('$')) return text;
  return text.replace(/\s*->\s*/g, ' → ').replace(/\s*=>\s*/g, ' ⇒ ');
}

/** 表示前の共通整形（まとめプリントの全テキストに通す） */
export function prettify(text: string): string {
  return subscriptize(tidyArrows(text ?? ''));
}

const OPENERS = '([{（［｛【「『〔';
const CLOSERS = ')]}）］｝】」』〕';
const isSpace = (c: string | undefined) => c === ' ' || c === '\u3000';

/** 括弧の外（depth 0）にある区切りだけで分割する。 */
function splitAtTopLevel(text: string, sepLenAt: (s: string, i: number) => number): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  let i = 0;
  while (i < text.length) {
    const ch = text[i]!;
    if (OPENERS.includes(ch)) depth++;
    else if (CLOSERS.includes(ch)) depth = Math.max(0, depth - 1);
    else if (depth === 0) {
      const len = sepLenAt(text, i);
      if (len > 0) {
        parts.push(text.slice(start, i));
        i += len;
        start = i;
        continue;
      }
    }
    i++;
  }
  parts.push(text.slice(start));
  return parts.map(s => s.trim()).filter(Boolean);
}

/** `／`（前後どちらかに空白あり）で並んだ複数の式を 1 行ずつに分ける。 */
export function splitFormulaLines(expr: string): string[] {
  if (!expr || expr.includes('$')) return [expr];
  const parts = splitAtTopLevel(expr, (s, i) =>
    s[i] === '／' && (isSpace(s[i - 1]) || isSpace(s[i + 1])) ? 1 : 0,
  );
  return parts.length ? parts : [expr];
}

/** `⇒` でつながる式を、括弧の外だけでステップに分ける。 */
export function splitSteps(line: string): string[] {
  if (!line || line.includes('$')) return [line];
  const steps = splitAtTopLevel(line, (s, i) => (s[i] === '⇒' || s.startsWith('=>', i) ? (s[i] === '⇒' ? 1 : 2) : 0));
  return steps.length ? steps : [line];
}

export type ColumnTone = 'good' | 'bad' | 'neutral';

const BAD_RE = /誤答|誤文|誤り|誤解|誤操作|誤判定|ひっかけ|引っかけ|NG|間違|ミス|避ける|裏切り|落とし穴|トラップ|罠|つまずき|禁止|してはいけ|逆にしたら|狂う/;
const GOOD_RE = /正しい|正しく|正解|正答|正文|適切|鉄則|推奨|正攻法|OK/;

/** 表の見出しから、正しい側（緑）／誤答側（赤）を判定する。1 列目（行見出し）は常に neutral。 */
export function columnTones(headers: readonly string[]): ColumnTone[] {
  return headers.map((h, i) => {
    if (i === 0) return 'neutral';
    if (BAD_RE.test(h)) return 'bad';
    if (GOOD_RE.test(h)) return 'good';
    return 'neutral';
  });
}
