import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import {
  buildLibraryEntries,
  loadLibraryText,
  searchLibrary,
  type LibraryText,
} from '../src/chemistry/summaryLibrary';
import { SUMMARY_PRINT_UNITS } from '../src/chemistry/summaryPrintMap';
import { locate, foldForSearch, plainMath } from '../src/chemistry/summaryText';
import { SUBJECT_INDEX } from '../src/data/chapterIndex.generated';
import { quizAnsweredKey, quizDoneKey, quizIndexKey } from '../src/utils/quizStorageKeys';
import { readQuizResume } from '../src/utils/quizResume';
import { chemStorage } from '../src/chemistry/storage';

const entries = buildLibraryEntries();
let text: LibraryText;
beforeAll(async () => {
  text = await loadLibraryText(entries);
}, 60_000);

describe('まとめプリント一覧', () => {
  it('先生のプリントがすべて載り、どの演習単元もどれかのプリントから始められる', () => {
    const keys = entries.map(e => e.key);
    expect(new Set(keys).size).toBe(keys.length);
    for (const unit of SUMMARY_PRINT_UNITS) expect(keys).toContain(unit.id);
    const reachable = new Set(entries.flatMap(e => e.chapters.map(c => c.id)));
    for (const subject of SUBJECT_INDEX) for (const c of subject.chapters) expect(reachable.has(c.id), c.id).toBe(true);
  });

  it('どのプリントにも、探せる本文がある', () => {
    for (const entry of entries) expect(text.get(entry.key)?.length ?? 0, entry.key).toBeGreaterThan(0);
  });
});

describe('言葉で探す', () => {
  const keys = (query: string) => searchLibrary(entries, text, query).map(h => h.entry.key);

  it('空欄なら全件を返す', () => {
    expect(keys('  ')).toEqual(entries.map(e => e.key));
  });

  it('ひらがな・カタカナの違いを気にせず本文から見つける', () => {
    const hits = searchLibrary(entries, text, 'ヨードホルム');
    expect(hits.length).toBeGreaterThan(0);
    expect(hits.every(h => h.snippet?.match === 'ヨードホルム')).toBe(true);
    expect(keys('よーどほるむ')).toEqual(hits.map(h => h.entry.key));
  });

  it('言葉を2つ入れると、両方を含むものに絞る', () => {
    const one = keys('ヨードホルム');
    const two = keys('ヨードホルム 銀鏡');
    expect(two.length).toBeGreaterThan(0);
    expect(two.length).toBeLessThanOrEqual(one.length);
    for (const key of two) expect(one).toContain(key);
  });

  it('どこにもない言葉は0件', () => {
    expect(keys('存在しない言葉ぬるぽ')).toEqual([]);
  });

  it('抜粋の中の式は、分数や指数が読める形になる', () => {
    expect(plainMath(String.raw`c=\frac{20.0}{1000}`)).toBe('c=20.0/1000');
    expect(plainMath(String.raw`\frac{0.72\times 60}{1000}\times {10}^{-2}`)).toBe('(0.72× 60)/1000× 10⁻²');
    expect(plainMath(String.raw`\mathrm{H}_2\mathrm{O}`)).toBe('H₂O');
    expect(foldForSearch(plainMath('10^{-2}'))).toBe('10-2');
  });

  it('全角や空白が混ざっても、元の文の同じ場所を指す', () => {
    const [start, end] = locate('Ａ の ｐＨ を求める', foldForSearch('pH'))!;
    expect('Ａ の ｐＨ を求める'.slice(start, end)).toBe('ｐＨ');
  });
});

describe('途中の単元の判定', () => {
  const store = new Map<string, string>();
  const stub = () =>
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    });
  afterEach(() => {
    store.clear();
    vi.unstubAllGlobals();
  });

  it('記録がなければ、はじめから', () => {
    stub();
    expect(readQuizResume('x', 'practice', 4).hasSavedProgress).toBe(false);
  });

  it('解答せずにめくっただけなら、続きにしない', () => {
    stub();
    chemStorage.setItem(quizIndexKey('x', 'practice'), '2');
    expect(readQuizResume('x', 'practice', 4).hasSavedProgress).toBe(false);
  });

  it('めくった先ではなく、最後に解答した問題の次から', () => {
    stub();
    chemStorage.setItem(quizAnsweredKey('x', 'practice'), '0');
    chemStorage.setItem(quizIndexKey('x', 'practice'), '3');
    expect(readQuizResume('x', 'practice', 4)).toMatchObject({ hasSavedProgress: true, savedIndex: 1, finished: false });
    chemStorage.setItem(quizAnsweredKey('x', 'practice'), '3');
    expect(readQuizResume('x', 'practice', 4)).toMatchObject({ hasSavedProgress: false, finished: true });
  });

  it('途中なら続きから、解き終えていれば続きにしない', () => {
    stub();
    chemStorage.setItem(quizAnsweredKey('x', 'practice'), '1');
    expect(readQuizResume('x', 'practice', 4)).toMatchObject({ hasSavedProgress: true, savedIndex: 2 });
    chemStorage.setItem(quizDoneKey('x', 'practice'), '1');
    expect(readQuizResume('x', 'practice', 4)).toMatchObject({ hasSavedProgress: false, finished: true });
  });
});
