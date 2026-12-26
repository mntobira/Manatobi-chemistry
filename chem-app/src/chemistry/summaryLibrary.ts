/**
 * まとめプリント一覧・検索（演習を始めずに読む画面）のデータ部分。
 *  - 化学基礎・無機・有機・高分子は、先生のプリントの単元ごとに1件
 *  - 対応するプリントがない理論化学は、演習単元の1画面プリントを1件
 */
import { SUBJECT_INDEX } from '../data/chapterIndex.generated';
import { isSubjectEnabled } from '../config/features';
import { CHEM_COURSES, type ChemCourseId } from './config';
import { SUMMARY_PRINT_UNITS, getSummaryPrintUnits, loadSummaryUnit } from './summaryPrintMap';
import type { SummaryPrintUnit } from './summaryPrint.types';
import { blockLines, foldForSearch, locate, plainMath } from './summaryText';
import type { Chapter } from '../types/curriculum';

export interface LibraryChapter {
  id: string;
  title: string;
  problemCount: number;
}

export interface LibraryEntry {
  key: string;
  course: ChemCourseId;
  part: string;
  title: string;
  /** 先生のプリントの単元。1画面プリント（理論化学）は undefined */
  unit?: SummaryPrintUnit;
  /** このプリントで解ける演習単元（1つ以上） */
  chapters: readonly LibraryChapter[];
}

export function buildLibraryEntries(): LibraryEntry[] {
  const byUnit = new Map<string, { course: ChemCourseId; chapters: LibraryChapter[] }>();
  const sheets: LibraryEntry[] = [];
  for (const subject of SUBJECT_INDEX) {
    const course = CHEM_COURSES.find(c => c.id === subject.id)?.id;
    if (!course || !isSubjectEnabled(course)) continue;
    for (const c of subject.chapters) {
      const chapter: LibraryChapter = {
        id: c.id,
        title: (c.abstractTitle ?? c.title ?? c.id).replace(/（大問\d+題・計\d+問）$/, ''),
        problemCount: c.problemCount,
      };
      const units = getSummaryPrintUnits(c.id);
      if (units.length === 0) {
        sheets.push({ key: c.id, course, part: c.realTitle ?? subject.label, title: chapter.title, chapters: [chapter] });
        continue;
      }
      for (const u of units) {
        const hit = byUnit.get(u.id);
        if (hit) hit.chapters.push(chapter);
        else byUnit.set(u.id, { course, chapters: [chapter] });
      }
    }
  }
  const prints = SUMMARY_PRINT_UNITS.flatMap((unit): LibraryEntry[] => {
    const hit = byUnit.get(unit.id);
    return hit ? [{ key: unit.id, course: hit.course, part: unit.part, title: unit.title, unit, chapters: hit.chapters }] : [];
  });
  const order = (id: ChemCourseId) => CHEM_COURSES.findIndex(c => c.id === id);
  return [...prints, ...sheets].sort((a, b) => order(a.course) - order(b.course));
}

export interface LibraryLine {
  text: string;
  folded: string;
}
/** 件の key → 本文の行 */
export type LibraryText = ReadonlyMap<string, readonly LibraryLine[]>;

function sheetLines(sheet: NonNullable<Chapter['summarySheet']>): string[] {
  return [
    sheet.subtitle,
    ...sheet.formulas.flatMap(f => [f.label, f.expr, f.note ?? '']),
    sheet.table.caption ?? '',
    sheet.table.headers.join('　'),
    ...sheet.table.rows.map(r => r.join('　')),
    ...sheet.traps,
  ].map(s => plainMath(s).trim()).filter(Boolean);
}

/** 本文は検索を始めたときだけ読む */
export async function loadLibraryText(entries: readonly LibraryEntry[]): Promise<LibraryText> {
  const { findChapterById } = await import('../data/allChapters');
  const rows = await Promise.all(entries.map(async entry => {
    let lines: string[] = [];
    if (entry.unit) lines = blockLines((await loadSummaryUnit(entry.unit.id)).blocks);
    else {
      const sheet = findChapterById(entry.chapters[0]!.id)?.summarySheet;
      if (sheet) lines = sheetLines(sheet);
    }
    return [entry.key, lines.map(text => ({ text, folded: foldForSearch(text) }))] as const;
  }));
  return new Map(rows);
}

export function searchWords(query: string): string[] {
  return query.split(/\s+/).map(foldForSearch).filter(Boolean);
}

export interface Snippet {
  before: string;
  match: string;
  after: string;
}

export interface LibraryHit {
  entry: LibraryEntry;
  /** 見つかった本文の一部（題名だけで見つかったときは無し） */
  snippet?: Snippet;
  /** プリントを開くときに、この言葉があるページを出す */
  focus?: string;
}

function excerpt(text: string, word: string): Snippet {
  const [start, end] = locate(text, word) ?? [0, 0];
  let from = Math.max(0, start - 14);
  // 化学式や英単語の途中から始めない
  while (from > 0 && /[A-Za-z0-9()]/.test(text[from - 1]!) && /[A-Za-z0-9()]/.test(text[from]!)) from--;
  const to = Math.min(text.length, Math.max(end, from + 56));
  return {
    before: (from > 0 ? '…' : '') + text.slice(from, start),
    match: text.slice(start, end),
    after: text.slice(end, to) + (to < text.length ? '…' : ''),
  };
}

/** すべての言葉が、題名か本文のどこかにある件。題名で見つかったものを先に出す */
export function searchLibrary(entries: readonly LibraryEntry[], text: LibraryText | null, query: string): LibraryHit[] {
  const words = searchWords(query);
  if (words.length === 0) return entries.map(entry => ({ entry }));
  const inTitle: LibraryHit[] = [];
  const inBody: LibraryHit[] = [];
  for (const entry of entries) {
    const head = foldForSearch([entry.title, entry.part, ...entry.chapters.map(c => c.title)].join('\n'));
    const lines = text?.get(entry.key) ?? [];
    if (!words.every(w => head.includes(w) || lines.some(l => l.folded.includes(w)))) continue;
    const bodyWord = words.find(w => !head.includes(w)) ?? words[0]!;
    const line = lines.find(l => l.folded.includes(bodyWord));
    const titled = words.every(w => head.includes(w));
    // 題名で見つかったプリントは、最初のページから開く
    const hit: LibraryHit = line ? { entry, snippet: excerpt(line.text, bodyWord), focus: titled ? undefined : bodyWord } : { entry };
    (titled ? inTitle : inBody).push(hit);
  }
  return [...inTitle, ...inBody];
}
