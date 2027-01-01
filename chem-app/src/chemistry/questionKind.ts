import { SKILL_IDS, THINKING_IDS } from './questionKindData';

/**
 * 問題の分類（知識／技能／思考力）。
 *
 * 思考力 … セミナー化学・重要問題集にテーマとして載っていない問題。
 * 技能 … 載っているテーマのうち、計算・式づくり・構造の決定・グラフや表の読み取りなど、手順を使って答える問題。
 * 知識 … 載っているテーマのうち、用語・性質・反応などを覚えているかを問う問題。
 */
export type QuestionKind = 'knowledge' | 'skill' | 'thinking';

export const QUESTION_KIND_LABEL: Record<QuestionKind, string> = {
  knowledge: '知識',
  skill: '技能',
  thinking: '思考力',
};

export const THINKING_QUESTION_IDS: ReadonlySet<string> = new Set(THINKING_IDS);
export const SKILL_QUESTION_IDS: ReadonlySet<string> = new Set(SKILL_IDS);

export function questionKindOf(questionId: string): QuestionKind {
  if (THINKING_QUESTION_IDS.has(questionId)) return 'thinking';
  return SKILL_QUESTION_IDS.has(questionId) ? 'skill' : 'knowledge';
}
