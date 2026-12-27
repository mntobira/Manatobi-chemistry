/*
 * 化学の問題文・解説の「見せ方」部品（問題画面と解説画面で共通）2026-12-26
 *  - PromptText … (a)〜(e)／ア〜オ の箇条を1項目ずつの行にする
 *  - RankChains … 本文にある「O ＞ Si ＞ Al ＞ Fe」の順位を図にする（本文にある内容だけを使う）
 */
import { formatText } from '../utils/textFormatter';
import { splitUnits } from './chemFit';
import { breakItems, splitNote, splitOption } from './chemOptionLayout';
import './chem-text.css';

const ITEM = /^\s*(?:[(（]([a-eア-オ])[)）]|([ア-オA-HⅠ-Ⅴ])\s*[:：])\s*(.+)$/;

const withNote = (text: string) => {
  const [main, note] = splitNote(text);
  return <>{formatText(main)}{note && <span className="ct-note">{formatText(note)}</span>}</>;
};

/** 選択肢の文。区切り記号「／」で並べず、項目ごとに改行する */
export function OptionBody({ text, differs }: { text: string; differs?: readonly number[] }) {
  const segs = splitOption(text);
  if (segs.length < 2) return withNote(text);
  return (
    <span className="ct-segs">
      {segs.map((s, i) => {
        const m = /^((?:[A-HⅠ-Ⅴア-オ](?:（[^（）]{1,14}）)?|[(（][a-eア-オ][)）]))[ \u3000]*([：:]?)[ \u3000]*(.+)$/.exec(s);
        return m && (m[2] || /^[(（]/.test(m[1]!))
          ? <span className="ct-seg" key={i} data-diff={differs?.includes(i) || undefined}><b>{m[1]}{m[2]}</b><span>{withNote(m[3]!)}</span></span>
          : <span className="ct-seg" key={i} data-diff={differs?.includes(i) || undefined}><span>{withNote(s)}</span></span>;
      })}
    </span>
  );
}

/** units：問題画面で、入らないときに行・文の単位で送れるようにする */
export function PromptText({ text: source, units = false }: { text: string; units?: boolean }) {
  const text = breakItems(source);
  const lines = text.split('\n').filter((l) => l.trim());
  const listed = lines.filter((l) => ITEM.test(l)).length >= 2;
  if (!listed && !units) return <>{formatText(text)}</>;
  const rows: string[][] = units ? splitUnits(text) : lines.map((l) => [l]);
  return (
    <>
      {rows.map((row, i) => {
        const m = listed ? row.join('').match(ITEM) : null;
        if (m) {
          return <span className="ct-item" key={i} data-unit={units ? 'text' : undefined}><b>{m[1] || m[2]}</b><span>{formatText(m[3])}</span></span>;
        }
        return (
          <span className="ct-line" key={i} data-unit-group={units ? '' : undefined}>
            {units ? row.map((s, k) => <span data-unit="text" key={k}>{formatText(s)}</span>) : formatText(row[0]!)}
          </span>
        );
      })}
    </>
  );
}

const NODE = String.raw`(?:[A-Z][a-z]?[₀-₉0-9]?){1,2}(?:\s*[（(][^（()）＞>]{1,8}[%％][!！]?[)）])?`;
// 長い並びや化学式の一部だけを切り出して順位を誤らないよう、前後を確認する
const EDGE = String.raw`A-Za-z0-9₀-₉⁺⁻²³+\-^_`;
const CHAIN = new RegExp(`(?<![${EDGE}])(?<![＞>]\\s*)${NODE}(?:\\s*[＞>]\\s*${NODE}){2,}(?![${EDGE}])(?!\\s*[（(＞>])`, 'g');

// 図にするのは「物質の組成」の順位だけ。酸化力などの比較は誤りの選択肢が本文に混ざるため図にしない
const TOPIC = /乾燥空気|地殻|人体|海水/g;
export type RankChain = { topic: string; nodes: { el: string; pct: string }[] };

/** 同じ組成の同じ並びは1回だけ。割合が書かれている方を採用する */
export function extractRankChains(text: string): RankChain[] {
  const plain = text.replace(/\$|\\mathrm|[{}]/g, '');
  const found = new Map<string, RankChain>();
  for (const m of plain.matchAll(CHAIN)) {
    const topic = plain.slice(Math.max(0, m.index - 90), m.index).match(TOPIC)?.pop();
    if (!topic) continue;
    const nodes = m[0].split(/\s*[＞>]\s*/).map((n) => {
      const [, el = n, pct = ''] = n.match(/^([A-Za-z₀-₉0-9]+)\s*(?:[（(]\s*(.*?)[!！]?\s*[)）])?$/) ?? [];
      return { el, pct };
    });
    const key = topic + nodes.map((n) => n.el).join('>');
    const score = (l: { pct: string }[]) => l.filter((n) => n.pct).length;
    const prev = found.get(key);
    if (!prev || score(nodes) > score(prev.nodes)) found.set(key, { topic, nodes });
  }
  return [...found.values()];
}

export function RankChains({ text }: { text: string }) {
  const chains = extractRankChains(text);
  if (!chains.length) return null;
  return (
    <div className="ct-ranks" data-rank-chains>
      {chains.map(({ topic, nodes }, i) => (
        <figure key={i}>
          <figcaption>{topic}で多い順</figcaption>
          <ol className="ct-rank">
            {nodes.map((n, j) => (
              <li key={j}><i>{j + 1}位</i><b>{n.el}</b>{n.pct && <small>{n.pct}</small>}</li>
            ))}
          </ol>
        </figure>
      ))}
    </div>
  );
}

/** 長い解説は1文ごとに改行する（表・見出しの行はそのまま） */
export const breakSentences = (text: string) =>
  text.split('\n').map((l) => (/[|｜【$]|\*\*/.test(l) ? l : l.replace(/。(?![」』）)\s]|$)/g, '。\n'))).join('\n');
