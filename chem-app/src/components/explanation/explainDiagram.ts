/*
 * 解説の文を「図の部品」に分ける（2026-12-28）
 * 文は作らない・言い換えない。区切りと接続の言葉（ため・ので・すると・→・⇒・ほど・一方 など）の位置で並べ直すだけ。
 *   原因 → 結果の流れ／左右の比較／対応表／大小の順／式／選択肢の○×
 */
import { guardDivision, isRatio, restoreDivision, splitTop, toRow } from './solveMap';

export type DNode = { text: string; link?: string };
export type Flow = { kind: 'flow'; head?: string; nodes: DNode[]; join?: string; /** ページ送り用に分けた1段 */ part?: boolean };
export type Block =
  | Flow
  | { kind: 'compare'; cols: Flow[]; join?: string }
  | { kind: 'list'; head?: string; items: Block[]; join?: string }
  | { kind: 'table'; head?: string; rows: [string, string][]; join?: string }
  | { kind: 'rank'; head?: string; nodes: string[]; join?: string }
  | { kind: 'formula'; head?: string; lines: string[]; join?: string }
  | { kind: 'judge'; mark: string; ok: boolean; body: Block[]; join?: string }
  | { kind: 'label'; text: string; tone?: 'ok' | 'ng'; join?: string };

const OPEN = '（(「『【[〔';
const CLOSE = '）)」』】]〕';

/** 位置ごとの「かっこの深さ」。かっこの中では区切らない */
function depths(text: string): number[] {
  let d = 0;
  return Array.from({ length: text.length }, (_, i) => {
    const c = text[i]!;
    if (CLOSE.includes(c)) d = Math.max(0, d - 1);
    const at = d;
    if (OPEN.includes(c)) d++;
    return at;
  });
}

const CAUSAL = /ため(?![るにてたの])|(?<!も)ので(?![あすはきし])|(?<=[るいただ])から(?=、)/;
const KEEP = /ことから|ことにより|ことで|により|(?<=[るすくぐつぬぶむう])(?<!ろう|よう|こう)と(?![いしなすきもの呼考言思あ同こはがをにでも]|困|述べ|確認|即断|判断|想像|勘違|誤解|主張|早合点|混同)|(?<!例)(?:れば|せば|けば|てば)|なら(?=[、 　ば])|ほど/;
const LEAD = /(?<=[、 　])(?:よって|したがって|そのため|このため|ゆえに|つまり)[、]?/;
const LINK = new RegExp(`(${CAUSAL.source})|(${KEEP.source})|(${LEAD.source})`, 'gu');

const trimNode = (s: string) => s.replace(/^[、，\s　]+|[、，\s　]+$/g, '');

/** 接続の言葉で「前 → 後」に分ける */
function causal(text: string): DNode[] {
  const depth = depths(text);
  const nodes: DNode[] = [];
  let last = 0;
  for (const m of text.matchAll(LINK)) {
    const at = m.index!;
    if (depth[at]! > 0 || at < last) continue;
    const end = at + m[0].length;
    const [, why, keep, lead] = m;
    const cut = keep ? end : at;
    const before = trimNode(text.slice(last, cut));
    const after = trimNode(text.slice(end));
    if (before.length < 4 || after.replace(/^(である|だ|です)$/, '').length < 4) continue;
    nodes.push({ text: before, link: why ?? (lead ? lead.replace('、', '') : undefined) });
    last = end;
  }
  nodes.push({ text: trimNode(text.slice(last)) });
  return nodes.filter((n) => n.text);
}

const flow = (text: string, head?: string): Flow => {
  // ⇒ は「だから」の矢印。先にここで分けてから、接続の言葉でも分ける
  const nodes = splitTop(text, '⇒⟹').flatMap((part) => causal(part));
  return { kind: 'flow', head, nodes: nodes.length ? nodes : [{ text }] };
};

/** 「〜ほど」が2回以上、または「一方」「に対し」のある文は左右に並べる */
function compare(text: string): Flow[] | null {
  const clauses = splitTop(text, '、', true);
  const starts: number[] = [];
  const hodo = clauses.map((c, i) => (c.includes('ほど') ? i : -1)).filter((i) => i >= 0);
  if (hodo.length >= 2) starts.push(...hodo.slice(1));
  else {
    clauses.forEach((c, i) => {
      if (i > 0 && /^(一方|これに対し|反対に|逆に)/.test(c.trim())) starts.push(i);
      else if (i < clauses.length - 1 && /(に対し(て)?|一方(で)?)、$/.test(c)) starts.push(i + 1);
      else if (i > 0 && /^右/.test(c.trim()) && clauses.slice(0, i).some((b) => b.includes('左'))) starts.push(i);
    });
  }
  if (!starts.length) return null;
  const at = [0, ...starts.slice(0, 2), clauses.length];
  const cols = at.slice(0, -1).map((from, k) => trimNode(clauses.slice(from, at[k + 1]).join(''))).filter((c) => c.length >= 6);
  return cols.length >= 2 ? cols.map((c) => flow(c)) : null;
}

/** 「AはB、CはD」「XはAでB、CでD」は対応表にする */
function table(text: string): Block | null {
  const clauses = splitTop(text, '、').flatMap((c) => splitTop(c, '／'));
  if (clauses.length < 2) return null;
  // 「〜のは『Y』」の列挙と、「①…は…、②…は…」の並列も対応表にする
  for (const re of [
    /^(.{2,32}?)(?:のは|は)(「[^「」]+」(?:など)?)(?:である|です)?$/u,
    /^([^はを。]{0,16}[①-⑳](?:[^はを。（(]|[（(][^）)]*[）)]){1,30}?)は(?!ず)(.{1,60})$/u,
    /^([^はがをにで。]{1,14}?)は(?!ず)(.{1,34})$/u, /^([^＝=]{1,18}?)[＝=](?![＝=])(.{1,34})$/u, /^([^：]{1,14}?)：(.{1,40})$/u]) {
    const rows = clauses.map((c) => re.exec(c));
    if (rows.every((m) => m && !(m[0][m[1]!.length] === '：' && isRatio(m[0], m[1]!.length)))) return { kind: 'table', rows: rows.map((m) => [m![1]!, m![2]!] as [string, string]) };
  }
  const first = /^([^はがを]{1,14}?)は(.{1,10}?)で(.{1,10})$/u.exec(clauses[0]!);
  const rest = clauses.slice(1).map((c) => /^([^はがを]{1,10}?)で(.{1,10})$/u.exec(c));
  if (first && rest.length >= 1 && rest.every(Boolean)) {
    return { kind: 'table', head: first[1]!, rows: [[first[2]!, first[3]!], ...rest.map((m) => [m![1]!, m![2]!] as [string, string])] };
  }
  return null;
}

const LEADING = /^(よって|したがって|そのため|このため|ゆえに|つまり|だから|従って)[、,]?\s*/;

/** 1つの文を図の部品にする */
export function sentenceBlock(sentence: string): Block | null {
  let text = sentence.trim().replace(/[。！!]+$/u, '');
  // 「①の…」のように文の一部になっている丸数字は残す
  text = text.replace(/^[・●▪■※\s　]+/u, '').replace(/^(?:\d+[.．](?!\d)\s*|[(（]\d+[)）]\s*|[①-⑳](?![のとを〜～は]|から|まで)\s*)/u, '');
  if (!text) return null;
  let join: string | undefined;
  const lead = LEADING.exec(text);
  if (lead) { join = lead[1]; text = text.slice(lead[0].length); }
  text = text.replace(/^(また|さらに|なお)[、]\s*/u, '');

  let head: string | undefined;
  const parts = splitTop(text, '：', true);
  if (parts.length > 1 && !isRatio(text, parts[0]!.length - 1)) {
    const h = parts[0]!.slice(0, -1).trim();
    const body = parts.slice(1).join('').trim();
    if (h && body && h.length <= 24 && !/[→。]/.test(h)) { head = h; text = body; }
  }

  // 「成分元素の質量計算：」のように次の内容を予告する文は、見出しにする
  if (/[：:]$/.test(text) && text.length <= 30) return { kind: 'label', text: text.slice(0, -1), join };

  // 大小の順。「沸点：A＞B、酸の強さ：C＞D」のような別々の順は、決して1本につながない
  const order = (s: string) => splitTop(s, '＞≫');
  const clauses = splitTop(text, '、').flatMap((c) => splitTop(c, '／'));
  if (clauses.length > 1 && clauses.some((c) => order(c).length >= 3)) {
    return { kind: 'list', head, join, items: clauses.map(sentenceBlock).filter((b): b is Block => Boolean(b)) };
  }
  const rank = order(text);
  if (rank.length >= 3) return { kind: 'rank', head, nodes: rank, join };

  // 「…のは、〜ためである」は、理由を先に置く
  const rev = /^(.{4,}?)のは、?(.{4,}?)(ため|から)(?:である|です|だ)?$/u.exec(text);
  if (rev) return { kind: 'flow', head, join, nodes: [...causal(rev[2]!).map((n, i, a) => (i === a.length - 1 ? { ...n, link: rev[3]! } : n)), { text: rev[1]! }] };

  const chem = toRow(text);
  const ja = (text.match(/[ぁ-んァ-ヶ一-龥]/g)?.length ?? 0) / text.length;
  if (ja < 0.35 && /[→⟶]/.test(text) && chem.kind !== 'chain' && /[+＋]/.test(text)) return { kind: 'formula', head, lines: splitTop(text, '／'), join };
  if (ja < 0.35 && /[0-9][^。]*[＝=]|[＝=][^。]*[0-9]|^\u0001\d+\u0002$/.test(text) && /[×÷／/\u0001]|[＝=].*[＝=]/.test(text)) {
    return { kind: 'formula', head, lines: splitTop(text, '⇒⟹'), join };
  }

  const cols = compare(text);
  if (cols) return { kind: 'compare', cols, join };
  const tbl = table(text);
  if (tbl) return { ...tbl, join, ...(head ? { head } : {}) } as Block;
  if (chem.kind === 'chain') return { kind: 'flow', head: head ?? chem.head, join, nodes: chem.nodes.map((n) => ({ text: n })) };
  const list = splitTop(text, '／');
  // 「／」は並列（順番ではない）ので、矢印でつながず並べる
  if (list.length > 1) return { kind: 'list', head, join, items: list.map(sentenceBlock).filter((b): b is Block => Boolean(b)) };
  return { ...flow(text, head), join };
}

/* つなぎの言葉だけが残った文は、箱にしない */
const ONLY_LINK = /^(となる|である|です|だ|より|よって|したがって|ゆえに|つまり|だから)?[。！!：:]*$/u;

const sentences = (line: string): Block[] =>
  splitTop(line, '。！', true).filter((s) => !ONLY_LINK.test(s.trim())).map(sentenceBlock).filter((b): b is Block => Boolean(b));

/** 図の部品の中の文字（重複の判定と、数式の戻しに使う） */
function mapText(b: Block, f: (s: string) => string): Block {
  const node = (n: DNode) => ({ ...n, text: f(n.text) });
  switch (b.kind) {
    case 'flow': return { ...b, head: b.head && f(b.head), nodes: b.nodes.map(node) };
    case 'compare': return { ...b, cols: b.cols.map((c) => mapText(c, f) as Flow) };
    case 'list': return { ...b, head: b.head && f(b.head), items: b.items.map((c) => mapText(c, f)) };
    case 'table': return { ...b, head: b.head && f(b.head), rows: b.rows.map(([k, v]) => [f(k), f(v)]) };
    case 'rank': return { ...b, head: b.head && f(b.head), nodes: b.nodes.map(f) };
    case 'formula': return { ...b, head: b.head && f(b.head), lines: b.lines.map(f) };
    case 'judge': return { ...b, body: b.body.map((c) => mapText(c, f)) };
    default: return { ...b, text: f(b.text) };
  }
}

const norm = (s: string) => s.replace(/[\s　。、！!「」（）()]/g, '');

/** 解説の全文を、上から順の図の部品にする */
export function diagramOf(source: string): Block[] {
  const math: string[] = [];
  const text = guardDivision(source).replace(/\$\$[\s\S]+?\$\$|\$[^$\n]+?\$/g, (m) => `\u0001${math.push(m) - 1}\u0002`);
  // 「の…」「を…」で始まる行は、式で改行された前の行の続き
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean).reduce<string[]>((all, l) => {
    if (all.length && /^[のを]/u.test(l) && !/[。！]$/.test(all[all.length - 1]!)) all[all.length - 1] += l;
    else all.push(l);
    return all;
  }, []);
  const first = lines[0]?.replace(/[。！]$/, '') ?? '';
  const out: Block[] = [];
  const seen = new Set<string>();
  const fresh = (b: Block) => {
    let all = '';
    mapText(b, (s) => { all += s; return s; });
    const key = norm(all);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  };
  const push = (blocks: Block[]) => { out.push(...blocks.filter(fresh)); };

  for (let raw of lines) {
    if (first.length > 6 && raw !== lines[0]) raw = raw.split(`（要点：${first}）`).join('');
    const sec = /^【([^】]+)】\s*(.*)$/u.exec(raw);
    if (sec) {
      const [, title, rest] = sec;
      if (/解き方の流れ/.test(title!)) {
        const items = rest!.split(/\s*[／/]\s*(?=[(（]\d)|\s+(?=[(（]\d[)）])/u).map((s) => s.replace(/^[(（]\d+[)）]\s*/u, '').split(`（要点：${first}）`).join(''));
        const blocks = items.flatMap(sentences).filter(fresh).filter((b) => {
          // 前に出た内容と同じ手順はもう一度描かない
          let all = '';
          mapText({ ...b, head: undefined } as Block, (s) => { all += s; return s; });
          const key = norm(all);
          return ![...seen].some((k) => k !== key && k.includes(key));
        });
        if (blocks.length) out.push({ kind: 'label', text: '解き方の流れ' }, ...blocks);
        continue;
      }
      const tone = /正しい/.test(title!) ? 'ok' as const : /誤り/.test(title!) ? 'ng' as const : undefined;
      const body = sentences(rest!).filter(fresh);
      if (body.length || !rest) out.push({ kind: 'label', text: title!, tone }, ...body);
      continue;
    }
    const judge = /^(?:[・●※]\s*)?([①-⑳]|[a-eア-オ](?=は|[：:]))(?:は|[：:])?\s*(正しい|誤り)(?:[。！：:]\s*|\s+|$)(.*)$/u.exec(raw);
    if (judge) {
      out.push({ kind: 'judge', mark: judge[1]!, ok: judge[2] === '正しい', body: sentences(judge[3]!) });
      continue;
    }
    push(sentences(raw));
  }
  // 「一方」で始まる文は、直前の流れと左右に並べる
  for (let i = out.length - 1; i > 0; i--) {
    const cur = out[i]!;
    const prev = out[i - 1]!;
    if (cur.kind === 'flow' && prev.kind === 'flow' && /^(一方|これに対し|反対に|逆に)/.test(cur.nodes[0]!.text)) {
      out.splice(i - 1, 2, { kind: 'compare', cols: [prev, cur], join: prev.join });
    }
  }
  const restore = (s: string) => s.replace(/\u0001(\d+)\u0002/g, (_, i) => math[Number(i)]!);
  // 区切りで ** の片方だけが残ったら外す
  const tidy = (s: string) => restoreDivision(restore((s.split('**').length % 2 ? s : s.split('**').join(''))));
  return out.filter((b, i) => !(b.kind === 'label' && !b.tone && out[i + 1]?.kind === 'label')).map((b) => mapText(b, tidy));
}
