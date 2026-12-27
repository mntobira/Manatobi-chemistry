import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { ITEMS, printOf } from '../src/battle/core/growthItems';

describe('配布プリントのリンク', () => {
  it('手に入るプリントは、すべて実ファイルがある（レベル報酬・ガチャ景品）', () => {
    const prints = ITEMS.filter((i) => i.kind === 'print');
    expect(prints.length).toBeGreaterThan(0);
    for (const item of prints) {
      const print = printOf(item.id);
      expect(print, item.id).toBeDefined();
      const files = [print!.file, print!.thumb, ...(print!.variants ?? []).map((v) => v.file)];
      for (const f of files) expect(existsSync(`public${f}`), `${item.id}: ${f}`).toBe(true);
    }
  });
});
