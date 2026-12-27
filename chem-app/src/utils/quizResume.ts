/**
 * 単元の演習が途中かどうか（単元一覧と、まとめプリント一覧で同じ判定を使う）。
 *   途中の単元を「最初から」で開くと解答が消えるので、判定はここ1か所にする。
 */
import { quizAnsweredKey, quizAnswersKey, quizDoneKey, quizExplKey, quizIndexKey, quizRunKey } from './quizStorageKeys';
import { safeGetItem, safeParseJson } from './safeLocalStorage';

export interface QuizResume {
  savedIndex: number;
  hasRun: boolean;
  /** 最後まで解いた（結果まで見た／最後の問題の解説まで開いた） */
  finished: boolean;
  /** 「続きから」を出せる状態 */
  hasSavedProgress: boolean;
}

/** 最後に解答して提出した問題の添字。まだ1問も解答していなければ null */
export function readLastAnswered(chapterId: string, mode: string): number | null {
  const n = parseInt(safeGetItem(quizAnsweredKey(chapterId, mode)) ?? '', 10);
  return Number.isInteger(n) && n >= 0 ? n : null;
}

export function readQuizResume(chapterId: string, mode: string, questionCount: number): QuizResume {
  const hasQuestions = questionCount > 0;
  const storedIndex = Math.max(
    0,
    Math.min(questionCount - 1, parseInt(safeGetItem(quizIndexKey(chapterId, mode)) || '0', 10) || 0),
  );
  const answered = readLastAnswered(chapterId, mode);
  const explOpen = safeGetItem(quizExplKey(chapterId, mode)) === 'true';
  const hasRun = !!safeGetItem(quizRunKey(chapterId, mode));
  const hasAnswers = Object.keys(safeParseJson<object>(safeGetItem(quizAnswersKey(chapterId, mode)), {}) ?? {}).length > 0;
  const finished =
    hasQuestions &&
    (safeGetItem(quizDoneKey(chapterId, mode)) === '1' ||
      (answered !== null
        ? answered >= questionCount - 1
        : hasAnswers && explOpen && storedIndex === questionCount - 1));
  // 解答せずにめくっただけでは「続きから」にしない
  const hasSavedProgress = hasQuestions && !finished && (answered !== null || hasAnswers);
  // 続きからは「最後に解答した問題の次」。記録が無い以前の途中保存は、開いていた問題のまま
  const savedIndex = !finished && answered !== null ? Math.min(questionCount - 1, answered + 1) : storedIndex;
  return { savedIndex, hasRun, finished, hasSavedProgress };
}
