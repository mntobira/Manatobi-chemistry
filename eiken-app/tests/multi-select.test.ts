import { describe, expect, it } from 'vitest';
import {
  correctText,
  indicesOfMask,
  isAnswered,
  isChoiceSelected,
  isCorrectChoice,
  isMultiItem,
  isPickedCorrect,
  maskOf,
  multiBadgeText,
  nextPicked,
  pickedText,
} from '../src/chemistry/multiSelect';

const multi = {
  answer: 0,
  multiAnswer: [0, 2],
  choices: ['A', 'B', 'C', 'D'],
};
const single = {
  answer: 1,
  multiAnswer: undefined,
  choices: ['A', 'B', 'C', 'D'],
};

describe('共通テスト複数選択の解答ヘルパー', () => {
  it('6択までの選択肢をビットマスクへ変換して元に戻す', () => {
    expect(maskOf([0, 2, 5])).toBe(37);
    expect(indicesOfMask(37)).toEqual([0, 2, 5]);
  });

  it('複数選択は選択肢ごとにトグルでき、全解除で未解答に戻る', () => {
    expect(nextPicked(multi, undefined, 0)).toBe(1);
    expect(nextPicked(multi, 1, 2)).toBe(5);
    expect(nextPicked(multi, 5, 0)).toBe(4);
    expect(nextPicked(multi, 4, 2)).toBeUndefined();
  });

  it('複数選択の未解答・範囲外マスクは回答済みとして扱わない', () => {
    expect(isAnswered(multi, undefined)).toBe(false);
    expect(isAnswered(multi, 0)).toBe(false);
    expect(isAnswered(multi, 5)).toBe(true);
    expect(isAnswered(multi, 16)).toBe(false);
  });

  it('複数選択は正答セットとの完全一致だけを正解にする', () => {
    expect(isPickedCorrect(multi, 5)).toBe(true);
    expect(isPickedCorrect(multi, 1)).toBe(false);
    expect(isPickedCorrect(multi, 13)).toBe(false);
  });

  it('選択状態・正答状態・表示ラベルを整合させる', () => {
    expect(isChoiceSelected(multi, 5, 0)).toBe(true);
    expect(isChoiceSelected(multi, 5, 1)).toBe(false);
    expect(isCorrectChoice(multi, 2)).toBe(true);
    expect(isCorrectChoice(multi, 1)).toBe(false);
    expect(pickedText(multi, 5)).toBe('①・③');
    expect(correctText(multi)).toBe('①・③');
    expect(multiBadgeText(multi)).toBe('正しいものを 2 つ選べ（完答）');
  });

  it('単一選択の既存インデックス保存と表示は変わらない', () => {
    expect(isMultiItem(single)).toBe(false);
    expect(isAnswered(single, 0)).toBe(true);
    expect(isPickedCorrect(single, 1)).toBe(true);
    expect(nextPicked(single, 0, 2)).toBe(2);
    expect(pickedText(single, 0)).toBe('①');
    expect(correctText(single)).toBe('②');
    expect(multiBadgeText(single)).toBeNull();
  });
});
