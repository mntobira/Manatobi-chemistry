import { describe, expect, it } from 'vitest';
import { INLINE_LEAD_MAX, isInlineLead, type ChemParts } from '../src/components/ChemReadingView';

const parts = (proseText: string, over: Partial<ChemParts> = {}): ChemParts => ({
  lead: { proseText, tables: [] },
  tables: [],
  figs: [],
  ...over,
});

describe('短い前置きは専用ページを作らない', () => {
  it('図表の無い短い前置きは設問の上に置く', () => {
    expect(isInlineLead(parts('次の記述について答えよ。'))).toBe(true);
    expect(isInlineLead(parts('あ'.repeat(INLINE_LEAD_MAX)))).toBe(true);
  });
  it('長い前置きや図表のある問題は［問題・資料］を残す', () => {
    expect(isInlineLead(parts('あ'.repeat(INLINE_LEAD_MAX + 1)))).toBe(false);
    expect(isInlineLead(parts('図を見よ。', { figs: [{ url: '/a.svg', label: '図1', caption: undefined }] }))).toBe(false);
    expect(isInlineLead(parts('表を見よ。', { tables: [{ headers: ['a'], rows: [['1']] }] }))).toBe(false);
  });
});
