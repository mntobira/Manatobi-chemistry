/*
 * 組合せの選択肢の見せ方（2026-12-26 ご指摘）
 * 「／」で横に並べない。共通テストのように表にするか、項目ごとに改行する。中身の文は変えない。
 */
const SEP = /[ \u3000]+／[ \u3000]+|(?:\u3000+|、)(?=[B-HⅡ-Ⅴイ-オ][ \u3000]*[：:])/;
const LAB = /^([^：:。、]{1,16}?)[ \u3000]*[：:][ \u3000]*(.+)$/;
const KEYS = ['あ', 'い', 'う', 'え', 'お', 'か', 'き', 'く'];

export const textWidth = (s: string) => [...s.replace(/<[^>]+>|\*\*|\$/g, '')].reduce((n, c) => n + (c.charCodeAt(0) > 0x2e7f ? 2 : 1), 0);

export const splitOption = (text: string): string[] => text.split(SEP).map(s => s.trim()).filter(Boolean);

/** 末尾の反応式・長い補足（…）は次の行に置く（「（」だけが行末に残らないように） */
export function splitNote(text: string): [string, string] {
  const end = /[）)]。?$/.exec(text);
  if (!end) return [text, ''];
  let depth = 0;
  for (let i = end.index; i >= 0; i--) {
    const c = text[i]!;
    if (c === '）' || c === ')') depth++;
    else if (c === '（' || c === '(') {
      if (--depth > 0) continue;
      const main = text.slice(0, i).trimEnd();
      const note = text.slice(i);
      const long = /[→⇄⟶⇌]/.test(note) || textWidth(note) >= 26;
      return long && textWidth(main) >= 8 ? [main, note] : [text, ''];
    }
  }
  return [text, ''];
}

export type OptionLayout =
  | { kind: 'table'; heads: string[]; rows: string[][]; legend: { key: string; text: string }[]; halves: boolean }
  | { kind: 'lines' };

/** 左右に分けた解答表の見出しは「(a)」だけにする（中身は問題文に書いてある） */
export const shortHead = (h: string) => /^[(（][a-zア-オ][)）]/.exec(h)?.[0] ?? h;

/** 中身が短い表は ①〜③ と ④〜⑥ を左右に並べて、高さを半分にする */
const halves = (rows: string[][], heads: string[]) =>
  rows.length >= 4 && rows[0]!.map((_, j) => Math.max(textWidth(shortHead(heads[j] ?? '')), ...rows.map(r => textWidth(r[j]!)))).reduce((a, b) => a + b * 9 + 10, 0) <= 132;

/** 区切りのある選択肢だけを扱う（無ければ null） */
export function optionLayout(texts: readonly string[]): OptionLayout | null {
  const segs = texts.map(splitOption);
  if (!segs.some(s => s.length > 1)) return null;
  const k = segs[0]!.length;
  if (k < 2 || k > 4 || segs.some(s => s.length !== k)) return { kind: 'lines' };

  const heads: string[] = [];
  const cols: string[][] = [];
  for (let j = 0; j < k; j++) {
    const found = segs.map(s => LAB.exec(s[j]!));
    const head = found[0]?.[1] ?? '';
    if (head && found.every(m => m?.[1] === head)) {
      heads.push(head);
      cols.push(found.map(m => m![2]!));
    } else {
      // 項目名が選択肢ごとに違う（元素：色 など）ものは表の列にできない
      if (found.filter(Boolean).length > segs.length / 2) return { kind: 'lines' };
      heads.push('');
      cols.push(segs.map(s => s[j]!));
    }
  }
  const rows = segs.map((_, i) => cols.map(c => c[i]!));
  const widths = cols.map(c => Math.max(...c.map(textWidth)));
  if (widths.reduce((a, b) => a + b, 0) <= 56 && Math.max(...widths) <= 28) return { kind: 'table', heads, rows, legend: [], halves: halves(rows, heads) };

  // 同じ長い文が繰り返される組合せは、文を1回だけ書いて記号の表にする
  const long = rows.flat().filter(c => textWidth(c) > 10);
  const distinct = [...new Set(long)];
  if (distinct.length <= KEYS.length && distinct.length * 2 <= long.length) {
    const key = new Map(distinct.map((t, i) => [t, KEYS[i]!]));
    const keyed = rows.map(r => r.map(c => key.get(c) ?? c));
    return {
      kind: 'table',
      heads,
      halves: halves(keyed, heads),
      rows: keyed,
      legend: distinct.map(t => ({ key: key.get(t)!, text: t })),
    };
  }
  return { kind: 'lines' };
}

const ITEM_HEAD = /(^|。|[ \u3000]+)((?:[A-HⅠ-Ⅴア-オ][ \u3000]*[：:])|[(（][a-eア-オ][)）])/g;
const SECOND = /^(?:[BⅡイ][ \u3000]*[：:]|[(（][bイ][)）])/;
const FIRST = /^(?:[AⅠア][ \u3000]*[：:]|[(（][aア][)）])/;

/** 文の途中に続けて書かれた「A：…B：…」は、項目ごとに改行する */
export function breakItems(text: string): string {
  return text.split('\n').map(line => {
    const marks = [...line.matchAll(ITEM_HEAD)].map(m => m[2]!);
    if (!marks.some(m => FIRST.test(m)) || !marks.some(m => SECOND.test(m))) return line;
    return line.replace(ITEM_HEAD, (all, before: string, mark: string, at: number) =>
      at === 0 ? all : `${before === '。' ? '。' : ''}\n${mark}`);
  }).join('\n');
}

const SLASH = /[ \u3000]+／[ \u3000]*|[ \u3000]*／[ \u3000]+/g;
/** 解説などの「A　／　B」は改行にする。「」の引用の中は読点でつなぐ。表の行はそのまま */
export const breakSlashes = (text: string) =>
  text.split('\n').map((line) => (/[|｜]/.test(line) ? line : line
    .replace(/「[^「」]*／[^「」]*」/g, (q) => q.replace(SLASH, '、'))
    .replace(SLASH, '\n'))).join('\n');
