import { describe, expect, it } from 'vitest';
import { cleanQuestionText } from '../src/utils/questionLabel';

describe('cleanQuestionText', () => {
  it('文頭の数値は消さない', () => {
    for (const t of ['0.10 mol/L の酸水溶液', '25 ℃ において', '2 族元素の化合物', '5 個のアミノ酸', '1.013×10⁵ Pa']) {
      expect(cleanQuestionText(t)).toBe(t);
    }
  });
  it('設問番号は消す', () => {
    for (const t of ['問1　次の式', '【問2】次の式', '第3問 次の式', '1. 次の式', '2、次の式', '3 次の式']) {
      expect(cleanQuestionText(t)).toBe('次の式');
    }
  });
});
