/**
 * 解説に載せる「まとめプリントの抜粋」を選ぶ。
 * 小問の正解・解説と、プリントの各かたまりの言葉（2文字の並び）の重なりで点を付ける。
 * 珍しい言葉ほど重くし、重なりが少ないときは何も出さない（無関係な抜粋を出さないため）。
 */
import { groupBlocks } from './summaryPaginate';
import type { SummaryBlock } from './summaryPrint.types';

export interface ExcerptQuery {
  /** 小問の主題。ここの言葉がある程度載っている箇所だけを出す */
  theme: string;
  /** 正解の選択肢・主題など、強く効かせる言葉 */
  key: string;
  /** 解説・問いの文 */
  body: string;
}

/** 問題文によく出る言い回しは、内容の手がかりにしない */
const NOISE = /記述として|正しいもの|誤っているもの|最も適当な|次のうち|から一つ選べ|選べ|である|という|ことが|ものを|どれか|について|下線部|組合せ/g;

function grams(text: string): Set<string> {
  const out = new Set<string>();
  // 「不純物」は「純物質」と別の言葉なので、2文字の並びが重ならないように置き換える
  const clean = text.normalize('NFKC').replace(NOISE, ' ').replace(/不純物/g, ' 不純 ');
  // ひらがなだけの並びは助詞・語尾が多いので使わない
  for (const chunk of clean.split(/[^0-9A-Za-z\u30a1-\u30fa\u30fc\u4e00-\u9fff]+/)) {
    for (let i = 0; i + 1 < chunk.length; i += 1) out.add(chunk.slice(i, i + 2));
  }
  return out;
}

/** かたまりの中の本文と図のラベルだけを集める（図形の種類や色などの指定は読まない） */
export function blockText(value: unknown): string {
  if (typeof value === 'string') return /[\u3040-\u30ff\u4e00-\u9fff]/.test(value) ? ` ${value} ` : '';
  if (Array.isArray(value)) return value.map(blockText).join('');
  if (!value || typeof value !== 'object') return '';
  return Object.entries(value)
    .map(([k, v]) => (k === 'r' && Array.isArray(v) ? v.map(run => run.t ?? run.m ?? '').join('') : blockText(v)))
    .join('');
}

/** 例題・練習問題のかたまりは、解説の抜粋にしない */
const EXERCISE = /いくらか|求めよ|答えよ|選べ|何\s*(g|mol|mL|L)か|〈解説〉|[(（][ 　]*[ア-ン][ 　]*[)）]|[A-Z][a-z]?[＝=][0-9]+[．.]?[0-9]*[、,]/;

export function pickExcerpt(units: readonly SummaryBlock[][], query: ExcerptQuery): SummaryBlock[] | null {
  // 見出しと本文が別のかたまりになっていることがあるので、同じ単元の続き3つまでをまとめた候補も作る
  const groups: SummaryBlock[][] = [];
  for (const blocks of units) {
    const own = groupBlocks(blocks).map(g => g.map(i => blocks[i]));
    own.forEach((g, i) => {
      groups.push(g);
      let joined = g;
      for (const next of own.slice(i + 1, i + 3)) {
        joined = [...joined, ...next];
        if (blockText(joined).length > 260) break;
        groups.push(joined);
      }
    });
  }
  const texts = groups.map(g => blockText(g));
  const sets = texts.map(t => grams(t));
  const theme = grams(query.theme);
  // 主題の言葉の3割以上（2〜4個）が載っていない箇所は、別の話題とみなす
  const need = Math.min(4, Math.max(Math.min(2, theme.size), Math.ceil(theme.size * 0.35)));
  const key = grams(`${query.key} ${query.theme}`);
  const body = grams(query.body);
  const df = new Map<string, number>();
  for (const s of sets) for (const g of s) df.set(g, (df.get(g) ?? 0) + 1);
  let best = -1;
  let bestScore = 0;
  let bestTheme = 0;
  sets.forEach((set, i) => {
    if (texts[i].length > 700 || EXERCISE.test(texts[i])) return;
    const themeHits = [...theme].filter(g => set.has(g)).length;
    if (themeHits < need) return;
    let keyHits = 0;
    let score = 0;
    let hits = 0;
    for (const g of new Set([...key, ...body])) {
      if (!set.has(g)) continue;
      const rarity = Math.log(1 + sets.length / (df.get(g) ?? 1));
      score += rarity * (key.has(g) ? 2 : 1);
      hits += 1;
      if (key.has(g)) keyHits += 1;
    }
    // 長いかたまりほど偶然重なりやすいので割り引く
    score /= Math.pow(Math.max(60, set.size), 0.35);
    if (hits < 4 || keyHits < 2 || score < 2.2) return;
    if (themeHits > bestTheme || (themeHits === bestTheme && score > bestScore)) [best, bestScore, bestTheme] = [i, score, themeHits];
  });
  if (best < 0) return null;
  // 末尾に「例）…」の見出しだけが残ると、続きの図がないので外す
  const picked = [...groups[best]];
  while (picked.length > 1) {
    const last = blockText(picked[picked.length - 1]).replace(/\s+/g, '');
    if (!/^例[）)]?/.test(last) || last.length > 30) break;
    picked.pop();
  }
  return picked;
}
