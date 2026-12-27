/**
 * まとめプリント（先生の docx を文字起こしして、アプリの文字・表・図形で描くビューア）
 *  - ページ画像・PDF は使わない。文章は折り返し、図は SVG／図形で再現
 *  - 赤シート：docx で「太字＋下線（波線・太線）」にしてある語だけを隠し、1語ずつタップで開閉
 *  - スマホ 1 画面を超える分は「ページ」に区切り、上部の小さい 前へ／次へ ボタン（とスワイプ）で行き来
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, BookOpenCheck, ChevronLeft, ChevronRight, Eye, EyeOff, ListOrdered, X } from 'lucide-react';
import { loadSummaryUnit } from '../chemistry/summaryPrintMap';
import {
  breakCosts,
  groupBlocks,
  keepKeys,
  MIN_KEEP_ZOOM,
  paginateKeeping,
  splitBoxes,
  splitTableRows,
} from '../chemistry/summaryPaginate';
import { pageLabels } from '../chemistry/summaryHeadings';
import { blockLines, foldForSearch } from '../chemistry/summaryText';
import type { SummaryPrintUnit, SummaryUnitData } from '../chemistry/summaryPrint.types';
import type { Chapter } from '../types/curriculum';
import { applyFigures } from './summary/figures/apply';
import { TopBlock, splitCanvases, splitCardTables, splitWideTables } from './summary/SummaryBlocks';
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
  /** 戻るボタンの読み上げ名（まとめプリント一覧から開いたときは「一覧に戻る」） */
  exitLabel?: string;
  /** 下の主ボタンの文言 */
  startLabel?: string;
  /** 検索で開いたとき：この言葉（foldForSearch 済み）があるページを最初に出す */
  focusText?: string;
}

interface FlatPage {
  zoom: number;
  unit: SummaryPrintUnit;
  unitIndex: number;
  indexInUnit: number;
  countInUnit: number;
  /** 単元内のブロック番号 */
  blocks: number[];
}

const PAGE_PT = 523.3;
const LARGE_KEY = 'chem.summary.largeText';

function readLargeText(): boolean {
  try {
    return localStorage.getItem(LARGE_KEY) === '1';
  } catch {
    return false;
  }
}

/** 画面幅から「1pt = 何px か」と、文字の拡大率を決める */
function envFor(innerWidthPx: number, redSheet: boolean, large: boolean): SummaryEnv {
  const ratio = innerWidthPx / PAGE_PT;
  const kf = Math.max(1.2, Math.min(1.42, ratio * 1.7)) * (large ? 1.14 : 1);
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
  exitLabel = '単元選択に戻る',
  startLabel,
  focusText,
}: ChemSummaryDocPrintProps) {
  const [datas, setDatas] = useState<Record<string, SummaryUnitData>>({});
  const [loadError, setLoadError] = useState(false);
  const [pages, setPages] = useState<FlatPage[]>([]);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [page, setPage] = useState(0);
  const [redSheet, setRedSheet] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const [revealAll, setRevealAll] = useState(false);
  const [large, setLarge] = useState(readLargeText);
  /** 区切り直しても同じ場所を開いておくための目印 */
  const anchorRef = useRef<{ unit: string; block: number } | null>(null);
  const mainRef = useRef<HTMLElement | null>(null);
  const measureRef = useRef<HTMLDivElement | null>(null);
  const sheetRef = useRef<HTMLElement | null>(null);
  /** 表示してみて、はみ出したページの縮め直し後の倍率 */
  const [refit, setRefit] = useState<{ key: string; zoom: number } | null>(null);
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
  const env = useMemo<SummaryEnv>(() => envFor(innerW, redSheet, large), [innerW, redSheet, large]);
  const viewEnv = useMemo<SummaryEnv>(() => ({ ...env, revealAll }), [env, revealAll]);
  const measureEnv = useMemo<SummaryEnv>(() => envFor(innerW, false, large), [innerW, large]);

  const loaded = units.every(u => datas[u.id]);
  // 大きな枠（Point など）や表は、段落・行の断片に分けておく。source は断片ごとの元ブロックの番号
  const piecesByUnit = useMemo(
    () =>
      units.map(u =>
        datas[u.id]
          ? applyFigures(u.id, datas[u.id].blocks).flatMap((src, source) =>
              splitTableRows(splitCardTables(splitCanvases(splitBoxes(splitWideTables([src]))))).map(b => ({ b, source })),
            )
          : [],
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [datas, unitKey],
  );
  const blocksByUnit = useMemo(() => piecesByUnit.map(ps => ps.map(x => x.b)), [piecesByUnit]);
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
        const groups = groupsByUnit[ui];
        const els = groups.map((_, gi) => root.querySelector<HTMLElement>(`[data-mu="${ui}"][data-mg="${gi}"]`));
        const measure = (from: number, to: number) =>
          els.slice(from, to).reduce((n, el) => n + (el ? el.getBoundingClientRect().height : 0), 0);
        const heights = groups.map((_, gi) => measure(gi, gi + 1));
        /** かたまり [from, to) を1画面に収める倍率。縮めると横幅に余裕ができて行数も減るので、その幅で測り直す */
        const fitZoom = (from: number, to: number) => {
          if (measure(from, to) <= budget) return 1;
          const slice = els.slice(from, to);
          let z = 0.98;
          for (; z > 0.6; z = Math.round((z - 0.02) * 100) / 100) {
            slice.forEach(el => el && (el.style.width = `${(innerW + PAD * 2) / z - PAD * 2}px`));
            if (measure(from, to) * z <= budget) break;
          }
          slice.forEach(el => el && (el.style.width = ''));
          return Math.max(0.6, z);
        };
        const grouped = paginateKeeping(heights, budget, breakCosts(blocksByUnit[ui], groups), {
          keys: keepKeys(blocksByUnit[ui], piecesByUnit[ui].map(x => x.source), groups),
          // 行が詰め直されて縮む分を見込んでも入らない範囲は、測り直さない
          canShrink: (from, to) => measure(from, to) * MIN_KEEP_ZOOM ** 2 <= budget && fitZoom(from, to) >= MIN_KEEP_ZOOM,
        });
        grouped.forEach((gs, indexInUnit) =>
          next.push({
            // 画面より少し高いページは、全体を縮めて収める（ページ内スクロールを出さない）
            zoom: fitZoom(gs[0], gs[gs.length - 1] + 1),
            unit,
            unitIndex: ui,
            indexInUnit,
            countInUnit: grouped.length,
            blocks: gs.flatMap(g => groups[g]),
          }),
        );
      });
      setPages(prev => (JSON.stringify(prev.map(p => [p.unit.id, p.blocks, p.zoom])) === JSON.stringify(next.map(p => [p.unit.id, p.blocks, p.zoom])) ? prev : next));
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
  }, [loaded, size, innerW, budget, groupsByUnit, large]);

  useLayoutEffect(() => {
    const a = anchorRef.current;
    if (!a) return;
    const at = pages.findIndex(p => p.unit.id === a.unit && p.blocks.includes(a.block));
    if (at >= 0) setPage(at);
  }, [pages]);

  // 検索した言葉があるページへ（開いた直後の1回だけ。上の「同じ場所を保つ」より後に置く）
  const focusedRef = useRef(false);
  useLayoutEffect(() => {
    if (!focusText || focusedRef.current || pages.length === 0) return;
    focusedRef.current = true;
    const at = pages.findIndex(p =>
      blockLines(p.blocks.map(bi => blocksByUnit[p.unitIndex][bi]).filter(Boolean)).some(line => foldForSearch(line).includes(focusText)),
    );
    if (at > 0) setPage(at);
  }, [pages, blocksByUnit, focusText]);

  const labels = useMemo(
    () =>
      units.flatMap((u, ui) =>
        pageLabels(
          pages.filter(p => p.unitIndex === ui).map(p => p.blocks.map(bi => blocksByUnit[ui][bi]).filter(Boolean)),
          u.title,
        ),
      ),
    [units, pages, blocksByUnit],
  );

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
    setRevealAll(false);
    const p = pages[page];
    if (p) anchorRef.current = { unit: p.unit.id, block: p.blocks[0] };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const toggleLarge = (v: boolean) => {
    const p = pages[page];
    if (p) anchorRef.current = { unit: p.unit.id, block: p.blocks[0] };
    setLarge(v);
    try {
      localStorage.setItem(LARGE_KEY, v ? '1' : '0');
    } catch {
      /* 保存できない環境では、この表示中だけ有効 */
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') go(-1);
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'Escape') setListOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go]);

  const navBtn =
    'inline-flex h-10 min-w-[76px] shrink-0 items-center justify-center gap-0.5 rounded-full border px-3 text-xs font-extrabold transition disabled:cursor-default disabled:opacity-30';
  const cur_ = cur ?? { unit: curUnit, indexInUnit: 0, countInUnit: 1, blocks: [], unitIndex: 0 };
  // 測った高さと実際の表示は、縮小時の行の折り返しで少しずれることがある。はみ出したら少しずつ縮める
  const sheetKey = cur ? `${cur.unit.id}:${cur.blocks[0]}-${cur.blocks[cur.blocks.length - 1]}:${size?.w}x${size?.h}:${large}` : '';
  const zoom = refit?.key === sheetKey ? refit.zoom : (cur?.zoom ?? 1);
  useLayoutEffect(() => {
    const sheet = sheetRef.current;
    const main = mainRef.current;
    if (!sheet || !main) return;
    const check = () => {
      if (main.scrollHeight - main.clientHeight > 1 && zoom > 0.6) setRefit({ key: sheetKey, zoom: Math.round((zoom - 0.02) * 100) / 100 });
    };
    check();
    const ro = new ResizeObserver(check);
    ro.observe(sheet);
    return () => ro.disconnect();
  }, [sheetKey, zoom]);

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
        className={`relative z-10 flex-none border-b border-[#E6DEC8] bg-[#FFFAF0] px-2.5 pb-1.5 md:px-6 ${
          onReturnToBattle && !isOverlay ? 'pt-1.5' : 'pt-[calc(0.4rem+env(safe-area-inset-top,0px))]'
        }`}
      >
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1">
            {onExit && !isOverlay ? (
              <button
                type="button"
                onClick={onExit}
                title={exitLabel}
                aria-label={exitLabel}
                className="-ml-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-slate-600 transition-colors hover:bg-amber-100/60"
              >
                <ArrowLeft size={20} aria-hidden="true" />
              </button>
            ) : null}
            <div className="min-w-0">
              <p className="flex items-center gap-1 truncate text-xs font-bold leading-tight text-[#8A4B4B]">
                <BookOpenCheck size={12} aria-hidden="true" className="shrink-0" />
                <span className="truncate">まとめ・{curUnit.part}</span>
              </p>
              <h2 className="mt-0.5 line-clamp-2 text-sm font-extrabold leading-tight text-[#1E293B]">{curUnit.title}</h2>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              data-chem-redsheet-toggle
              aria-pressed={redSheet}
              onClick={() => {
                setRevealAll(false);
                setRedSheet(v => !v);
              }}
              className={`inline-flex min-h-10 cursor-pointer items-center gap-1 rounded-full border px-3 text-xs font-extrabold transition ${
                redSheet
                  ? 'border-rose-600 bg-rose-600 text-white shadow-xs'
                  : 'border-rose-300 bg-rose-50/80 text-rose-800 hover:bg-rose-100/80'
              }`}
            >
              {redSheet ? <EyeOff size={14} aria-hidden="true" /> : <Eye size={14} aria-hidden="true" />}
              <span>赤シート</span>
            </button>
            {isOverlay && (
              <button
                type="button"
                onClick={onStart}
                aria-label="まとめプリントを閉じる"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
              >
                <X size={18} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {total > 0 && (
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
              <ChevronLeft size={15} aria-hidden="true" />
              前へ
            </button>
            <button
              type="button"
              data-chem-summary-toc
              onClick={() => setListOpen(o => !o)}
              aria-expanded={listOpen}
              aria-label="目次と文字の大きさを開く"
              className="flex h-10 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-2 hover:bg-amber-100/50"
            >
              <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-600">
                <ListOrdered size={13} aria-hidden="true" className="shrink-0" />
                目次
                <span className="font-extrabold text-[#2C3E50]" data-chem-summary-page-indicator>
                  {page + 1} / {total}
                </span>
              </span>
              <span aria-hidden="true" className="block h-1 w-full max-w-[160px] overflow-hidden rounded-full bg-[#E9DFC9]">
                <span className="block h-full rounded-full bg-[#2C3E50] transition-[width] duration-300" style={{ width: `${((page + 1) / total) * 100}%` }} />
              </span>
            </button>
            <button
              type="button"
              data-chem-summary-next
              onClick={() => go(1)}
              disabled={page >= total - 1}
              aria-label="次のページ"
              className={`${navBtn} border-[#2C3E50] bg-[#2C3E50] text-white enabled:hover:bg-[#1B2631]`}
            >
              次へ
              <ChevronRight size={15} aria-hidden="true" />
            </button>
          </nav>
        )}

        {/* 目次は本文に重ねて出す（本文の区切りを変えないため） */}
        {listOpen && total > 0 && (
          <>
            <div aria-hidden="true" onClick={() => setListOpen(false)} className="absolute inset-x-0 top-full h-[100dvh] bg-slate-900/30" />
            <div
              className="absolute inset-x-2 top-full z-10 mx-auto mt-1 flex max-h-[60dvh] max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#E6DEC8] bg-white shadow-xl"
              data-chem-summary-list
            >
              <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#EFE8D6] px-3 py-1.5">
                <span className="text-xs font-extrabold text-slate-600">文字の大きさ</span>
                <div className="flex gap-1" role="group" aria-label="文字の大きさ">
                  {[false, true].map(v => (
                    <button
                      key={String(v)}
                      type="button"
                      data-chem-summary-textsize={v ? 'large' : 'normal'}
                      aria-pressed={large === v}
                      onClick={() => toggleLarge(v)}
                      className={`h-10 min-w-16 rounded-full border px-3 text-xs font-extrabold ${
                        large === v ? 'border-[#2C3E50] bg-[#2C3E50] text-white' : 'border-slate-300 bg-white text-slate-700'
                      }`}
                    >
                      {v ? '大きめ' : '標準'}
                    </button>
                  ))}
                </div>
              </div>
              <div className="min-h-0 overflow-y-auto p-2">
                {units.map(u => (
                  <div key={u.id} className="mb-2 last:mb-0">
                    <p className="mb-1 px-1 text-xs font-extrabold text-[#8A4B4B]">
                      {u.part}：{u.title}
                    </p>
                    {pages.map((p, idx) =>
                      p.unit.id === u.id ? (
                        <button
                          key={idx}
                          type="button"
                          aria-current={idx === page ? 'page' : undefined}
                          onClick={() => {
                            setPage(idx);
                            setListOpen(false);
                          }}
                          className={`flex min-h-11 w-full items-center gap-2 rounded-xl px-2 py-1 text-left text-[13px] font-bold leading-snug ${
                            idx === page ? 'bg-[#2C3E50] text-white' : 'text-slate-700 hover:bg-amber-50'
                          }`}
                        >
                          <span className="w-6 shrink-0 text-center text-xs font-extrabold opacity-70">{idx + 1}</span>
                          <span className="line-clamp-2 min-w-0">{labels[idx]}</span>
                        </button>
                      ) : null,
                    )}
                  </div>
                ))}
              </div>
            </div>
          </>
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
          <EnvContext.Provider value={viewEnv}>
            <article
              key={`${cur.unit.id}:${cur.indexInUnit}`}
              ref={sheetRef}
              data-chem-summary-sheet
              data-chem-summary-native
              className="font-modern mx-auto rounded-[20px] bg-[#FFFEFA] text-[#2E2A33] ring-1 ring-[#E6DEC8]"
              data-chem-redsheet-on={redSheet || undefined}
              style={{ filter: redSheet ? 'none' : 'grayscale(1)' /* 本番と同じ白黒。赤シート中は赤を出す */, width: sheetW / zoom, zoom, padding: PAD, boxShadow: '0 1px 0 #fff inset, 0 6px 0 -1px #E9DFC9, 0 10px 22px -8px rgba(80,60,30,.22)', marginBottom: 10 }}
            >
              {cur.blocks.map(bi => (
                <TopBlock key={bi} b={curBlocks[bi]} />
              ))}
            </article>
          </EnvContext.Provider>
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
        <div className="mx-auto flex max-w-3xl items-stretch gap-2">
          {redSheet && (
            <button
              type="button"
              data-chem-redsheet-all
              aria-pressed={revealAll}
              onClick={() => setRevealAll(v => !v)}
              className="flex min-h-11 shrink-0 items-center justify-center gap-1 rounded-xl border border-rose-300 bg-rose-50 px-3 text-[13px] font-extrabold text-rose-800"
            >
              {revealAll ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
              {revealAll ? '全部かくす' : '全部ひらく'}
            </button>
          )}
          <button
            type="button"
            data-chem-summary-start
            onClick={onStart}
            className={`flex min-h-11 min-w-0 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border-2 border-[#2C3E50] px-3 py-2 text-sm font-extrabold transition-colors md:text-[15px] ${
              isOverlay || page >= total - 1 ? 'bg-[#2C3E50] text-white shadow-md hover:bg-[#1B2631]' : 'bg-white text-[#2C3E50] hover:bg-slate-50'
            }`}
          >
            <span>{isOverlay ? '問題・解説にもどる' : (startLabel ?? `確認問題へ進む（全${subQuestionCount}問）`)}</span>
            <ChevronRight size={17} className="shrink-0 stroke-[2.5]" aria-hidden="true" />
          </button>
        </div>
      </footer>
    </div>
  );
}
