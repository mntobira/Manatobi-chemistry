import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { applyFigures } from '../src/components/summary/figures/apply';
import { breakCost, splitTableRows } from '../src/chemistry/summaryPaginate';
import type { SummaryBlock } from '../src/chemistry/summaryPrint.types';

const dir = new URL('../src/chemistry/summaryPrint/units/', import.meta.url);
const figuresDir = new URL('../src/components/summary/figures/', import.meta.url);
const load = (id: string): SummaryBlock[] => JSON.parse(readFileSync(new URL(`${id}.json`, dir), 'utf8')).blocks;
const para = (t: string, h?: 'sec'): SummaryBlock => ({ t: 'p', r: [{ t, sz: 12 }], msz: 12, h });

describe('まとめプリントの図の差し替え', () => {
  it('差し替え先の図はすべて登録されている', () => {
    const src = readdirSync(figuresDir).filter(f => f.endsWith('.tsx'))
      .map(f => readFileSync(new URL(f, figuresDir), 'utf8'))
      .join('\n');
    const names = new Set([...src.matchAll(/export (?:function|const) (\w+)/g)].map(m => m[1]).concat('DownArrow'));
    const used = readdirSync(dir).flatMap(f => [
      ...JSON.stringify(applyFigures(f.replace('.json', ''), load(f.replace('.json', '')))).matchAll(/"fig":"(\w+)"/g),
    ].map(m => m[1]));
    expect(used.length).toBeGreaterThan(0);
    expect(used.filter(n => !names.has(n))).toEqual([]);
  });

  it('無機の貼り付け画像は、すべてアプリの図に置き換わる', () => {
    const left = readdirSync(dir)
      .filter(f => f.startsWith('n'))
      .flatMap(f => [...JSON.stringify(applyFigures(f.replace('.json', ''), load(f.replace('.json', '')))).matchAll(/in_image\d+/g)].map(m => `${f}:${m[0]}`));
    expect(left).toEqual([]);
  });

  it('金属との反応の表は図に置き換わる', () => {
    expect(JSON.stringify(applyFigures('c3-6', load('c3-6')))).toContain('"fig":"MetalReactions"');
  });
});

describe('ページの区切り', () => {
  it('重要事項の前は区切りやすく、導入の行の直後は区切りにくい', () => {
    expect(breakCost(para('説明が終わる。'), para('重要事項', 'sec'))).toBeLessThan(breakCost(para('例1'), para('Na+Cl')));
  });

  it('縦に結合したセルは、同じ断片にまとめる', () => {
    const cell = (rs?: number) => ({ gi: 0, cs: 1, rs, bl: [] });
    const table: SummaryBlock = { t: 'tbl', cols: [1, 1], rows: [{ cells: [cell(), cell()] }, { cells: [cell(2), cell()] }, { cells: [cell()] }, { cells: [cell(), cell()] }] };
    expect(splitTableRows([table]).map(b => (b.t === 'tbl' ? b.rows.length : 0))).toEqual([1, 2, 1]);
  });
});
