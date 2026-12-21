/**
 * 化学の演習画面（スマホ）の「見せ方」を問題ごとに切り替える判定。
 *
 *   deck    … 上＝資料デッキ／下＝選択肢 の1画面分割。並べ替え・記述が混ざる問題のみ。
 *   reading … 英文解釈（ReadingQuiz）型。「問題・資料」ページで本文と図表を大きく同時に読み、
 *             「問N」ページで設問文と選択肢を大きく見る。選択式の問題はすべてこちら。
 *
 * 純関数にしてあるので tests/ で挙動を固定できる（UI 側は結果だけを見る）。
 */
import type { Problem } from '../types/curriculum';

export type ChemPresentationMode = 'deck' | 'reading';

/** 本文の表記ゆれ（【題】・空行・Markdown表の罫線）を除いた「読む量」 */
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
 *   ・すべて選択式 → reading（「問題・資料」と「問N」を分け、どちらも1画面に収める）
 *   ・選択式以外（並べ替え・記述）が混ざる、または小問なし → deck（従来UI）
 *
 * 以前は「短い正誤4択は deck（上=資料／下=選択肢の分割）」としていたが、
 * 分割すると選択肢が1画面に入らない問題が多発したため、選択式は常に読解型へ統一した。
 */
export function chemPresentationMode(p: Parameters<typeof chemModeMetrics>[0]): ChemPresentationMode {
  return chemModeMetrics(p).allMultipleChoice ? 'reading' : 'deck';
}
