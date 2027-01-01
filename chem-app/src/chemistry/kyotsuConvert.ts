/**
 * 共通テスト形式への「非破壊」変換
 * ------------------------------------------------------------
 * 既存問題（図・表・問題文・解説）は 1 文字も消さず、次の 2 点だけを共通テスト本番の型に揃える。
 *
 *  1. 設問文の型：
 *       「誤りを含むものを、次の①〜④のうちから一つ選べ。」
 *     → 「誤りを含むものはどれか。最も適当なものを、次の①〜④のうちから一つ選べ。」
 *       「正しいものを、次の①〜④…」 → 「最も適当なものを、次の①〜④…」
 *  2. 「組合せ」問題を 6 択のマス目（a×b の全パターン）にする：
 *       ①〜④ は元のまま（番号・正解・解説の「①」参照は不変）、⑤⑥ を追加。
 *       追加する選択肢は「正解から 1 要素だけ入れ替えた組」を優先して作り、
 *       どの要素が誤りかを選択肢ごとに説明する。
 */
import type { ChemMockItem, ChemProblemSpec, ChemSubItem } from './types';

const SEP_RE = /[\s\u3000]*／[\s\u3000]*/;
const LABEL_RE = /^([^：／]{1,30}?)\s*：\s*(.+?)\s*$/;
/** 1つの欄に「Ⅰ：…　Ⅱ：…」「ア：26, イ：26」と複数の項目が並ぶときの区切り */
const INNER_SEP_RE = /(?:\u3000+|[,、]\s*)(?=[^\s\u3000,、：]{1,8}：)/;

export function normalizeKyotsuPrompt(prompt: string): string {
  let p = prompt;
  p = p.replace(
    /誤りを含むもの(?:を|は)、?\s*((?:次の)?①〜④のうちから(?:一つ|1つ)選べ)/,
    '誤りを含むものはどれか。最も適当なものを、$1',
  );
  p = p.replace(
    /(^|[。、\s])正しいものを、?\s*((?:次の)?①〜④のうちから(?:一つ|1つ)選べ)/,
    '$1最も適当なものを、$2',
  );
  return p;
}

interface Parsed {
  labels: string[];
  vals: string[];
  parts: string[];
}

function parseChoice(c: string): Parsed | null {
  const parts = c.split(SEP_RE).map(s => s.trim()).filter(Boolean);
  if (parts.length < 2 || parts.length > 3) return null;
  const labels: string[] = [];
  const vals: string[] = [];
  for (const part of parts) {
    const m = LABEL_RE.exec(part);
    if (!m) return null;
    labels.push(m[1]!.trim());
    vals.push(m[2]!.trim());
  }
  return { labels, vals, parts };
}

function* product<T>(lists: readonly (readonly T[])[], i = 0, acc: T[] = []): Generator<T[]> {
  if (i === lists.length) {
    yield [...acc];
    return;
  }
  for (const v of lists[i]!) {
    acc.push(v);
    yield* product(lists, i + 1, acc);
    acc.pop();
  }
}

/** 誤りの欄と正しい欄を項目ごとに比べ、違う項目だけを文にする */
function describeWrongPart(wrongPart: string, rightPart: string) {
  const split = (part: string) => part.split(INNER_SEP_RE).map(s => LABEL_RE.exec(s));
  let wrong = split(wrongPart);
  let right = split(rightPart);
  const comparable = wrong.length === right.length
    && wrong.every((m, i) => m && right[i] && m[1] === right[i]![1]);
  if (!comparable) {
    wrong = [LABEL_RE.exec(wrongPart)];
    right = [LABEL_RE.exec(rightPart)];
  }
  return wrong.flatMap((m, i) => (m![2] === right[i]![2]
    ? []
    : [`「${m![1]}」は「${m![2]}」ではなく「${right[i]![2]}」が正しい`]));
}

/** 4 択の「組合せ」設問を 6 択へ。変換できない場合は null */
export function expandCombinationTo6(sub: ChemSubItem): ChemSubItem | null {
  const prompt = sub.prompt ?? '';
  if (!/組合せ|組み合わせ/.test(prompt)) return null;
  if (/誤り|適当でない|不適|誤っ|でないもの/.test(prompt)) return null;
  if (sub.multiAnswer || sub.choices.length !== 4) return null;

  const parsed = sub.choices.map(parseChoice);
  if (parsed.some(p => !p)) return null;
  const ps = parsed as Parsed[];
  const n = ps[0]!.labels.length;
  if (ps.some(p => p.labels.length !== n || p.labels.some((l, i) => l !== ps[0]!.labels[i]))) return null;

  const correct = ps[sub.answer]!;
  const partText: Map<string, string>[] = Array.from({ length: n }, () => new Map());
  const perCol: string[][] = Array.from({ length: n }, () => []);
  for (const p of ps) {
    p.vals.forEach((v, i) => {
      if (!partText[i]!.has(v)) {
        partText[i]!.set(v, p.parts[i]!);
        perCol[i]!.push(v);
      }
    });
  }
  const existing = new Set(ps.map(p => p.vals.join('\u0000')));
  const cands: { vals: string[]; diff: number[] }[] = [];
  for (const vals of product(perCol)) {
    if (existing.has(vals.join('\u0000'))) continue;
    const diff = vals.map((v, i) => (v !== correct.vals[i] ? i : -1)).filter(i => i >= 0);
    cands.push({ vals, diff });
  }
  if (cands.length < 2) return null;
  // 同じ値が 2 欄に入る組（例: B も E も NaCl）は不自然なので、他に候補があれば使わない
  const repeats = (vals: readonly string[]) => (new Set(vals).size < vals.length ? 1 : 0);
  cands.sort((a, b) => repeats(a.vals) - repeats(b.vals) || a.diff.length - b.diff.length);
  const chosen = cands.slice(0, 2);

  const sepMatch = SEP_RE.exec(sub.choices[sub.answer]!);
  const sep = sepMatch ? sepMatch[0] : '　／　';

  const newChoices = chosen.map(c => c.vals.map((v, i) => partText[i]!.get(v)!).join(sep));
  const newReasons = chosen.map(c => {
    const bad = c.diff
      .flatMap(i => describeWrongPart(partText[i]!.get(c.vals[i]!)!, correct.parts[i]!))
      .join('。');
    return `${bad}。`;
  });

  return {
    ...sub,
    prompt: normalizeKyotsuPrompt(prompt).replace(/①〜④/g, '①〜⑥'),
    choices: [...sub.choices, ...newChoices],
    reasons: [...sub.reasons, ...newReasons],
    baseChoiceCount: 4,
  };
}

export function convertSubItem(sub: ChemSubItem): ChemSubItem {
  if (sub.multiAnswer) return sub;
  const expanded = expandCombinationTo6(sub);
  if (expanded) return expanded;
  if (sub.prompt) {
    const np = normalizeKyotsuPrompt(sub.prompt);
    if (np !== sub.prompt) return { ...sub, prompt: np };
  }
  return sub;
}

/** 図・表・問題文はそのまま、subItems だけを変換した問題を返す */
export function convertProblemToKyotsu(p: ChemProblemSpec): ChemProblemSpec {
  let changed = false;
  const subItems = p.subItems.map(s => {
    const c = convertSubItem(s);
    if (c !== s) changed = true;
    return c;
  });
  return changed ? { ...p, subItems } : p;
}

/** 模試の設問（設問文は stem）を同じ規則で変換する */
export function convertMockItem(item: ChemMockItem): ChemMockItem {
  const converted = convertSubItem({ ...item, prompt: item.stem });
  if (converted.prompt === item.stem && converted.choices === item.choices) return item;
  const { prompt, ...rest } = converted;
  return { ...item, ...rest, stem: prompt ?? item.stem } as ChemMockItem;
}
