import type { ChemProblemSpec, ChemQuestionFormat } from '../../types';
import { kProblem, type KItem } from './kyotsuKit';

/** 選択肢は [本文, 理由]。本文の先頭の * が正解（2つ付けると完答）。 */
export function q(
  prompt: string,
  options: readonly (readonly [string, string])[],
  rule: string,
  explanation: string,
  steps: readonly string[],
): Omit<KItem, 'label'> {
  const correct = options.flatMap(([c], i) => (c.startsWith('*') ? [i] : []));
  return {
    prompt,
    choices: options.map(([c]) => c.replace(/^\*/, '')),
    reasons: options.map(([c, r]) => {
      const hit = c.startsWith('*');
      // 「誤りを選ぶ」問題では、記述の正誤と解答の正誤が逆になるため言い分ける
      if (/誤りを含む|誤っているもの/.test(prompt)) return `${hit ? 'これが答え。' : '答えではない。'}${r}`;
      return `${hit ? '正しい。' : '誤り。'}${r}`;
    }),
    ...(correct.length > 1 ? { multi: correct } : { answer: correct[0]! }),
    skill: rule.split(/[。、]/)[0]!,
    printRule: rule,
    explanation: `${explanation}【正解の根拠】${options.filter(([c]) => c.startsWith('*')).map(([, r]) => r).join('')}`,
    steps,
    points: 3,
  };
}

/** 数値の選択肢は昇順のまま。それ以外は正解の位置が偏らないように id から決まる量だけ回転する。 */
function spread(it: Omit<KItem, 'label'>, key: string): Omit<KItem, 'label'> {
  if (it.answer === undefined || it.choices.every(c => /^(約 )?[0-9]/.test(c))) return it;
  const n = it.choices.length;
  let h = 2166136261;
  for (const ch of key) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const shift = (h >>> 0) % n;
  const rot = <T,>(a: readonly T[]) => a.map((_, i) => a[(i - shift + n) % n]!);
  return { ...it, choices: rot(it.choices), reasons: rot(it.reasons), answer: (it.answer + shift) % n };
}

/** 問題1題。id は章IDと接尾辞から作り、設問ラベルは自動で振る。 */
export function p(
  chapter: string,
  suffix: string,
  title: string,
  stem: string,
  items: readonly Omit<KItem, 'label'>[],
  figure?: readonly [name: string, caption: string],
  format: ChemQuestionFormat = 'experiment_inquiry',
): ChemProblemSpec {
  return kProblem({
    id: `${chapter}_${suffix}`,
    chapter,
    title,
    stem,
    format,
    items: items.map((it, i) => ({ ...spread(it, `${chapter}_${suffix}_${i}`), label: `問${i + 1}` })),
    ...(figure ? { imageUrl: `/chemistry/figures/kyotsu/${figure[0]}.svg`, imageCaption: figure[1] } : {}),
  });
}
