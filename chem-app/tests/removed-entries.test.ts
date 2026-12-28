import { describe, expect, it } from 'vitest';
import { gachaItems, pickGachaItem, gachaItemRate } from '../src/battle/core/arenaEconomy';
import { bonusMissionsForDate, itemById, missionDestination, printOf } from '../src/battle/core/growth';

describe('入口の整理（2026-12-27）', () => {
  it('過去問分析＆満点バイブルは両方のガチャから出る', () => {
    const item = itemById('print_level_listening_howto')!;
    expect(printOf(item.id)?.file).toContain('past37_bible');
    for (const pool of ['kyotsu', 'niji'] as const) {
      expect(gachaItems(pool).some(i => i.id === item.id)).toBe(true);
      expect(gachaItemRate(item, 'N', pool)).toBeGreaterThan(0);
      expect(pickGachaItem(0.02, 'N', pool)).not.toBeNull();
    }
  });

  it('廃止した4択のミッションは出さず、1日5つのまま', () => {
    for (let d = 1; d <= 60; d++) {
      const list = bonusMissionsForDate(`2027-01-${d}`);
      expect(list).toHaveLength(5);
      expect(new Set(list.map(m => m.id)).size).toBe(5);
      expect(list.some(m => m.kind === 'vocab_quiz' || m.kind === 'vocab_perfect')).toBe(false);
    }
    expect(missionDestination('vocab_quiz')).toBe('wordbook');
  });
});
