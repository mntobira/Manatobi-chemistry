import type { ChemProblemSpec } from '../../types';
import { kProblem, type KItem } from './kyotsuKit';
import { PRINT_STEPS } from './printSteps';
import { q } from './qk';

/**
 * まとめプリントの内容を、共通テストの出題形式で問う部品。
 * 記述は "+本文|理由"（正しい）または "-本文|理由"（誤り）。
 */
type Item = Omit<KItem, 'label'>;
type Pair = readonly [string, string];

const MARKS = '①②③④⑤⑥';
const ask = (n: number, what = 'もの') => `最も適当な${what}を、次の①〜${MARKS[n - 1]}のうちから一つ選べ。`;
const full = (rule: string) => (rule.length > 10 ? rule : `プリントの要点：${rule}`);
const pad = (why: string, rule: string) => (why.length >= 22 ? why : `${why}（要点：${full(rule)}）`);
const parse = (s: string) => {
  const [text, why = ''] = s.slice(1).split('|') as [string, string?];
  return { ok: s.startsWith('+'), text, why };
};

/** 正解の位置が偏らないように、本文から決まる量だけ回転する。 */
function rotate(pairs: Pair[], key: string): Pair[] {
  let h = 2166136261;
  for (const ch of key) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const shift = (h >>> 0) % pairs.length;
  return pairs.map((_, i) => pairs[(i - shift + pairs.length) % pairs.length]!);
}

/** 4つの記述から選ぶ。正しい記述が1つなら「正しいもの」、3つなら「誤りを含むもの」を問う。 */
export function S(topic: string, rule: string, statements: readonly string[]): Item {
  const list = statements.map(parse);
  const trues = list.filter(s => s.ok).length;
  if (list.length !== 4 || (trues !== 1 && trues !== 3)) throw new Error(`S: ${topic}`);
  const wantTrue = trues === 1;
  const pairs = rotate(
    list.map(s => [`${s.ok === wantTrue ? '*' : ''}${s.text}`, pad(s.why, rule)] as const),
    topic + list[0]!.text,
  );
  const judged = pairs.map(([t, why], i) => {
    const s = list.find(x => x.text === t.replace(/^\*/, ''))!;
    return `${MARKS[i]}${s.ok ? '○' : '×'} ${why}`;
  }).join('\n');
  return q(
    `${topic}に関する記述として${wantTrue ? '正しい' : '誤りを含む'}ものはどれか。${ask(4)}`,
    pairs, full(rule), `${full(rule)}\n${judged}\n`,
    ['①〜④を一つずつ、プリントの定義や具体例と照合して正誤をつける。', `判断の軸：${rule}`],
  );
}

/** a〜cの記述のうち、正しいものをすべて選んだ組合せ（正しい記述は1つか2つ）。 */
export function C(topic: string, rule: string, statements: readonly string[]): Item {
  const list = statements.map(parse);
  const trues = list.flatMap((s, i) => (s.ok ? [i] : []));
  if (list.length !== 3 || trues.length < 1 || trues.length > 2) throw new Error(`C: ${topic}`);
  const names = ['a', 'b', 'c'];
  const sets = [[0], [1], [2], [0, 1], [0, 2], [1, 2]];
  const judged = list.map((s, i) => `${names[i]}は${s.ok ? '正しい' : '誤り'}：${s.why}`);
  const pairs = sets.map(set => {
    const hit = set.join() === trues.join();
    const diff = [0, 1, 2].filter(i => set.includes(i) !== list[i]!.ok);
    const why = hit ? judged.join('') : diff.map(i => judged[i]).join('');
    return [`${hit ? '*' : ''}${set.map(i => names[i]).join('・')}`, pad(why, rule)] as const;
  });
  const body = list.map((s, i) => `${names[i]}　${s.text}`).join('\n');
  return q(
    `${topic}に関する次の記述a〜cのうち、正しいものをすべて選んだ組合せはどれか。${ask(6)}\n${body}`,
    pairs, full(rule), `${full(rule)}\n${judged.join('\n')}\n`,
    ['a〜cをそれぞれ独立に正誤判定する。迷う記述は最後に回す。', `判断の軸：${rule}`],
  );
}

/** 空欄の組合せ・物質の組・数値を選ぶ。選択肢は "本文|理由"、先頭の * が正解。 */
export function K(question: string, rule: string, options: readonly string[], what = 'もの'): Item {
  let pairs: Pair[] = options.map(o => {
    const [text, why = ''] = o.split('|') as [string, string?];
    return [text, pad(why, rule)] as const;
  });
  // 数値の選択肢は書いた順（昇順）のまま出す
  if (what !== '数値') pairs = rotate(pairs, question);
  const hit = pairs.find(([t]) => t.startsWith('*'))![1];
  const item = q(
    `${question}${ask(pairs.length, what)}`,
    pairs, full(rule), `${full(rule)}\n`,
    // 予備。実際の解き方は printSteps.ts に設問ごとに書く（P で差し替える）
    [`使う知識を決める：${rule}`, `条件に当てはめる：${hit}`],
  );
  // 要点は解説の先頭にあるので、正解の根拠には重ねて書かない
  return { ...item, explanation: item.explanation.replace(`（要点：${full(rule)}）`, '') };
}

export function P(chapter: string, suffix: string, title: string, items: Item[]): ChemProblemSpec {
  return kProblem({
    id: `${chapter}_${suffix}`,
    chapter,
    title: `【共通テスト形式】${title}`,
    stem: `共通テスト形式：${title}`,
    format: 'statement_judge',
    items: items.map((it, i) => {
      const steps = PRINT_STEPS[`${chapter}_${suffix}_q${i + 1}`];
      return { ...it, ...(steps ? { steps } : {}), label: `問${i + 1}` };
    }),
  });
}
