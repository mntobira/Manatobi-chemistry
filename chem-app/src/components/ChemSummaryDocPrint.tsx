/**
 * まとめプリント（先生の docx を文字起こしして、アプリの文字・表・図形で描くビューア）
 *  - ページ画像・PDF は使わない。文章は折り返し、図は SVG／図形で再現
 *  - 赤シート：docx で「太字＋下線（波線・太線）」にしてある語だけを隠し、1語ずつタップで開閉
 *  - スマホ 1 画面を超える分は「ページ」に区切り、上部の小さい 前へ／次へ ボタン（とスワイプ）で行き来
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, BookOpenCheck, ChevronLeft, ChevronRight, Eye, EyeOff, ListOrdered, X } from 'lucide-react';
import { loadSummaryUnit } from '../chemistry/summaryPrintMap';
import { groupBlocks, paginate, splitBoxes, splitTableRows } from '../chemistry/summaryPaginate';
import type { SummaryPrintUnit, SummaryUnitData } from '../chemistry/summaryPrint.types';
import type { Chapter } from '../types/curriculum';
import { TopBlock, splitCanvases, splitCardTables } from './summary/SummaryBlocks';
import { DEFAULT_ENV, EnvContext, type SummaryEnv } from './summary/summaryEnv';

export interface ChemSummaryDocPrintProps {
  chapter: Chapter;
  units: readonly SummaryPrintUnit[];
  questionCount: number;
  subQuestionCount: number;
  onExit?: () => void;
  onReturnToBattle?: () => void;
  onStart: () => void;
  isOverlay?: boolean;
}

interface FlatPage {
  unit: SummaryPrintUnit;
  unitIndex: number;
  indexInUnit: number;
  countInUnit: number;
  /** 単元内のブロック番号 */
  blocks: number[];
}

const PAGE_PT = 523.3;

/** 画面幅から「1pt = 何px か」と、文字の拡大率を決める */
function envFor(innerWidthPx: number, redSheet: boolean): SummaryEnv {
  const ratio = innerWidthPx / PAGE_PT;
  const kf = Math.max(1.2, Math.min(1.42, ratio * 1.7));
  return { ...DEFAULT_ENV, ratio, kf, redSheet, availPt: PAGE_PT };
}

export function ChemSummaryDocPrint({
  chapter,
  units,
  subQuestionCount,
  onExit,
  onReturnToBattle,
  onStart,
  isOverlay = false,
}: ChemSummaryDocPrintProps) {
  const [datas, setDatas] = useState<Record<string, SummaryUnitData>>({});
  const [loadError, setLoadError] = useState(false);
  const [pages, setPages] = useState<FlatPage[]>([]);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [page, setPage] = useState(0);
  const [redSheet, setRedSheet] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const mainRef = useRef<HTMLElement | null>(null);
  const measureRef = useRef<HTMLDivElement | null>(null);
  const touchRef = useRef<{ x: number; y: number } | null>(null);

  const unitKey = units.map(u => u.id).join('|');

  // 文字起こしデータを読み込む（単元ごとの別ファイル）
  useEffect(() => {
    let alive = true;
    setLoadError(false);
    Promise.all(units.map(u => loadSummaryUnit(u.id).then(d => [u.id, d] as const)))
      .then(rows => alive && setDatas(Object.fromEntries(rows)))
      .catch(() => alive && setLoadError(true));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unitKey]);

  // 表示領域の大きさ
  useLayoutEffect(() => {
    const el = mainRef.current;
    if (!el) return;
    const read = () => {
      const w = Math.round(el.clientWidth);
      const h = Math.round(el.clientHeight);
      setSize(prev => (prev && prev.w === w && prev.h === h ? prev : { w, h }));
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const SIDE = 6;
  const sheetW = size ? Math.min(size.w - SIDE * 2, 760) : 0;
  const PAD = size && size.w < 520 ? 10 : 18;
  const innerW = Math.max(200, sheetW - PAD * 2);
  // 余白: main の上下 16 + シート下の余白 10 + 影・端数の安全分 6（ここを超えるとスクロールが出るので厳しめに取る）
  const budget = size ? Math.max(200, size.h - 32 - PAD * 2) : 0;
  const env = useMemo<SummaryEnv>(() => envFor(innerW, redSheet), [innerW, redSheet]);
  const measureEnv = useMemo<SummaryEnv>(() => envFor(innerW, false), [innerW]);

  const loaded = units.every(u => datas[u.id]);
  // 大きな枠（Point など）は断片に分けて、ページをまたげるようにする（スクロールさせない）
  const blocksByUnit = useMemo(
    () => units.map(u => (datas[u.id] ? splitTableRows(splitCardTables(splitCanvases(splitBoxes(datas[u.id].blocks)))) : [])),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [datas, unitKey],
  );
  const groupsByUnit = useMemo(
    () => blocksByUnit.map(bl => groupBlocks(bl)),
    [blocksByUnit],
  );

  // 隠し領域で各かたまりの高さを測り、1画面に収まるページに区切る
  useLayoutEffect(() => {
    if (!loaded || !size || !measureRef.current) return;
    const compute = () => {
      const root = measureRef.current;
      if (!root) return;
      const next: FlatPage[] = [];
      units.forEach((unit, ui) => {
        const heights = groupsByUnit[ui].map((_, gi) => {
          const el = root.querySelector<HTMLElement>(`[data-mu="${ui}"][data-mg="${gi}"]`);
          return el ? el.getBoundingClientRect().height : 0;
        });
        const grouped = paginate(heights, budget);
        grouped.forEach((gs, indexInUnit) =>
          next.push({
            unit,
            unitIndex: ui,
            indexInUnit,
            countInUnit: grouped.length,
            blocks: gs.flatMap(g => groupsByUnit[ui][g]),
          }),
        );
      });
      setPages(prev => (JSON.stringify(prev.map(p => [p.unit.id, p.blocks])) === JSON.stringify(next.map(p => [p.unit.id, p.blocks])) ? prev : next));
    };
    compute();
    const fonts = (document as Document & { fonts?: { ready: Promise<unknown> } }).fonts;
    let alive = true;
    fonts?.ready.then(() => alive && compute());
    const t = window.setTimeout(compute, 400);
    // 図の読み込みが終わると高さが変わるので、そのたびに区切り直す（ページ内スクロールを出さない）
    const rootEl = measureRef.current;
    let debounce = 0;
    const later = () => {
      window.clearTimeout(debounce);
      debounce = window.setTimeout(() => alive && compute(), 60);
    };
    rootEl.addEventListener('load', later, true);
    const ro = new ResizeObserver(later);
    Array.from(rootEl.children).forEach(ch => ro.observe(ch));
    return () => {
      alive = false;
      window.clearTimeout(t);
      window.clearTimeout(debounce);
      rootEl.removeEventListener('load', later, true);
      ro.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, size, innerW, budget, groupsByUnit]);

  const total = pages.length;
  const cleanUnitTitle = chapter.abstractTitle.replace(/（大問\d+題・計\d+問）$/, '');
  const cur: FlatPage | undefined = pages[Math.min(page, Math.max(0, total - 1))];
  const curUnit = cur?.unit ?? units[0];

  const go = useCallback(
    (delta: number) => {
      setPage(p => Math.min(total - 1, Math.max(0, p + delta)));
      setListOpen(false);
    },
    [total],
  );

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 });
  }, [page]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') go(-1);
      if (e.key === 'ArrowRight') go(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go]);

  const navBtn =
    'inline-flex h-8 shrink-0 items-center gap-0.5 rounded-full border px-2.5 text-[11px] font-extrabold transition disabled:cursor-default disabled:opacity-30';
  const cur_ = cur ?? { unit: curUnit, indexInUnit: 0, countInUnit: 1, blocks: [], unitIndex: 0 };
  const curData = datas[cur_.unit.id];
  const curBlocks = blocksByUnit[cur_.unitIndex] ?? [];

  return (
    <div
      data-chem-summary-print
      data-chem-summary-doc
      role={isOverlay ? 'dialog' : 'region'}
      aria-modal={isOverlay || undefined}
      aria-label={`${cleanUnitTitle} まとめプリント`}
      className="fixed inset-0 z-[60] flex h-[100dvh] w-full flex-col overflow-hidden bg-[#FDFBF7] font-modern text-[#1E293B]"
    >
      {onReturnToBattle && !isOverlay && (
        <button
          type="button"
          onClick={onReturnToBattle}
          className="min-h-10 shrink-0 border-b border-blue-200 bg-blue-50 px-3 pt-[calc(0.35rem+env(safe-area-inset-top,0px))] pb-1.5 text-xs font-bold text-blue-900"
        >
          バトル結果・解説に戻る
        </button>
      )}

      <header
        className={`flex-none border-b border-[#E6DEC8] bg-[#FFFAF0] px-2.5 pb-1.5 md:px-6 ${
          onReturnToBattle && !isOverlay ? 'pt-1.5' : 'pt-[calc(0.4rem+env(safe-area-inset-top,0px))]'
        }`}
      >
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5">
            {onExit && !isOverlay ? (
              <button
                type="button"
                onClick={onExit}
                title="単元選択に戻る"
                aria-label="単元選択に戻る"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-amber-100/60"
              >
                <ArrowLeft size={18} aria-hidden="true" />
              </button>
            ) : null}
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#2C3E50] px-2 py-0.5 text-[10px] font-extrabold tracking-wide text-white">
                <BookOpenCheck size={11} aria-hidden="true" />
                まとめプリント
              </span>
              <h2 className="mt-0.5 truncate text-[13px] font-extrabold leading-tight text-[#1E293B]">
                {curUnit.part}：{curUnit.title}
              </h2>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              data-chem-redsheet-toggle
              aria-pressed={redSheet}
              onClick={() => setRedSheet(v => !v)}
              className={`inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-extrabold transition ${
                redSheet
                  ? 'border-rose-600 bg-rose-600 text-white shadow-xs'
                  : 'border-rose-300 bg-rose-50/80 text-rose-800 hover:bg-rose-100/80'
              }`}
            >
              {redSheet ? <Eye size={13} aria-hidden="true" /> : <EyeOff size={13} aria-hidden="true" />}
              <span>{redSheet ? '赤シート中' : '赤シート'}</span>
            </button>
            {isOverlay && (
              <button
                type="button"
                onClick={onStart}
                aria-label="まとめプリントを閉じる"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
              >
                <X size={18} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {total > 1 && (
          <nav
            aria-label="まとめプリントのページ移動"
            className="mx-auto mt-1 flex max-w-3xl items-center justify-between gap-2"
            data-chem-summary-nav
          >
            <button
              type="button"
              data-chem-summary-prev
              onClick={() => go(-1)}
              disabled={page === 0}
              aria-label="前のページ"
              className={`${navBtn} border-slate-300 bg-white text-slate-700 enabled:hover:bg-slate-100`}
            >
              <ChevronLeft size={14} aria-hidden="true" />
              前へ
            </button>
            <button
              type="button"
              onClick={() => setListOpen(o => !o)}
              aria-expanded={listOpen}
              aria-label="ページ一覧を開く"
              className="inline-flex min-w-0 flex-1 items-center justify-center gap-1 rounded-full px-2 py-1 text-[11px] font-bold text-slate-600 hover:bg-amber-100/50"
            >
              <ListOrdered size={12} aria-hidden="true" className="shrink-0" />
              <span className="shrink-0 font-extrabold text-[#2C3E50]" data-chem-summary-page-indicator>
                {page + 1} / {total}
              </span>
            </button>
            <button
              type="button"
              data-chem-summary-next
              onClick={() => go(1)}
              disabled={page === total - 1}
              aria-label="次のページ"
              className={`${navBtn} border-[#2C3E50] bg-[#2C3E50] text-white enabled:hover:bg-[#1B2631]`}
            >
              次へ
              <ChevronRight size={14} aria-hidden="true" />
            </button>
          </nav>
        )}

        {listOpen && total > 1 && (
          <div
            className="mx-auto mt-1 max-h-[45dvh] max-w-3xl overflow-y-auto rounded-xl border border-[#E6DEC8] bg-white p-2 shadow-md"
            data-chem-summary-list
          >
            {units.map(u => (
              <div key={u.id} className="mb-1.5 last:mb-0">
                <p className="mb-1 text-[11px] font-extrabold text-slate-600">
                  {u.part}：{u.title}
                </p>
                <div className="flex flex-wrap gap-1">
                  {pages.map((p, idx) =>
                    p.unit.id === u.id ? (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setPage(idx);
                          setListOpen(false);
                        }}
                        className={`h-7 min-w-7 rounded-full border px-2 text-[11px] font-extrabold ${
                          idx === page
                            ? 'border-[#2C3E50] bg-[#2C3E50] text-white'
                            : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {idx + 1}
                      </button>
                    ) : null,
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </header>

      <main
        ref={mainRef}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-[#F3EFE6] px-1.5 py-2 md:px-6"
        onTouchStart={e => {
          const t = e.touches[0];
          touchRef.current = { x: t.clientX, y: t.clientY };
        }}
        onTouchEnd={e => {
          const s = touchRef.current;
          touchRef.current = null;
          if (!s || total < 2) return;
          const t = e.changedTouches[0];
          const dx = t.clientX - s.x;
          const dy = t.clientY - s.y;
          if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 2) go(dx < 0 ? 1 : -1);
        }}
      >
        {loadError && <p className="py-10 text-center text-sm font-bold text-rose-700">まとめプリントを読み込めませんでした。通信状況を確認してもう一度開いてください。</p>}
        {!loadError && (!cur || !curData) && <p className="py-10 text-center text-sm font-bold text-slate-500">まとめプリントを準備しています…</p>}
        {cur && curData && (
          <EnvContext.Provider value={env}>
            <article
              key={`${cur.unit.id}:${cur.indexInUnit}`}
              data-chem-summary-sheet
              data-chem-summary-native
              className="font-modern mx-auto rounded-[20px] bg-[#FFFEFA] text-[#2E2A33] ring-1 ring-[#E6DEC8]"
              style={{ width: sheetW, padding: PAD, boxShadow: '0 1px 0 #fff inset, 0 6px 0 -1px #E9DFC9, 0 10px 22px -8px rgba(80,60,30,.22)', marginBottom: 10 }}
            >
              {cur.blocks.map(bi => (
                <TopBlock key={bi} b={curBlocks[bi]} />
              ))}
            </article>
          </EnvContext.Provider>
        )}
        {redSheet && (
          <p className="mx-auto mt-2 max-w-md text-center text-[11px] font-bold text-rose-700">
            赤い部分をタップするとその語だけ表示されます（もう一度タップで隠す）
          </p>
        )}
        {loaded && size && (
          <div
            ref={measureRef}
            aria-hidden="true"
            style={{ position: 'absolute', left: -99999, top: 0, width: innerW, visibility: 'hidden', pointerEvents: 'none' }}
          >
            <EnvContext.Provider value={measureEnv}>
              {units.map((u, ui) =>
                groupsByUnit[ui].map((g, gi) => (
                  <div key={`${u.id}:${gi}`} data-mu={ui} data-mg={gi} style={{ display: 'flow-root' }}>
                    {g.map(bi => (
                      <TopBlock key={bi} b={blocksByUnit[ui][bi]} />
                    ))}
                  </div>
                )),
              )}
            </EnvContext.Provider>
          </div>
        )}
      </main>

      <footer className="flex-none border-t border-[#E6DEC8] bg-white px-3 pt-2 pb-[calc(0.55rem+env(safe-area-inset-bottom,0px))] md:px-6 md:py-3">
        <div className="mx-auto max-w-3xl">
          <button
            type="button"
            data-chem-summary-start
            onClick={onStart}
            className="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#2C3E50] px-5 py-2.5 text-sm font-extrabold tracking-wider text-white shadow-md transition-all duration-200 hover:bg-[#1B2631] active:bg-[#1B2631] md:py-3 md:text-[15px]"
          >
            <span>{isOverlay ? '問題・解説にもどる' : `確認問題へ進む（全${subQuestionCount}問）`}</span>
            <ChevronRight size={17} className="stroke-[2.5]" aria-hidden="true" />
          </button>
        </div>
      </footer>
    </div>
  );
}
