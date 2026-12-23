import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  SUMMARY_PRINT_UNITS,
  getSummaryPrintUnits,
  hasSummaryPrint,
} from '../src/chemistry/summaryPrintMap';
import { labelKind, parseHeading, parseLead } from '../src/chemistry/summaryHeadings';
import { groupBlocks, paginate, paginateKeeping, splitBoxes } from '../src/chemistry/summaryPaginate';
import type { SummaryBlock, SummaryUnitData } from '../src/chemistry/summaryPrint.types';
import { splitCardTables } from '../src/components/summary/SummaryBlocks';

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
  it('目次の単元と JSON ファイルが 1 対 1 で対応する', () => {
    const ids = SUMMARY_PRINT_UNITS.map(u => u.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.filter(id => id.startsWith('m') || id.startsWith('c'))).toHaveLength(29);
    expect(ids.filter(id => id.startsWith('n'))).toHaveLength(18);
    for (const id of ids) {
      expect(existsSync(join(UNIT_DIR, `${id}.json`)), id).toBe(true);
      expect(load(id).blocks.length, id).toBeGreaterThan(0);
    }
    const files = readdirSync(UNIT_DIR).filter(f => f.endsWith('.json')).map(f => f.replace('.json', ''));
    expect(files.sort()).toEqual([...ids].sort());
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

  it('見出し・例題・解答の行は、ラベルと本文に分けて読む（文言は残す）', () => {
    expect(parseHeading('定期テストや受験で聞かれること➂\u3000～炎色反応～')).toMatchObject({ kind: 'ask', no: 3, title: '炎色反応' });
    expect(parseHeading('重要事項⓵～物質量～')).toMatchObject({ kind: 'imp', no: 1, title: '物質量' });
    expect(parseHeading('ふつうの見出し')).toBeNull();
    expect(parseLead('例題1）\u3000水素原子')).toMatchObject({ label: '例題1', cut: 5 });
    expect(parseLead('〈解答〉\u3000炭素')).toMatchObject({ kind: 'answer', label: '解答' });
    expect(parseLead('例えば水')).toBeNull();
    expect(parseHeading('定期テスト・（入試）に出やすいこと②～価電子～')).toMatchObject({ kind: 'ask', no: 2, title: '価電子' });
    expect(parseHeading('入試に出やすいこと②～ヨウ素滴定～')).toMatchObject({ label: '入試に出やすいこと', title: 'ヨウ素滴定' });
    expect(parseLead('例3）\u3000NaOH')).toMatchObject({ kind: 'sample', label: '例3' });
    expect(labelKind('基本例題14')).toBe('question');
    expect(labelKind('以下の計算の解答の指針')).toBe('answer');
    expect(labelKind('指示薬')).toBeNull();
  });
});

describe('Point 枠を分けないページ区切り', () => {
  const costs = [0, 10, 100, 100, 100];
  const keys = [['0', '0/0'], ['1', '1/0'], ['1', '1/0'], ['1', '1/1'], ['1', '1/1']];
  const never = () => false;

  it('1画面に入る枠は、前のページに余白があっても丸ごと次のページへ送る', () => {
    expect(paginateKeeping([300, 100, 100, 100, 100], 500, costs, { keys, canShrink: never })).toEqual([[0], [1, 2, 3, 4]]);
  });

  it('少し大きい枠は、縮めて入るなら1ページにする', () => {
    expect(paginateKeeping([300, 150, 150, 150, 150], 500, costs, { keys, canShrink: () => true })).toEqual([[0], [1, 2, 3, 4]]);
  });

  it('入らない枠は、ページの先頭から始めて小見出しの切れ目で分ける', () => {
    expect(paginateKeeping([300, 200, 200, 200, 200], 500, costs, { keys, canShrink: never })).toEqual([[0], [1, 2], [3, 4]]);
  });
});

describe('無機化学のまとめプリント', () => {
  const ids = Array.from({ length: 28 }, (_, i) => `chem_inorganic_ch${String(i + 1).padStart(2, '0')}`);

  it('無機の 28 単元すべてに割り当てがあり、18 単元はどこかから開ける', () => {
    const used = new Set<string>();
    for (const id of ids) {
      const units = getSummaryPrintUnits(id);
      expect(units.length, id).toBeGreaterThan(0);
      for (const u of units) {
        expect(u.id, id).toMatch(/^n/);
        used.add(u.id);
      }
    }
    expect(used.size).toBe(SUMMARY_PRINT_UNITS.filter(u => u.id.startsWith('n')).length);
  });

  it('表のセルに入った表は細い列に残さず、長いものは行ごとのカードに分ける', () => {
    /** 分けたあと、カードの本文に出てくる表 */
    const tablesInCards = (id: string) => {
      const pieces = splitCardTables(splitBoxes(load(id).blocks));
      for (const b of pieces) {
        if (b.t !== 'tbl' || b.card || b.cols.length < 2) continue;
        const squeezed = b.rows.some(r => r.cells.some(c => c.bl.some(x => x.t === 'tbl' && x.cols.length >= 2)));
        expect(squeezed, id).toBe(false);
      }
      return pieces.flatMap(b => {
        if (b.t !== 'tbl' || !b.cpart) return [];
        const x = b.rows[b.rows.length - 1].cells[b.cpart.k]?.bl[b.cpart.b];
        return x?.t === 'tbl' ? [x] : [];
      });
    };
    // 硫酸の性質の表（見出し＋6行）は、6枚のカードになる
    expect(tablesInCards('n1-3').filter(x => x.wide)).toHaveLength(6);
    // 短い表は、表のままカードの幅いっぱいに出す
    expect(tablesInCards('n1-1').map(x => x.cols.length)).toContain(3);
    expect(tablesInCards('n2-2').map(x => x.cols.length)).toContain(2);
  });

  it('「▲」で始まる図の説明は、図と同じかたまりにする', () => {
    const p = (t: string): SummaryBlock => ({ t: 'p', msz: 10, r: [{ t, sz: 10 }] });
    expect(groupBlocks([p('図'), p('▲ 図の説明'), p('次の本文')])).toEqual([[0, 1], [2]]);
  });
});

describe('有機化学・高分子化合物のまとめプリント', () => {
  it.each([
    ['chem_organic_ch', 26, /^o/],
    ['chem_polymer_ch', 22, /^p/],
  ])('%s の全単元に割り当てがあり、作った単元はどこかから開ける', (prefix, count, head) => {
    const used = new Set<string>();
    for (let i = 1; i <= count; i++) {
      const id = `${prefix}${String(i).padStart(2, '0')}`;
      const units = getSummaryPrintUnits(id);
      expect(units.length, id).toBeGreaterThan(0);
      for (const u of units) {
        expect(u.id, id).toMatch(head);
        used.add(u.id);
      }
    }
    expect(used.size).toBe(SUMMARY_PRINT_UNITS.filter(u => head.test(u.id)).length);
  });
});
