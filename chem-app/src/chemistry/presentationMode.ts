/**
 * 化学の演習画面の見せ方を問題ごとに切り替える判定。
 *
 *   deck    … 上＝資料デッキ／下＝選択肢の1画面分割。短い問題向け。
 *   reading … 「問題・資料」と「問N」を分けて読む形式。文章・図・選択肢が多い問題向け。
 *
 * 純関数にしてあるので tests/ で挙動を固定できる（UI 側は結果だけを見る）。
 */
import type { Problem } from '../types/curriculum';

export type ChemPresentationMode = 'deck' | 'reading';

/** 本文の表記ゆれ（空白・Markdown表の罫線）を除いた「読む量」 */
function readableLength(text: string): number {
  return text
    .replace(/^\|.*\|$/gm, '')
    .replace(/[\s　]+/g, '')
    .length;
}

function hasMarkdownTable(text: string): boolean {
  return /^\|.+\|\s*$/m.test(text) && /^\|[\s:|-]+\|\s*$/m.test(text);
}

export interface ChemModeMetrics {
  stemChars: number;
  hasVisual: boolean;
  subCount: number;
  maxChoiceCount: number;
  /** 1小問あたりの選択肢本文の合計文字数の最大 */
  maxChoiceChars: number;
  /** 設問文（prompt）の最長 */
  maxPromptChars: number;
  allMultipleChoice: boolean;
}

export function chemModeMetrics(p: Pick<Problem, 'text' | 'imageUrl' | 'chemFigures' | 'chemDataTable' | 'subQuestions'>): ChemModeMetrics {
  const subs = p.subQuestions ?? [];
  const choiceChars = subs.map(s => (s.optionTexts ?? []).reduce((n, t) => n + readableLength(String(t ?? '')), 0));
  const promptChars = subs.map(s => readableLength(String(s.blankHint ?? s.label ?? '')));
  return {
    stemChars: readableLength(p.text ?? ''),
    hasVisual: Boolean(p.imageUrl || (p.chemFigures && p.chemFigures.length > 0) || p.chemDataTable || hasMarkdownTable(p.text ?? '')),
    subCount: subs.length,
    maxChoiceCount: subs.reduce((m, s) => Math.max(m, s.options?.length ?? 0), 0),
    maxChoiceChars: choiceChars.reduce((m, n) => Math.max(m, n), 0),
    maxPromptChars: promptChars.reduce((m, n) => Math.max(m, n), 0),
    allMultipleChoice: subs.length > 0 && subs.every(s => s.type === 'multiple_choice'),
  };
}

/**
 * 自動判定。
 * ・選択式以外（並べ替え・記述）が混ざる → deck
 * ・図表や長い本文／選択肢／設問がある → reading
 * ・PCでは小問が複数ある → reading
 * ・短い正誤4択など → deck
 */
export function chemPresentationMode(
  p: Parameters<typeof chemModeMetrics>[0],
  opts: { desktop?: boolean } = {},
): ChemPresentationMode {
  const m = chemModeMetrics(p);
  if (!m.allMultipleChoice) return 'deck';
  if (m.hasVisual) return 'reading';
  if (m.stemChars >= 220) return 'reading';
  if (m.maxChoiceChars >= 300) return 'reading';
  if (m.maxPromptChars >= 140) return 'reading';
  if (m.maxPromptChars + m.maxChoiceChars >= 180) return 'reading';
  if (opts.desktop && m.subCount >= 2) return 'reading';
  if (m.subCount >= 3 && m.stemChars >= 140) return 'reading';
  return 'deck';
}
