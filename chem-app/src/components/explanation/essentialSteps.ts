/* 手順の文から、どの問題にも同じ定型文と、すでに「答え・決め手」に出ている文を除く（2026-12-29）。文は作らない。 */
const BOILER = [
  /独立して[◯○]×判定する/,
  /^[◯○]と判定したものを全部マーク/,
  /^個数チェック/,
  /一つずつ.{0,24}照合して正誤/,
  /^検算と選択肢の確定：[\s\S]*(消去する|消去。)/,
  /^結論と誤答消去：/,
];

const norm = (s: string) => s.replace(/[\s　。、！!「」（）()【】・：:]/g, '');

export function essentialSteps(steps: readonly string[], shown: readonly string[] = []): string[] {
  const seen = new Set(shown.map(norm).filter(Boolean));
  const out: string[] = [];
  for (const raw of steps) {
    let text = raw.trim().replace(/^(?:[①-⑳]|[(（][0-9]+[)）])\s*/, '');
    if (BOILER.some((re) => re.test(text))) continue;
    text = text
      .replace(/^(?:使う知識を決める|条件に当てはめる|判断の軸|型の適用)：/, '')
      .replace(/（要点：[\s\S]*）\s*$/u, '')
      .trim();
    const key = norm(text);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(text);
  }
  return out;
}
