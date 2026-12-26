/**
 * 単元の演習が途中かどうか（単元一覧と、まとめプリント一覧で同じ判定を使う）。
 *   途中の単元を「最初から」で開くと解答が消えるので、判定はここ1か所にする。
 */
import { quizAnswersKey, quizDoneKey, quizExplKey, quizIndexKey, quizRunKey } from './quizStorageKeys';
import { safeGetItem, safeParseJson } from './safeLocalStorage';

export interface QuizResume {
  savedIndex: number;
  hasRun: boolean;
  /** 最後まで解いた（結果まで見た／最後の問題の解説まで開いた） */
  finished: boolean;
  /** 「続きから」を出せる状態 */
  hasSavedProgress: boolean;
}

export function readQuizResume(chapterId: string, mode: string, questionCount: number): QuizResume {
  const hasQuestions = questionCount > 0;
  const savedIndex = Math.max(
    0,
    Math.min(questionCount - 1, parseInt(safeGetItem(quizIndexKey(chapterId, mode)) || '0', 10) || 0),
  );
  const explOpen = safeGetItem(quizExplKey(chapterId, mode)) === 'true';
  const hasRun = !!safeGetItem(quizRunKey(chapterId, mode));
  const finished =
    hasQuestions &&
    (safeGetItem(quizDoneKey(chapterId, mode)) === '1' || (explOpen && savedIndex === questionCount - 1));
  const hasSavedProgress =
    hasQuestions &&
    !finished &&
    (savedIndex > 0 ||
      explOpen ||
      hasRun ||
      Object.keys(safeParseJson<object>(safeGetItem(quizAnswersKey(chapterId, mode)), {}) ?? {}).length > 0);
  return { savedIndex, hasRun, finished, hasSavedProgress };
}
