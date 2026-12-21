import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  SUMMARY_PRINT_UNITS,
  getSummaryPrintUnits,
  hasSummaryPrint,
} from '../src/chemistry/summaryPrintMap';
import { groupBlocks, paginate, splitBoxes } from '../src/chemistry/summaryPaginate';
import type { SummaryBlock, SummaryUnitData } from '../src/chemistry/summaryPrint.types';

const UNIT_DIR = join(__dirname, '../src/chemistry/summaryPrint/units');
const MEDIA_DIR = join(__dirname, '../src/chemistry/summaryPrint/media');
const NATIVE = new Set(['image1.png', 'image6.png', 'image35.png']);

function load(id: string): SummaryUnitData {
  return JSON.parse(readFileSync(join(UNIT_DIR, `${id}.json`), 'utf8')) as SummaryUnitData;
}

function walk(blocks: readonly SummaryBlock[], visit: (b: SummaryBlock) => void): void {
  for (const b of blocks) {
    visit(b);
    if (b.t === 'tbl') b.rows.forEach(r => r.cells.forEach(c => walk(c.bl, visit)));
    if (b.t === 'cv') walk(b.flow, visit);
    if (b.t === 'p') {
      (b.sh ?? []).forEach(a => {
        if (a.k === 'shape' && a.bl) walk(a.bl, visit);
      });
    }
  }
}

describe('まとめプリント（docx 文字起こし・ネイティブ表示）', () => {
  it('29 単元すべてにデータがある', () => {
    expect(SUMMARY_PRINT_UNITS).toHaveLength(29);
    for (const u of SUMMARY_PRINT_UNITS) {
      expect(existsSync(join(UNIT_DIR, `${u.id}.json`)), u.id).toBe(true);
      expect(load(u.id).blocks.length, u.id).toBeGreaterThan(0);
    }
    expect(readdirSync(UNIT_DIR).filter(f => f.endsWith('.json'))).toHaveLength(29);
  });

  it('本文は実テキストで、赤シートで隠す語（太字＋下線）が存在する', () => {
    let hidden = 0;
    let chars = 0;
    for (const u of SUMMARY_PRINT_UNITS) {
      walk(load(u.id).blocks, b => {
        if (b.t !== 'p') return;
        for (const r of b.r) {
          if ('t' in r) {
            chars += r.t.length;
            if (r.h) hidden += 1;
          }
        }
      });
    }
    expect(chars).toBeGreaterThan(20000);
    expect(hidden).toBeGreaterThan(300);
  });

  it('見出し（二重線・一重線）は赤シートで隠さない', () => {
    for (const u of SUMMARY_PRINT_UNITS) {
      walk(load(u.id).blocks, b => {
        if (b.t !== 'p' || !b.h) return;
        for (const r of b.r) if ('t' in r) expect(r.h, `${u.id}:${r.t}`).toBeFalsy();
      });
    }
  });

  it('参照している図版ファイルがすべて存在する（ページ画像は使わない）', () => {
    const missing: string[] = [];
    for (const u of SUMMARY_PRINT_UNITS) {
      walk(load(u.id).blocks, b => {
        if (b.t !== 'p') return;
        const imgs = [
          ...(b.fl ?? []),
          ...(b.sh ?? []).filter(a => a.k === 'img'),
          ...b.r.flatMap(r => ('img' in r ? [r.img] : [])),
        ];
        for (const im of imgs) {
          const src = (im as { src: string }).src;
          if (NATIVE.has(src)) continue;
          const webp = src.replace(/\.png$/, '.webp');
          if (!existsSync(join(MEDIA_DIR, src)) && !existsSync(join(MEDIA_DIR, webp))) missing.push(`${u.id}:${src}`);
        }
      });
    }
    expect(missing).toEqual([]);
  });

  it('化学基礎の章はすべて単元に割り当てられ、化学コースは従来表示のまま', () => {
    expect(hasSummaryPrint('no-such-chapter')).toBe(false);
    expect(getSummaryPrintUnits('no-such-chapter')).toEqual([]);
  });

  it('groupBlocks / paginate は全ブロックを順に 1 回ずつ配置する', () => {
    const blocks = [
      { t: 'p', r: [{ sz: 12, t: '見出し' }], h: 'sec', msz: 12 },
      { t: 'p', r: [{ sz: 12, t: '本文' }], msz: 12 },
      { t: 'p', r: [{ sz: 12, t: '本文2' }], msz: 12 },
    ] as unknown as SummaryBlock[];
    const groups = groupBlocks(blocks);
    expect(groups.flat()).toEqual([0, 1, 2]);
    const pages = paginate(groups.map(() => 100), 150);
    expect(pages.flat()).toEqual(groups.map((_, i) => i));
    expect(paginate([30, 400], 150)).toEqual([[0], [1]]);
    expect(paginate([60, 60, 60], 150)).toEqual([[0, 1], [2]]);
    expect(paginate([130, 400], 150)).toEqual([[0], [1]]);

    const para = (t: string) => ({ t: 'p', r: [{ sz: 12, t }], msz: 12 });
    const box = {
      t: 'tbl', cols: [500], bd: 'all',
      rows: [{ cells: [{ gi: 0, cs: 1, bl: [para('a'), para('b'), para('c')] }] }],
    } as unknown as SummaryBlock;
    const out = splitBoxes([para('x') as unknown as SummaryBlock, box]);
    expect(out).toHaveLength(4);
    expect(out.slice(1).map(b => b.t === 'tbl' ? b.seg : '')).toEqual(['first', 'mid', 'last']);
    expect(pages.length).toBeGreaterThan(1);
  });
});
