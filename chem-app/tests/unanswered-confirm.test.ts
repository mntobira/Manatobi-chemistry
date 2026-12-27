import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/firebase', () => ({ auth: { currentUser: null }, db: {} }));

import { countUnanswered, createQuizStepActions, type QuizStepDeps } from '../src/utils/quizNavigationActions';
import { setDialogHandlers } from '../src/utils/dialog';
import type { SubQuestion } from '../src/types/curriculum';

const sub = (id: string, type = 'multiple_choice') => ({ id, type }) as unknown as SubQuestion;
let restore: (() => void) | null = null;
afterEach(() => { restore?.(); restore = null; });

function submit(answers: Record<string, string>, confirmResult: boolean, subs = [sub('a'), sub('b')]) {
  const confirm = vi.fn(() => confirmResult);
  restore = setDialogHandlers({ confirm });
  const score = vi.fn(() => null);
  const show = vi.fn();
  createQuizStepActions({
    showingExplanation: false, answers, submittingSubs: subs,
    scoreCurrentQuestionIfNeeded: score, setShowingExplanation: show,
    setScoreAnimationData: vi.fn(), setShowScoreAnimation: vi.fn(),
    chapter: { id: 'x' }, mode: 'practice', currentQuestionIndex: 0,
  } as unknown as QuizStepDeps).handleNext();
  return { confirm, score, show };
}

describe('未解答があるときの確認', () => {
  it('空欄と記述を区別して数える', () => {
    expect(countUnanswered([sub('a'), sub('b'), sub('c', 'descriptive')], { a: '①', b: '  ' })).toBe(1);
  });

  it('「いいえ」なら採点せず、解答画面のまま', () => {
    const { confirm, score, show } = submit({ a: '①' }, false);
    expect(confirm).toHaveBeenCalledWith(expect.stringContaining('未解答の小問が1つ'));
    expect(score).not.toHaveBeenCalled();
    expect(show).not.toHaveBeenCalled();
  });

  it('「はい」なら解説へ進む', () => {
    const { score, show } = submit({}, true);
    expect(score).toHaveBeenCalled();
    expect(show).toHaveBeenCalledWith(true);
  });

  it('全部解答していれば聞かない', () => {
    const { confirm, show } = submit({ a: '①', b: '②' }, false);
    expect(confirm).not.toHaveBeenCalled();
    expect(show).toHaveBeenCalledWith(true);
  });
});
