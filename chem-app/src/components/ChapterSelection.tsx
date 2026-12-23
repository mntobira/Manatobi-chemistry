import React, { useEffect, useMemo, useRef, useState } from 'react';
import { type SubjectKey } from '../data/allChapters';
import { ArrowLeft, FlaskConical, History, PenLine, Printer } from 'lucide-react';
import { CHEM_PDF_CATALOG } from '../chemistry/chemistryPdfCatalog.generated';
import { openPdf } from '../utils/pdfViewer';
import { DoorMascot } from './DoorMascot';
import { subjectTheme } from '../data/subjectTheme';
import type { Chapter, Problem } from '../types/curriculum';
import { problemKey, readSolvedMap } from '../utils/progress';
import {
  quizAnswersKey,
  quizDoneKey,
  quizExplKey,
  quizIndexKey,
  quizRunKey,
} from '../utils/quizStorageKeys';
import { auth } from '../firebase';
import { buildUnitSections } from '../data/unitSections';
import { UnitCard } from './UnitCard';
import './unit-select.css';
import { accuracyOf, readUnitStats } from '../utils/unitStats';
import { isStageCleared, readStageRecords, stageKey } from '../utils/stageRecords';
import { safeGetItem, safeParseJson } from '../utils/safeLocalStorage';
import { getChapterGroups, splitTabTitle } from '../utils/chapterGroups';

/** 問ごとの一覧に出す「何を問う問題か」の1行 */
function problemHint(q: Problem): string {
  const sq = q.subQuestions?.[0];
  const raw = sq?.blankHint || sq?.label || q.text || '';
  return raw.replace(/^[\s［\[【（(]*問\s*\d+[］\]】）)]?\s*/, '').replace(/\s+/g, ' ').trim().slice(0, 60);
}

interface ChapterSelectionProps {
  mode: 'mini_test' | 'practice';
  onSelectChapter: (
    id: string,
    questionIndex?: number,
    resume?: boolean,
    range?: { startIndex: number; endIndex: number } | null,
  ) => void;
  onBack: () => void;
  onChangeSubject?: () => void;
  rememberedGroup?: string;
  onGroupChange?: (group: string) => void;
  backLabel?: string;
  subject?: SubjectKey;
  /** 分野画面から「共通テスト実戦 通し模試」を直接開く */
  onOpenMock?: (examKind?: 'written' | 'listening') => void;
  /** 分野画面から「実験考察・構造決定ラボ」を直接開く */
  onOpenWriting?: (taskKey: string) => void;
  /** 分野画面から「37年過去問分析＆PDF冊子スタジオ」を直接開く */
  onOpenPastAnalysis?: (tab?: 'pdfs' | 'traps' | 'timeline' | 'tactics' | 'coverage') => void;
}

export function ChapterSelection({
  mode,
  onSelectChapter,
  onBack,
  subject = 'chem_basic_matter',
  rememberedGroup,
  onGroupChange,
  backLabel = '戻る',
  onOpenMock,
  onOpenWriting,
  onOpenPastAnalysis,
}: ChapterSelectionProps) {
  const theme = subjectTheme(subject);
  const courseSummaryPdf = useMemo(
    () => CHEM_PDF_CATALOG.find(e => e.kind === 'summary' && e.course === subject),
    [subject],
  );
  const groups = useMemo(() => getChapterGroups(subject), [subject]);

  const [expandedChapterId, setExpandedChapterId] = useState<string | null>(null);
  const [levelFilter, setLevelFilter] = useState<'all' | 'foundation' | 'kyotsu_standard' | 'kyotsu_2ji'>('all');
  const [activeGroupTitle, setActiveGroupTitle] = useState(
    groups.some(g => g.title === rememberedGroup) ? rememberedGroup! : groups[0]?.title || '',
  );
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const uid = auth.currentUser?.uid || 'guest';
  const [solvedMap] = useState(() => readSolvedMap(uid));
  const [stageRecords] = useState(() => readStageRecords(uid));
  const [unitStats] = useState(() => readUnitStats(uid));

  useEffect(() => {
    setActiveGroupTitle(groups.some(g => g.title === rememberedGroup) ? rememberedGroup! : groups[0]?.title || '');
    setExpandedChapterId(null);
  }, [groups, rememberedGroup]);

  useEffect(() => {
    tabRefs.current[activeGroupTitle]?.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest',
      inline: 'center',
    });
  }, [activeGroupTitle]);

  const activeGroup = groups.find(group => group.title === activeGroupTitle) || groups[0];

  const allCourseChapters = useMemo(() => groups.flatMap(g => g.chapters), [groups]);

  const courseTierStats = useMemo(() => {
    const counts = {
      total: allCourseChapters.length,
      foundation: 0,
      kyotsu_standard: 0,
      kyotsu_2ji: 0,
    };
    for (const c of allCourseChapters) {
      const lv = c.targetLevel ?? 'kyotsu_standard';
      counts[lv] += 1;
    }
    return counts;
  }, [allCourseChapters]);

  const chapterNumberById = useMemo(() => {
    const m = new Map<string, number>();
    allCourseChapters.forEach((c, i) => m.set(c.id, i));
    return m;
  }, [allCourseChapters]);

  const unitSections = useMemo(() => {
    const rawChapters = activeGroup?.chapters ?? [];
    const chapters =
      levelFilter === 'all'
        ? rawChapters
        : rawChapters.filter(c => (c.targetLevel ?? 'kyotsu_standard') === levelFilter);
    return buildUnitSections<Chapter>(subject, chapters, c =>
      (mode === 'mini_test' ? c.miniTest || [] : c.practiceProblems || []).length,
    );
  }, [subject, activeGroup, mode, levelFilter]);

  const orderedChapters = useMemo(() => unitSections.flatMap(sec => sec.chapters), [unitSections]);
  const unitSectionByChapter = useMemo(() => {
    const m = new Map<string, (typeof unitSections)[number]>();
    for (const sec of unitSections) for (const c of sec.chapters) m.set(c.id, sec);
    return m;
  }, [unitSections]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="mtb-page chapter-route flex h-[calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom))] min-h-0 w-full flex-col overflow-hidden notebook-paper p-3 pb-[calc(5.75rem+env(safe-area-inset-bottom))] sm:p-5 sm:pb-[calc(5.75rem+env(safe-area-inset-bottom))] md:p-6 md:pb-[calc(5.75rem+env(safe-area-inset-bottom))] relative font-handwriting">
      <header className="chapter-route-heading unit-head shrink-0">
        <button type="button" onClick={onBack} className="unit-head-back" aria-label={`${backLabel}へ戻る`}>
          <ArrowLeft size={18} aria-hidden="true" />
          <span>{backLabel}</span>
        </button>
        <div className="unit-head-title">
          <h2 style={{ color: theme.accent }}>{theme.label}</h2>
          <p>
            {mode === 'mini_test'
              ? '確認テスト（共通テスト形式）'
              : '共通テスト対策（正誤・計算・実験グラフ・探究考察・構造決定）'}
          </p>
        </div>
        <DoorMascot subject={subject} showSpeech={false} size="mini" className="unit-head-mascot w-auto" />
      </header>

      <nav className="unit-tools" aria-label="まとめ・分析・模試">
        {courseSummaryPdf && (
          <button
            type="button"
            data-tool="pdf"
            onClick={() =>
              openPdf(courseSummaryPdf.file, courseSummaryPdf.title, {
                fileName: courseSummaryPdf.file.split('/').pop(),
                subtitle: courseSummaryPdf.subtitle,
                badge: courseSummaryPdf.badge,
              })
            }
            title="この分野の全単元A4まとめプリント集PDFを開く"
            data-chapter-open-summary-pdf
          >
            <Printer size={18} aria-hidden="true" />
            <span>まとめPDF</span>
          </button>
        )}
        {onOpenPastAnalysis && (
          <button type="button" data-tool="past" onClick={() => onOpenPastAnalysis('traps')} data-chapter-open-past-analysis>
            <History size={18} aria-hidden="true" />
            <span>過去問分析</span>
          </button>
        )}
        {onOpenMock && (
          <button type="button" data-tool="mock" onClick={() => onOpenMock('written')} data-chapter-open-mock>
            <FlaskConical size={18} aria-hidden="true" />
            <span>通し模試</span>
          </button>
        )}
        {onOpenWriting && (
          <button type="button" data-tool="lab" onClick={() => onOpenWriting('')} data-chapter-open-lab>
            <PenLine size={18} aria-hidden="true" />
            <span>考察ラボ</span>
          </button>
        )}
      </nav>

      <div className="chapter-workspace flex min-h-0 flex-1 flex-col font-handwriting lg:!flex-col lg:!gap-2.5">
        {groups.length > 0 && (
          <div
            className="chapter-index mb-1 shrink-0 lg:!w-full lg:!pr-0 lg:!mb-1 lg:!border-r-0"
            data-few-tabs={groups.length <= 3 || undefined}
          >
            <div
              role="tablist"
              aria-label="章を選択"
              className="unit-chapter-tabs"
              data-cols={groups.length === 2 || groups.length === 4 ? 2 : 3}
            >
              {groups.map((group, index) => {
                const isActive = group.title === activeGroup?.title;
                const { kicker: chapterNumber, label: shortTitle } = splitTabTitle(group.title, index);

                return (
                  <button
                    key={group.title}
                    ref={element => {
                      tabRefs.current[group.title] = element;
                    }}
                    id={`chapter-tab-${index}`}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-controls="chapter-tab-panel"
                    onClick={() => {
                      setActiveGroupTitle(group.title);
                      onGroupChange?.(group.title);
                      setExpandedChapterId(null);
                      document.getElementById('chapter-tab-panel')?.scrollTo({ top: 0 });
                    }}
                    className="unit-chapter-tab"
                  >
                    <small style={{ color: isActive ? theme.accentSoft : theme.accent }}>
                      {chapterNumber}・{group.chapters.length}単元
                    </small>
                    <span>{shortTitle}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {activeGroup && (
          <section
            id="chapter-tab-panel"
            role="tabpanel"
            aria-labelledby={`chapter-tab-${groups.indexOf(activeGroup)}`}
            tabIndex={0}
            className="min-h-0 flex-1 touch-pan-y overflow-y-auto overscroll-contain rounded-2xl border border-slate-200/80 bg-white/35 p-2.5 pb-6 sm:p-4 sm:pb-6 [-webkit-overflow-scrolling:touch] [scrollbar-gutter:stable]"
          >
            {/* 章名は上のタブと重複するので出さない。絞り込みと件数は1行にまとめて上へ詰める */}
            <div className="unit-levels" data-chapter-filter-row role="group" aria-label="難易度レベル絞り込み">
              {([
                ['all', 'すべて', courseTierStats.total],
                ['foundation', '★基礎', courseTierStats.foundation],
                ['kyotsu_standard', '★★本番', courseTierStats.kyotsu_standard],
                ['kyotsu_2ji', '★★★満点', courseTierStats.kyotsu_2ji],
              ] as const).map(([key, label, count]) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={levelFilter === key}
                  disabled={count === 0}
                  onClick={() => {
                    setLevelFilter(key);
                    setExpandedChapterId(null);
                  }}
                >
                  <b>{label}</b>
                  <small>{count}単元</small>
                </button>
              ))}
            </div>

            <div className="chapter-route-list unit-card-list xl:!grid-cols-2">
              {orderedChapters.map((chapter, routeIndex) => {
                const questions = mode === 'mini_test' ? chapter.miniTest || [] : chapter.practiceProblems || [];
                const hasQuestions = questions.length > 0;
                const savedIndex = Math.max(
                  0,
                  Math.min(
                    questions.length - 1,
                    parseInt(safeGetItem(quizIndexKey(chapter.id, mode)) || '0', 10) || 0,
                  ),
                );
                const explOpen = safeGetItem(quizExplKey(chapter.id, mode)) === 'true';
                const hasRun = !!safeGetItem(quizRunKey(chapter.id, mode));
                // 最後まで解いた（結果まで見た／最後の問題の解説まで開いた）ら「続きから」は出さない
                const finished =
                  hasQuestions &&
                  (safeGetItem(quizDoneKey(chapter.id, mode)) === '1' || (explOpen && savedIndex === questions.length - 1));
                const hasSavedProgress =
                  hasQuestions &&
                  !finished &&
                  (savedIndex > 0 ||
                    explOpen ||
                    hasRun ||
                    Object.keys(safeParseJson<object>(safeGetItem(quizAnswersKey(chapter.id, mode)), {}) ?? {})
                      .length > 0);
                const solvedCount = questions.filter(q => solvedMap[problemKey(chapter.id, q.id)]).length;
                const stat = unitStats[chapter.id];
                const stage = stageRecords[stageKey(chapter.id)];
                const status = isStageCleared(stage)
                  ? 'done'
                  : solvedCount > 0 || hasSavedProgress || finished || !!stat || !!stage
                  ? 'doing'
                  : 'todo';

                const section = unitSectionByChapter.get(chapter.id);
                const prevSection =
                  routeIndex > 0 ? unitSectionByChapter.get(orderedChapters[routeIndex - 1].id) : undefined;
                const stageHeading =
                  section?.label && section !== prevSection ? (
                    <h4
                      className="math-stage-heading col-span-full flex items-center justify-between gap-2"
                      data-stage={section.key?.split(':')[1] ?? section.key ?? ''}
                    >
                      <span>{section.label}</span>
                      <small className="shrink-0 whitespace-nowrap">{section.chapters.length}単元</small>
                    </h4>
                  ) : null;
                const expanded = expandedChapterId === chapter.id;
                const totalSubQuestions = questions.reduce((sum, q) => sum + (q.subQuestions?.length || 1), 0);
                const tier = chapter.targetLevel ?? 'kyotsu_standard';
                const levelBadge =
                  tier === 'foundation'
                    ? { label: '★基礎固め', tier: 'foundation' as const }
                    : tier === 'kyotsu_2ji'
                    ? { label: '★★★満点・2次', tier: 'kyotsu_2ji' as const }
                    : { label: '★★共テ本番', tier: 'kyotsu_standard' as const };

                return (
                  <React.Fragment key={chapter.id}>
                    {stageHeading}
                    <div data-unit-id={chapter.id} data-unit-full-title={chapter.title}>
                      <UnitCard
                        index={chapterNumberById.get(chapter.id) ?? routeIndex}
                        title={chapter.abstractTitle}
                        topics={chapter.topics}
                        finished={finished}
                        problems={expanded ? questions.map((q, i) => ({
                          id: String(q.id),
                          title: q.category || `大問${i + 1}`,
                          hint: problemHint(q),
                          count: q.subQuestions?.length || 1,
                          state: (stageRecords[stageKey(chapter.id, q.id)]?.p ?? 0) > 0
                            ? 'perfect' as const
                            : solvedMap[problemKey(chapter.id, q.id)] ? 'solved' as const : 'new' as const,
                        })) : undefined}
                        onPick={i => onSelectChapter(chapter.id, i, false, { startIndex: i, endIndex: i })}
                        onShowResult={finished && hasRun ? () => onSelectChapter(chapter.id, savedIndex, true) : undefined}
                        questionCount={questions.length}
                        levelBadge={levelBadge}
                        subCountLabel={`全${totalSubQuestions}問`}
                        status={status}
                        accuracy={accuracyOf(stat)}
                        perfects={stage?.p ?? 0}
                        hasSavedProgress={hasSavedProgress}
                        expanded={expanded}
                        accent={theme.accent}
                        onToggle={() => setExpandedChapterId(expanded ? null : chapter.id)}
                        onStart={() => onSelectChapter(chapter.id, 0, false)}
                        onResume={() => onSelectChapter(chapter.id, savedIndex, true)}
                      />
                    </div>
                  </React.Fragment>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
