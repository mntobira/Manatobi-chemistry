import { QUESTION_KIND_LABEL, type QuestionKind } from '../chemistry/questionKind';

/** 問題の冒頭に出す分類ラベル（知識／技能／思考力） */
export function QuestionKindBadge({ kind }: { kind?: QuestionKind }) {
  if (!kind) return null;
  const color = {
    knowledge: 'border-sky-300 bg-sky-50 text-sky-800',
    skill: 'border-emerald-400 bg-emerald-50 text-emerald-800',
    thinking: 'border-amber-500 bg-amber-50 text-amber-800',
  }[kind];
  return (
    <span data-question-kind={kind} className={`mr-1.5 inline-block whitespace-nowrap rounded-full border px-2 align-[1px] text-[12px] font-extrabold leading-[18px] ${color}`}>
      {QUESTION_KIND_LABEL[kind]}
    </span>
  );
}
