/*
 * 化学の解説画面で使う「文の整え方」（画面を持たない純粋関数）
 *  ・解説文はデータにあるものだけを使う（化学の内容は作らない）
 *  ・選択肢ごとの「どこが違うか」は、正解の選択肢との比較で出す
 */
import { splitOption, textWidth } from '../chemOptionLayout';

/** 「誤りを含むものを選べ」型：正解の選択肢は「誤った記述」、他は「正しい記述」 */
const NEGATIVE_ASK = /誤り(を含む|である|の(もの|記述|文))|誤っている|誤った|正しくないもの|適当でない|適切でない|不適(当|切)なもの/;
export const isNegativeAsk = (label: string): boolean => NEGATIVE_ASK.test(label);

/** 設問文から「次の①〜④のうちから一つ選べ」などの決まり文句を落とす */
export function shortAsk(body: string): string {
  const s = body
    .replace(/（[^（）]*完答[^（）]*）/g, '')
    .trim()
    .replace(/[、,]?\s*(?:次の|下の)?\s*[①-⑩]\s*[〜～]\s*[①-⑩]\s*(?:の(?:うち|中)?)?から[、,]?\s*(?:一つ|二つ|三つ|1つ|2つ)?\s*(?:だけ)?\s*選[べびん](?=[。（]|$)。?\s*((?:（[^（）]*(?:（[^（）]*）[^（）]*)*）)?)。?\s*$/, '$1')
    .replace(/[、,]?\s*(?:次の|下の)?\s*[①-⑩]\s*[〜～]\s*[①-⑩]\s*の(?:うち|中)から[\s\S]*$/, '')
    .replace(/[、,]?\s*(?:次の|下の)[^、。]{0,14}から[、,]?\s*(?:一つ|1つ|二つ|2つ)?\s*(?:だけ)?\s*選[べびん][\s\S]*$/, '')
    .replace(/を?\s*(?:一つ|二つ|1つ|2つ)?\s*選[べびん]。?\s*$/, '')
    .replace(/[をはが、,。]\s*$/, '');
  return s.length >= 4 ? s : body;
}

const grams = (s: string) => {
  const t = s.replace(/[\s、。，．（）()「」『』]/g, '');
  const g = new Set<string>();
  for (let i = 0; i < t.length - 1; i++) g.add(t.slice(i, i + 2));
  return g;
};

/**
 * 長い条件文から、表示中の選択肢・理由にいちばん関係する部分だけを抜き出す。
 * 文（。）→ 長すぎる文は読点（、）の単位で切る。語や数式の途中では切らない。
 */
export function conditionExcerpt(lead: string, about: string, limit: number): { text: string; cut: boolean } {
  const clean = lead.replace(/[ \t\u3000]*\n+[ \t\u3000]*/g, ' ').trim();
  if (clean.length <= limit) return { text: clean, cut: false };
  const units: string[] = [];
  for (const sentence of clean.split(/(?<=。)/)) {
    if (sentence.length <= limit) { units.push(sentence); continue; }
    let buf = '';
    for (const clause of sentence.split(/(?<=、)/)) {
      // 数式（$…$）の中では切らない
      if (buf && buf.length + clause.length > limit && buf.split('$').length % 2 === 1) { units.push(buf); buf = ''; }
      buf += clause;
    }
    if (buf) units.push(buf);
  }
  const want = grams(about);
  const ranked = units
    .map((s, i) => ({ s, i, score: [...grams(s)].filter((g) => want.has(g)).length / Math.sqrt(s.length || 1) + (/[0-9０-９]/.test(s) ? 0.5 : 0) }))
    .filter((u) => u.s.trim())
    .sort((a, b) => b.score - a.score || a.i - b.i);
  const picked = ranked.slice(0, 1);
  let length = picked[0]?.s.length ?? 0;
  for (const u of ranked.slice(1)) {
    if (length + u.s.length <= limit) { picked.push(u); length += u.s.length; }
  }
  picked.sort((a, b) => a.i - b.i);
  const text = picked.map((u, k) => {
    const gap = k === 0 ? u.i > 0 : u.i !== picked[k - 1]!.i + 1;
    return (gap ? '…' : '') + u.s.trim();
  }).join('');
  const tail = picked.length && picked[picked.length - 1]!.i < units.length - 1 ? '…' : '';
  return { text: text + tail, cut: true };
}

const LIST_ITEM = /^\s*(?:[ア-オA-Ea-e]|[(（][a-eア-オ][)）])[ \u3000]*[：:）)]/;

/** 長い問いの抜粋。条件の抜粋と違い、「何を問うているか」が必ず残るように後ろ（問いの文）から拾う */
export function askExcerpt(ask: string, limit: number): { text: string; cut: boolean } {
  if (ask.length <= limit) return { text: ask, cut: false };
  const lines = ask.split('\n').filter((l) => l.trim());
  const at = lines.findIndex((l) => LIST_ITEM.test(l));
  const stem = (at > 0 ? lines.slice(0, at) : lines).join('');
  const listed = at > 0;
  if (stem.length <= limit) return { text: stem + (listed ? '…' : ''), cut: true };
  // 数式（$…$）や「」（）の中では切らない
  const clauses: string[] = [];
  let cur = '';
  let depth = 0;
  let math = false;
  for (const c of stem) {
    cur += c;
    if (c === '$') math = !math;
    else if (c === '（' || c === '(' || c === '「') depth++;
    else if ((c === '）' || c === ')' || c === '」') && depth) depth--;
    else if (!math && !depth && (c === '、' || c === '。')) { clauses.push(cur); cur = ''; }
  }
  if (cur) clauses.push(cur);
  let text = clauses.pop() ?? stem;
  while (clauses.length && text.length + clauses[clauses.length - 1]!.length <= limit) text = clauses.pop()! + text;
  return { text: (clauses.length ? '…' : '') + text + (listed ? '…' : ''), cut: true };
}

/** 「Aは「正」（説明）であり、「誤」ではない。」の形の理由文は、項目ごとの説明に整理できる */
const SWAP = /^([^は「」。]{1,18}?)は「((?:[^「」]|「[^「」]*」)+)」(?:（([\s\S]*)）)?であり、「((?:[^「」]|「[^「」]*」)+)」ではない。?$/;

function swapParts(body: string): WhyPart[] | undefined {
  const chunks = body.split(/(?<=ではない。)/).map((c) => c.trim()).filter(Boolean);
  const out: WhyPart[] = [];
  for (const chunk of chunks) {
    const m = SWAP.exec(chunk);
    if (!m?.[3]) return undefined;
    const label = m[1]!.trim();
    const base = label.replace(/[（(].*$/, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const own = new RegExp(`^${base}(?:（[^（）]*）)?(?:[ \\u3000]*[：:][ \\u3000]*|[ \\u3000]+(?:は[ \\u3000]*)?)`);
    out.push({ head: label, text: m[3].trim().replace(own, '') });
  }
  return out.length ? out : undefined;
}

const POINT_SUFFIX = /（要点：(?:プリントの要点：)?((?:[^（）]|（[^（）]*）)*)）\s*$/;
const RULE_SUFFIX = /（「[^」]*」は条件・数値または反応則と不整合。(?:鉄則[：:])?([\s\S]*)）\s*$/;
const LEAD_WORD = /^(?:正しい(?:記述|対応|組合せ|組み合わせ|手順)?(?:です)?|誤り(?:を含む記述)?|答えではない|正解(?:です)?|これが答え|適当)(?:[。！!、．]\s*|(?=（))/;

/**
 * 短い理由にデータ側が足す「（「選択肢の文」は条件に合わない。解説の1文目）」を外す。
 * 選択肢の文のくり返しになり、1文目が途中で切れていたり、正しい記述に付くこともあるため
 * （解説の全文は「補足・解き方」で読める）
 */
export function stripEcho(why: string, option: string): string {
  const at = why.lastIndexOf(`（「${option}」は条件に合わない。`);
  return at > 0 && why.trimEnd().endsWith('）') ? why.slice(0, at) : why;
}

export interface WhyPart { head?: string; text: string }
export interface Why {
  parts: WhyPart[];
  /** 組合せの理由を項目ごとに整理したもの（正誤の値は「正しくは」の行で示すときに使う） */
  swaps?: WhyPart[];
  point?: string;
  rule?: string;
}

/** データの理由文を「本文／要点／鉄則」に分ける。冒頭の「誤り。」などは画面の判定と重なるので外す */
export function parseWhy(source: string): Why {
  let s = source.trim();
  const point = POINT_SUFFIX.exec(s)?.[1];
  s = s.replace(POINT_SUFFIX, '');
  const rule = RULE_SUFFIX.exec(s)?.[1];
  s = s.replace(RULE_SUFFIX, '').replace(/（組合せ問題は[^）]*）/g, '').trim();
  s = s.replace(LEAD_WORD, '').trim() || s;
  const wrapped = /^（([^（）]*)）。?$/.exec(s);
  if (wrapped) s = wrapped[1]!;
  const parts = s.split(/(?=【)/).map((chunk): WhyPart => {
    const m = /^【([^】]*)】\s*([\s\S]*)$/.exec(chunk.trim());
    return m ? { head: m[1]!, text: m[2]!.trim() } : { text: chunk.trim() };
  }).filter((p) => p.text || p.head);
  return { parts, swaps: swapParts(s), point, rule };
}

/** 文の区切り（かっこ・数式の中では切らない） */
export function sentencesOf(text: string): string[] {
  const out: string[] = [];
  let cur = '';
  let depth = 0;
  let math = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!;
    cur += c;
    if (c === '$') math = !math;
    else if (c === '（' || c === '(' || c === '「' || c === '『') depth++;
    else if ((c === '）' || c === ')' || c === '」' || c === '』') && depth) depth--;
    else if (!math && !depth && /[。！!\n]/.test(c) && !/[。！!]/.test(text[i + 1] ?? '')) {
      out.push(cur.trim()); cur = '';
    }
  }
  if (cur.trim()) out.push(cur.trim());
  return out.filter(Boolean);
}

/** 理由を画面に送れる単位（文）にする。短すぎる文は次の文とまとめる */
export function whyUnits(parts: WhyPart[]): WhyPart[] {
  const out: WhyPart[] = [];
  for (const part of parts) {
    let head = part.head;
    let buf = '';
    for (const sentence of sentencesOf(part.text)) {
      buf += sentence;
      if (buf.length >= 18) { out.push({ head, text: buf }); head = undefined; buf = ''; }
    }
    if (buf || head) {
      const last = out[out.length - 1];
      if (last && !head && buf.length < 10) last.text += buf;
      else out.push({ head, text: buf });
    }
  }
  return out;
}

const RIGHT_MARK = [/ため|ので|だから/, /より|＝|=|→/];
const WRONG_MARK = [/ではなく|でなく|正しくは/, /ではない|でない|しない|できない|ない[。！!]?$|逆|誤|違|異な|見落|忘れ|混同|取り違|勘違/, /ため|ので|だけ/];

/** 大事な言葉は太字、決め手になる一節には下線（元の文は変えない） */
export function emphasize(text: string, truthy: boolean, underline = true): string {
  if (/\*\*|<u>/.test(text)) return text;
  const clauses = text.split(/(?<=[、。！!])/);
  const fits = (c: string) => c.length >= 5 && c.length <= 48 && !/[$<「」『』（）()]/.test(c.replace(/「[^「」]*」|（[^（）]*）|\([^()]*\)/g, ''));
  let pick = -1;
  if (underline) {
    for (const mark of truthy ? RIGHT_MARK : WRONG_MARK) {
      pick = clauses.findIndex((c) => mark.test(c) && fits(c) && !/\$/.test(c));
      if (pick >= 0) break;
    }
    if (pick < 0) pick = clauses.findIndex((c) => fits(c) && !/\$/.test(c));
  }
  return clauses.map((c, i) => {
    const bold = /[$<]/.test(c) ? c : c.replace(/「([^「」]{1,24})」/g, '**「$1」**').replace(/『([^『』]{1,24})』/g, '**『$1』**');
    if (i !== pick) return bold;
    const m = /^([\s\S]*?)([、。！!]*)$/.exec(bold)!;
    return `<u>${m[1]}</u>${m[2]}`;
  }).join('');
}

export interface OptionDiff { index: number; label: string; mine: string; right: string }
const LABELLED = /^([^：:]{1,14})[：:]\s*([\s\S]+)$/;

/** 組合せの選択肢で、正解と違う項目だけを取り出す */
export function optionDiff(option: string, answer: string): OptionDiff[] | null {
  const a = splitOption(option);
  const b = splitOption(answer);
  if (a.length < 2 || a.length !== b.length) return null;
  const out: OptionDiff[] = [];
  for (let i = 0; i < a.length; i++) {
    const x = LABELLED.exec(a[i]!.trim());
    const y = LABELLED.exec(b[i]!.trim());
    if (Boolean(x) !== Boolean(y) || (x && y && x[1]!.trim() !== y[1]!.trim())) return null;
    const mine = (x ? x[2]! : a[i]!).trim();
    const right = (y ? y[2]! : b[i]!).trim();
    if (mine !== right) out.push({ index: i, label: x ? x[1]!.trim() : '', mine, right });
  }
  return out.length ? out : null;
}

/** 数値・用語だけの短い選択肢は「正しくは ③ ○○」を添える */
export const isShortChoice = (text: string): boolean => textWidth(text) <= 24;

/** 理由を「先に読む要点（key）」と「ボタンの中に回す補足（rest）」に分ける */
export function keyRest(parts: WhyPart[]): { key: WhyPart[]; rest: WhyPart[] } {
  const units = whyUnits(parts);
  const headed = units.some((u) => u.head);
  const key: WhyPart[] = [];
  const rest: WhyPart[] = [];
  units.forEach((u, i) => {
    const isKey = headed ? Boolean(u.head) || i === 0 : i === 0 || (i === 1 && units[0]!.text.length < 30);
    (isKey ? key : rest).push(u);
  });
  return { key, rest };
}
