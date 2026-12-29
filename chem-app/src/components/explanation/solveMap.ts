/*
 * 解き方の文（steps・printRule）を図の部品に分ける（2026-12-27）
 * 文は作らない・言い換えない。区切り記号（／ → ＞ ： ＝ 。）の位置で並べ直すだけ。
 */
export type Row =
  | { kind: 'chain' | 'rank'; head?: string; nodes: string[] }
  | { kind: 'pair'; head: string; body: string }
  | { kind: 'text'; head?: string; body: string };
export type Rule = { title: string; rows: Row[] };
export type Role = 'read' | 'know' | 'react' | 'calc' | 'judge';
export type Step = { head: string; rows: Row[]; role: Role };

const OPEN = '（(「『【[〔';
const CLOSE = '）)」』】]〕';
const JA = /[ぁ-んァ-ヶ一-龥]/;

/** かっこ・「」・$数式$ の外にある区切りだけで分ける。keep=true は区切りを前の部分に残す */
export function splitTop(text: string, seps: string, keep = false): string[] {
  const out: string[] = [];
  let depth = 0;
  let math = false;
  let cur = '';
  for (const c of text) {
    if (c === '$') math = !math;
    else if (!math && OPEN.includes(c)) depth++;
    else if (!math && CLOSE.includes(c)) depth = Math.max(0, depth - 1);
    if (!math && depth === 0 && seps.includes(c)) {
      if (keep) cur += c;
      out.push(cur);
      cur = '';
    } else cur += c;
  }
  out.push(cur);
  return out.map((s) => s.trim()).filter(Boolean);
}

/** 「2：1」「x：y＝2：5」のような比の「：」は、見出しの区切りにしない */
export function isRatio(text: string, at: number): boolean {
  const before = text[at - 1] ?? '';
  const after = text[at + 1] ?? '';
  if (/[0-9]/.test(before) && /[0-9]/.test(after)) return true;
  return /[A-Za-z0-9₀-₉)）]/.test(before) && /[A-Za-z(（]/.test(after) && /[0-9]：[0-9]/.test(text);
}

/** 「見出し：中身」を分ける。長い前置きは見出しにしない */
function headOf(text: string, max = 24): [string, string] {
  const [first, ...rest] = splitTop(text, '：', true);
  const head = first?.endsWith('：') && !isRatio(text, first.length - 1) ? first.slice(0, -1).trim() : '';
  const body = rest.join('').trim();
  return head && body && head.length <= max && !/[。！→]/.test(head) ? [head, body] : ['', text];
}

/** 割り算の「／」（ln2／k など）は区切りにしない。\u0003 に置きかえて、表示の前に戻す */
export function guardDivision(text: string): string {
  return text.replace(/／/g, (_, at: number) => {
    const before = text.slice(0, at);
    const after = text.slice(at + 1);
    const math = /[)\]）］]\s*$/.test(before) && /^\s*[(\[（［]/.test(after);
    const formula = /[=＝≒≈][^ぁ-んァ-ヶ一-龥、。／]*$/.test(before) && /^\s*[A-Za-z0-9(\[（]/.test(after);
    const ratio = /\d\.\d+\s*$/.test(before) && /^\s*(?:[A-Za-z]|\d)(?![A-Za-z])/.test(after);
    return math || formula || ratio ? '\u0003' : '／';
  });
}
export const restoreDivision = (s: string) => s.replace(/\u0003/g, '／');

const unquote = (s: string) => {
  const m = /^「([^「」]*)」([！!。]?)$/.exec(s);
  return m ? m[1]! : s;
};

const ARROWS = '→⟶⇒';
const bare = (s: string) => s.replace(/（[^（）]*）|\([^()]*\)/g, '');
// 化学反応式（矢印の両側が化学式で ＋ がある）と「①→④」の範囲は、流れ図にしない
const RANGE = /[①-⑨]\s*[→⇒～〜]\s*[①-⑨]/;
const BOTH = /[A-Za-z0-9₀-₉⁺⁻\]）)↑↓]\s*[→⟶]\s*[0-9()（）/]*\[?[A-Z]/;
const PLUS = /[A-Za-z0-9₀-₉⁺⁻\])]\s*[+＋]\s*[0-9()/]*\[?[A-Z]/;

export function toRow(text: string, head = ''): Row {
  const body = text.replace(/。$/, '');
  const chain = splitTop(body, ARROWS);
  const flows = chain.length >= 2 && !RANGE.test(body) && !(BOTH.test(body) && PLUS.test(body))
    && chain.some((n) => JA.test(bare(n))) && !chain.slice(1, -1).some((n) => splitTop(n, '、').length > 1);
  if (flows) {
    // 「凝縮＝気 → 液」は、見出し「凝縮」と 気→液 にする
    const state = head ? null : /^([^＝=]{1,10})[＝=]([^＝=]{1,12})$/.exec(chain[0]!);
    if (state && JA.test(state[1]!)) return { kind: 'chain', head: state[1]!, nodes: [state[2]!, ...chain.slice(1)] };
    return { kind: 'chain', head: head || undefined, nodes: chain };
  }
  const rank = splitTop(body, '＞');
  if (rank.length >= 3) return { kind: 'rank', head: head || undefined, nodes: rank };
  if (head) return { kind: 'pair', head, body };
  const eq = splitTop(body, '＝');
  if (eq.length === 2 && JA.test(eq[0]!) && eq[0]!.length <= 16) return { kind: 'pair', head: eq[0]!, body: eq[1]! };
  return { kind: 'text', body };
}

/** 「A → B、C → D」は1組ずつの行にする */
function mappings(body: string, head: string): Row[] {
  const parts = splitTop(body.replace(/。$/, ''), '、');
  return parts.length > 1 && parts.every((p) => splitTop(p, ARROWS).length === 2)
    ? parts.map((p, i) => toRow(p, i ? '' : head))
    : [toRow(body, head)];
}

/** 文を行にする。「見出し：」と、文中の ②③… の並びもここで分ける */
export function rowsOf(text: string): Row[] {
  return splitTop(text.replace(/\u3000{2,}/g, '。'), '。！', true)
    .flatMap((s) => s.split(/(?<=[、；])\s*(?=[②-⑨])/))
    .map((s) => s.replace(/、$/, ''))
    .flatMap((s) => {
      const [head, body] = headOf(s, 18);
      return mappings(body, head);
    });
}

export function parseRule(text: string): Rule {
  let rest = text.trim();
  let title = '';
  const boxed = /^【([^】]+)】\s*/.exec(rest);
  if (boxed) {
    title = boxed[1]!;
    rest = rest.slice(boxed[0].length);
  }
  const parts = splitTop(guardDivision(rest), '／').map(restoreDivision);
  if (!title && parts.length > 1) {
    const [head, body] = headOf(parts[0]!, 16);
    if (head) {
      title = head;
      parts[0] = body;
    }
  }
  return { title, rows: parts.flatMap(rowsOf) };
}

export function roleOf(text: string): Role {
  if (/誤り|判定|検算|正しいことを確認|◯×/.test(text)) return 'judge';
  if (/計算|[=＝][^=＝]*[0-9]|[0-9]\s*[×÷]/.test(text)) return 'calc';
  if (/反応|中和|酸化|還元|⇄/.test(text)) return 'react';
  if (/整理|分類|知識|覚え|区別|暗記|鉄則|要点/.test(text)) return 'know';
  return 'read';
}

export function parseStep(text: string): Step {
  const clean = text.trim().replace(/^(?:[①-⑳]|[(（][0-9]+[)）])\s*/, '');
  const [head, body] = headOf(clean);
  return { head, rows: rowsOf(unquote(body)), role: roleOf(clean) };
}

/** 単元の見分け（急所カードの絵に使う） */
export function topicOf(text: string): string {
  const table: [string, RegExp][] = [
    ['polymer', /高分子|重合|糖|アミノ酸|タンパク|核酸|繊維|樹脂|ゴム/],
    ['organic', /有機|芳香|アルコール|アルデヒド|エステル|官能|異性体|炭化水素|フェノール/],
    ['electric', /電池|電解|電気|酸化|還元/],
    ['heat', /熱|エネルギー|ΔH|エンタルピー|燃焼/],
    ['gas', /気体|圧力|蒸気|状態図|沸点/],
    ['rate', /速度|平衡|ルシャトリエ/],
    ['solution', /酸|塩基|中和|pH|沈殿|イオン|溶液|分離|ろ過|蒸留/],
    ['mole', /mol|物質量|濃度|質量|量的/],
    ['bond', /結合|結晶|分子|極性/],
  ];
  return table.find(([, re]) => re.test(text))?.[0] ?? 'atom';
}
