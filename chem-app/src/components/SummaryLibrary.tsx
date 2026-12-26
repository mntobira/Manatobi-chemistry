/**
 * まとめプリント一覧（演習を始めずに読む・言葉で探す）。演習する画面の右上から開く。
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import { CHEM_COURSES, type ChemCourseId } from '../chemistry/config';
import {
  buildLibraryEntries,
  loadLibraryText,
  searchLibrary,
  searchWords,
  type LibraryChapter,
  type LibraryHit,
  type LibraryText,
} from '../chemistry/summaryLibrary';
import { getSummaryPrintUnits } from '../chemistry/summaryPrintMap';
import type { SummaryPrintUnit } from '../chemistry/summaryPrint.types';
import type { Chapter } from '../types/curriculum';
import { useSuppressBannerAd } from '../utils/adSuppress';
import { notify } from '../utils/dialog';
import { readQuizResume } from '../utils/quizResume';
import { ChemSummaryDocPrint } from './ChemSummaryDocPrint';
import { ChemSummaryPrint } from './ChemSummaryPrint';

export interface LibraryStart {
  course: ChemCourseId;
  chapterId: string;
  /** 途中の解答がある単元は、消さずに続きから開く */
  resume: boolean;
  index: number;
  /** いま読んだプリントと同じものを、演習の前にもう一度出さない */
  skipBriefing: boolean;
  /** 単元選択に戻ったときに開く章 */
  group?: string;
}

/** 演習から戻ったときに、同じ場所を開けるように覚えておく */
const memory = { query: '', course: 'all' as ChemCourseId | 'all', scroll: 0, text: null as LibraryText | null };

interface Opened {
  hit: LibraryHit;
  chapter: Chapter;
  units: readonly SummaryPrintUnit[];
  /** 単元ID → その単元が入っている章 */
  groups: Record<string, string | undefined>;
}

/**
 * プリントは画面の一番外側に出す。画面の入れ物の中で開くと下ナビが上に重なり、
 * いちばん下の「問題を解く」が隠れるため。読んでいる間はバナー広告も止める。
 */
function ViewerLayer({ children }: { children: ReactNode }) {
  useSuppressBannerAd();
  return createPortal(children, document.body);
}

export function SummaryLibrary({ onBack, onStart }: { onBack: () => void; onStart: (start: LibraryStart) => void }) {
  const entries = useMemo(() => buildLibraryEntries(), []);
  const [query, setQuery] = useState(memory.query);
  const [course, setCourse] = useState(memory.course);
  const [text, setText] = useState<LibraryText | null>(memory.text);
  const [failed, setFailed] = useState(false);
  const [opened, setOpened] = useState<Opened | null>(null);
  const [choosing, setChoosing] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const searching = searchWords(query).length > 0;

  useEffect(() => {
    memory.query = query;
    memory.course = course;
  }, [query, course]);
  useEffect(() => {
    scrollRef.current?.scrollTo(0, memory.scroll);
  }, []);

  // 本文（全プリント）は、探し始めたときだけ読む
  useEffect(() => {
    if (!searching || text) return;
    let alive = true;
    setFailed(false);
    loadLibraryText(entries)
      .then(loaded => {
        memory.text = loaded;
        if (alive) setText(loaded);
      })
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [searching, text, entries]);

  const hits = useMemo(() => searchLibrary(entries, text, query), [entries, text, query]);
  const shown = hits.filter(h => course === 'all' || h.entry.course === course);
  const loadingText = searching && !text && !failed;

  const openHit = async (hit: LibraryHit) => {
    try {
      const { findChapterById } = await import('../data/allChapters');
      const chapter = findChapterById(hit.entry.chapters[0]!.id);
      if (!chapter) throw new Error(hit.entry.key);
      const groups = Object.fromEntries(hit.entry.chapters.map(c => [c.id, findChapterById(c.id)?.realTitle]));
      setChoosing(false);
      setOpened({ hit, chapter, units: hit.entry.unit ? [hit.entry.unit] : [], groups });
    } catch {
      notify('プリントを開けませんでした。通信状況を確認して、もう一度お試しください。');
    }
  };

  const close = () => {
    setOpened(null);
    setChoosing(false);
  };

  const start = (chapter: LibraryChapter) => {
    if (!opened) return;
    const { entry } = opened.hit;
    const saved = readQuizResume(chapter.id, 'practice', chapter.problemCount);
    onStart({
      course: entry.course,
      chapterId: chapter.id,
      resume: saved.hasSavedProgress,
      index: saved.hasSavedProgress ? saved.savedIndex : 0,
      // 2枚組の単元は、まだ読んでいないほうがあるので演習の前にプリントを出す
      skipBriefing: !entry.unit || getSummaryPrintUnits(chapter.id).length === 1,
      group: opened.groups[chapter.id],
    });
  };

  const single = opened && opened.hit.entry.chapters.length === 1 ? opened.hit.entry.chapters[0]! : null;
  const startLabel = !opened
    ? ''
    : !single
      ? `問題を解く（${opened.hit.entry.chapters.length}単元から選ぶ）`
      : readQuizResume(single.id, 'practice', single.problemCount).hasSavedProgress
        ? '問題を続きから解く'
        : `この単元の問題を解く（大問${single.problemCount}）`;
  const viewer = opened && {
    questionCount: opened.chapter.practiceProblems?.length ?? 0,
    subQuestionCount: (opened.chapter.practiceProblems ?? []).reduce((sum, q) => sum + q.subQuestions.length, 0),
    onExit: close,
    onStart: single ? () => start(single) : () => setChoosing(true),
    exitLabel: '一覧に戻る',
    startLabel,
    focusText: opened.hit.focus,
  };

  const row = (hit: LibraryHit) => (
    <li key={hit.entry.key}>
      <button
        type="button"
        data-library-entry={hit.entry.key}
        onClick={() => void openHit(hit)}
        className="flex min-h-12 w-full cursor-pointer items-center gap-2 rounded-xl border border-[#E6DEC8] bg-white px-3 py-2 text-left hover:bg-amber-50"
      >
        <span className="min-w-0 flex-1">
          {searching && <span className="block text-[11px] font-bold leading-tight text-[#8A4B4B]">{hit.entry.part}</span>}
          <span className="block text-sm font-extrabold leading-snug">{hit.entry.title}</span>
          {hit.snippet && (
            <span className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-slate-600">
              {hit.snippet.before}
              <mark className="rounded bg-amber-200 px-0.5 font-bold">{hit.snippet.match}</mark>
              {hit.snippet.after}
            </span>
          )}
        </span>
        <ChevronRight size={17} className="shrink-0 text-slate-400" aria-hidden="true" />
      </button>
    </li>
  );

  // 探していないときは分野の見出しでまとめる。探しているときは、題名で当たったものから順に並べる
  const groups: { part: string; hits: LibraryHit[] }[] = [];
  if (!searching) {
    for (const hit of shown) {
      const last = groups[groups.length - 1];
      if (last && last.part === hit.entry.part) last.hits.push(hit);
      else groups.push({ part: hit.entry.part, hits: [hit] });
    }
  }

  return (
    <>
      <main
        className="flex h-[calc(100%-var(--app-nav-h,80px))] min-h-0 flex-col bg-[#FDFBF7] text-[#1E293B] min-[1100px]:h-full"
        data-summary-library
      >
        <header className="flex-none border-b border-[#E6DEC8] bg-[#FFFAF0] px-3 pb-2 pt-[calc(0.4rem+env(safe-area-inset-top,0px))]">
          <div className="mx-auto max-w-3xl">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onBack}
                aria-label="演習に戻る"
                className="-ml-1 flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-600 hover:bg-amber-100/60"
              >
                <ChevronLeft size={20} aria-hidden="true" />
              </button>
              <div className="min-w-0">
                <h1 className="text-lg font-extrabold leading-tight">まとめプリント</h1>
                <p className="truncate text-xs font-bold text-slate-500">問題を始めずに読めます（全{entries.length}枚）</p>
              </div>
            </div>
            <div className="relative mt-1">
              <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={e => {
                  setQuery(e.target.value);
                  scrollRef.current?.scrollTo(0, 0);
                }}
                aria-label="まとめプリントを言葉で探す"
                placeholder="言葉で探す（例：緩衝液）"
                className="h-11 w-full rounded-xl border border-[#D9CFB4] bg-white pl-9 pr-11 text-base outline-none focus:border-[#2C3E50] [&::-webkit-search-cancel-button]:hidden"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="検索の言葉を消す"
                  className="absolute right-0 top-0 flex h-11 w-11 cursor-pointer items-center justify-center text-slate-500"
                >
                  <X size={16} aria-hidden="true" />
                </button>
              )}
            </div>
            <div role="group" aria-label="分野で絞る" className="mt-1.5 flex flex-wrap gap-1">
              {[{ id: 'all' as const, shortLabel: 'すべて' }, ...CHEM_COURSES].map(c => (
                <button
                  key={c.id}
                  type="button"
                  data-library-course={c.id}
                  aria-pressed={course === c.id}
                  onClick={() => {
                    setCourse(c.id);
                    scrollRef.current?.scrollTo(0, 0);
                  }}
                  className={`min-h-9 cursor-pointer rounded-full border px-2.5 text-xs font-extrabold ${
                    course === c.id ? 'border-[#2C3E50] bg-[#2C3E50] text-white' : 'border-slate-300 bg-white text-slate-700'
                  }`}
                >
                  {c.shortLabel}
                </button>
              ))}
            </div>
          </div>
        </header>

        <div
          ref={scrollRef}
          onScroll={e => {
            memory.scroll = e.currentTarget.scrollTop;
          }}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-2"
        >
          <div className="mx-auto max-w-3xl">
            {searching && (
              <p role="status" className="mb-1.5 text-xs font-bold text-slate-500">
                {loadingText ? '本文を読み込んでいます…' : failed ? `${shown.length}件（本文を読み込めないため、題名だけで探しています）` : `${shown.length}件`}
              </p>
            )}
            {searching && !loadingText && shown.length === 0 && (
              <p className="py-6 text-center text-sm font-bold text-slate-500">
                {hits.length > 0 ? 'この分野にはありません。「すべて」を押すと他の分野も出ます。' : '見つかりませんでした。別の言葉で探してください。'}
              </p>
            )}
            {searching ? (
              <ul className="flex flex-col gap-1.5">{shown.map(row)}</ul>
            ) : (
              groups.map(g => (
                <section key={`${g.hits[0]!.entry.key}:${g.part}`} className="mb-3">
                  <h2 className="mb-1 text-xs font-extrabold text-[#8A4B4B]">{g.part}</h2>
                  <ul className="flex flex-col gap-1.5">{g.hits.map(row)}</ul>
                </section>
              ))
            )}
          </div>
        </div>
      </main>

      {opened && viewer && (
        <ViewerLayer>
          {opened.units.length > 0 ? (
            <ChemSummaryDocPrint
              key={opened.hit.entry.key}
              chapter={{ ...opened.chapter, abstractTitle: opened.hit.entry.title }}
              units={opened.units}
              {...viewer}
            />
          ) : (
            <ChemSummaryPrint key={opened.hit.entry.key} chapter={opened.chapter} {...viewer} />
          )}

          {choosing && (
            <div className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-900/40" onClick={() => setChoosing(false)}>
              <div
                role="dialog"
                aria-modal="true"
                aria-label="解く単元を選ぶ"
                data-library-chooser
                onClick={e => e.stopPropagation()}
                className="flex max-h-[80dvh] w-full max-w-md flex-col rounded-t-2xl bg-white pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))]"
              >
                <div className="flex shrink-0 items-center justify-between border-b border-[#EFE8D6] py-1 pl-4 pr-1">
                  <h2 className="text-sm font-extrabold">解く単元を選ぶ</h2>
                  <button type="button" onClick={() => setChoosing(false)} aria-label="閉じる" className="flex h-11 w-11 cursor-pointer items-center justify-center text-slate-500">
                    <X size={18} aria-hidden="true" />
                  </button>
                </div>
                <ul className="min-h-0 overflow-y-auto p-2">
                  {opened.hit.entry.chapters.map(c => {
                    const saved = readQuizResume(c.id, 'practice', c.problemCount);
                    return (
                      <li key={c.id}>
                        <button
                          type="button"
                          data-library-chapter={c.id}
                          onClick={() => start(c)}
                          className="mb-1.5 flex min-h-12 w-full cursor-pointer items-center gap-2 rounded-xl border border-[#E6DEC8] px-3 py-2 text-left hover:bg-amber-50"
                        >
                          <span className="min-w-0 flex-1">
                            <span className="block text-[13px] font-extrabold leading-snug">{c.title}</span>
                            <span className="block text-xs font-bold text-slate-500">
                              大問{c.problemCount}・{saved.hasSavedProgress ? '続きから' : saved.finished ? 'もう一度解く' : 'はじめから'}
                            </span>
                          </span>
                          <ChevronRight size={17} className="shrink-0 text-slate-400" aria-hidden="true" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          )}
        </ViewerLayer>
      )}
    </>
  );
}
