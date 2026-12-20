/**
 * =====================================================================
 * 単元別「まとめプリント」（1画面完結・演習直前＆いつでも見返し可能）
 * =====================================================================
 * ご要望：
 *   「まとめプリントを（１画面に収まる量）出して、その次のボタンを押したら、
 *     それに対する問題が複数問出てくるようにしようと思う。」
 *
 * 設計方針：
 *   1. `fixed inset-0 h-[100dvh] overflow-hidden` で上下を固定し、
 *      スマホ（390×844）・PC（1280×800）ともに 1画面に気持ちよく収まる情報量に厳選。
 *      （小型端末 SE 等で万が一高さが足りないときだけ内側グリッドが安全にスクロール）
 *   2. 構成は 3 ブロックのみ：
 *      ① 要点・公式（KaTeX + mhchem 対応、2〜3項目）
 *      ② 比較まとめ表（3〜5行のコンパクト表）
 *      ③ 共通テストの急所（ひっかけ対策 2項目）
 *   3. 下部固定の主ボタン「問題へ進む（全N問）→」を押すと、このプリントに対応した
 *      複数問の演習がそのまま始まる。問題中・解説中もヘッダーからモーダルで再確認可能。
 */
import { Fragment, useState } from 'react';
import { ArrowLeft, AlertTriangle, BookOpenCheck, ChevronRight, Eye, EyeOff, FlaskConical, Printer, Table2, X } from 'lucide-react';
import { formatText } from '../utils/textFormatter';
import { CHEM_PDF_CATALOG } from '../chemistry/chemistryPdfCatalog.generated';
import { openPdf } from '../utils/pdfViewer';
import type { Chapter } from '../types/curriculum';
import {
  columnTones,
  prettify,
  splitFormulaLines,
  splitSteps,
  subscriptize,
  tidyArrows,
  type ColumnTone,
} from '../chemistry/summaryFormat';

const TONE_HEAD_BG: Record<ColumnTone, string> = {
  good: 'bg-emerald-100',
  bad: 'bg-rose-100',
  neutral: 'bg-slate-100',
};
const TONE_HEAD_TEXT: Record<ColumnTone, string> = {
  good: 'text-emerald-800',
  bad: 'text-rose-800',
  neutral: 'text-slate-700',
};
const TONE_CELL: Record<ColumnTone, string> = {
  good: 'bg-emerald-50/60',
  bad: 'bg-rose-50/60',
  neutral: '',
};

export interface ChemSummaryPrintProps {
  chapter: Chapter;
  questionCount: number;
  subQuestionCount: number;
  /** 初回ブリーフィング表示時は「単元選択に戻る」、問題中の参照モーダル時は undefined */
  onExit?: () => void;
  onReturnToBattle?: () => void;
  /** 「問題へ進む」またはモーダルの「問題にもどる」 */
  onStart: () => void;
  /** 問題中・解説中から開いたオーバーレイ表示か */
  isOverlay?: boolean;
}

export function ChemSummaryPrint({
  chapter,
  questionCount,
  subQuestionCount,
  onExit,
  onReturnToBattle,
  onStart,
  isOverlay = false,
}: ChemSummaryPrintProps) {
  const sheet = chapter.summarySheet;
  const cleanUnitTitle = chapter.abstractTitle.replace(/（大問\d+題・計\d+問）$/, '');
  const [redSheetMode, setRedSheetMode] = useState(false);
  const [revealedKeys, setRevealedKeys] = useState<Record<string, boolean>>({});
  const summaryPdfEntry = CHEM_PDF_CATALOG.find(
    e => e.kind === 'summary' && e.unitPageMap && chapter.id in e.unitPageMap,
  );
  const unitPdfPage = summaryPdfEntry?.unitPageMap?.[chapter.id];

  const toggleReveal = (key: string) => {
    setRevealedKeys(prev => ({ ...prev, [key]: !prev[key] }));
  };

  if (!sheet) return null;
  const tones = columnTones(sheet.table.headers);

  return (
    <div
      data-chem-summary-print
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

      {/* 上部バー：極力スリムにして 1 画面の本文領域を最大化 */}
      <header
        className={`flex-none border-b border-[#E6DEC8] bg-[#FFFAF0] px-3 pb-2 md:px-6 md:py-2.5 ${
          onReturnToBattle && !isOverlay
            ? 'pt-2'
            : 'pt-[calc(0.5rem+env(safe-area-inset-top,0px))] md:pt-2.5'
        }`}
      >
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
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
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#2C3E50] px-2.5 py-0.5 text-[11px] font-extrabold tracking-wide text-white">
                  <BookOpenCheck size={12} aria-hidden="true" />
                  まとめプリント
                </span>
                <span className="truncate text-[11px] font-bold text-slate-500">
                  {chapter.realTitle}
                </span>
              </div>
              <h2 className="mt-0.5 line-clamp-2 text-[15px] font-extrabold leading-snug text-[#1B2631] md:text-lg">
                {cleanUnitTitle}
              </h2>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              data-chem-redsheet-toggle
              aria-pressed={redSheetMode}
              onClick={() => {
                setRedSheetMode(m => !m);
                setRevealedKeys({});
              }}
              className={`inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-extrabold transition ${
                redSheetMode
                  ? 'border-rose-600 bg-rose-600 text-white shadow-xs'
                  : 'border-rose-300 bg-rose-50/80 text-rose-800 hover:bg-rose-100/80'
              }`}
            >
              {redSheetMode ? <Eye size={13} aria-hidden="true" /> : <EyeOff size={13} aria-hidden="true" />}
              <span>{redSheetMode ? '赤シート中' : '赤シート暗記'}</span>
            </button>

            {summaryPdfEntry && unitPdfPage && (
              <button
                type="button"
                onClick={() =>
                  openPdf(summaryPdfEntry.file, summaryPdfEntry.title, {
                    fileName: summaryPdfEntry.file.split('/').pop(),
                    initialPage: unitPdfPage,
                    subtitle: `${cleanUnitTitle}（第${unitPdfPage}ページ）`,
                    badge: summaryPdfEntry.badge,
                  })
                }
                className="inline-flex min-h-9 items-center gap-1 rounded-xl border border-[#2C3E50]/25 bg-white px-2.5 py-1 text-xs font-extrabold text-[#1E3A5F] shadow-2xs transition hover:bg-sky-50 cursor-pointer"
                title="この単元のA4まとめプリントPDFを開く（印刷・保存対応）"
                data-chem-summary-pdf-btn
              >
                <Printer size={14} aria-hidden="true" />
                <span className="hidden sm:inline">A4まとめPDF</span>
                <span className="sm:hidden">PDF</span>
              </button>
            )}

            {isOverlay ? (
              <button
                type="button"
                onClick={onStart}
                aria-label="まとめプリントを閉じる"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
              >
                <X size={18} aria-hidden="true" />
              </button>
            ) : (
              <div className="hidden shrink-0 rounded-xl border border-[#E6DEC8] bg-white px-2.5 py-1 text-right sm:block">
                <div className="text-[10px] font-bold text-slate-400">このあと演習</div>
                <div className="text-xs font-extrabold text-[#2C3E50]">
                  全{subQuestionCount}問
                  {questionCount !== subQuestionCount ? `（大問${questionCount}）` : ''}
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* 本体：縦に 要点 → 公式カード → 比較表 → 急所 の順。内容は縦スクロールで全部読める */}
      <main className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-3 pt-3 pb-8 md:px-6 md:pt-5">
        <div className="mx-auto flex max-w-5xl flex-col gap-4 md:gap-5">
          {/* 単元の核心 */}
          <div className="flex items-start gap-2.5 rounded-2xl border border-[#CFE0EF] bg-[#EEF5FB] px-3.5 py-3 md:px-5 md:py-3.5">
            <span className="mt-0.5 inline-flex shrink-0 items-center rounded-md bg-[#1E3A5F] px-2 py-0.5 text-[11px] font-extrabold tracking-wide text-white">
              ポイント
            </span>
            <p className="min-w-0 text-[14px] font-bold leading-relaxed text-[#1E3A5F] md:text-[15px]">
              {formatText(prettify(sheet.subtitle))}
            </p>
          </div>

          {/* ① 要点・公式カード */}
          <section aria-label="要点・公式">
            <h3 className="mb-2 flex items-center gap-1.5 text-[13px] font-extrabold tracking-wide text-[#0F766E]">
              <FlaskConical size={15} aria-hidden="true" />
              <span>要点・公式・反応式</span>
              <span className="ml-1 rounded-full bg-teal-100 px-2 py-0.5 text-[10px] font-bold text-teal-800">{sheet.formulas.length}</span>
            </h3>
            <ol className="grid grid-cols-1 gap-2.5 md:grid-cols-2 md:gap-3">
              {sheet.formulas.map((f, idx) => {
                const fKey = `f:${idx}`;
                const masked = redSheetMode && !revealedKeys[fKey];
                const lines = splitFormulaLines(f.expr);
                return (
                  <li
                    key={idx}
                    onClick={redSheetMode ? () => toggleReveal(fKey) : undefined}
                    className={`flex flex-col overflow-hidden rounded-2xl border border-teal-200 bg-white shadow-2xs ${
                      redSheetMode ? 'cursor-pointer select-none active:bg-teal-50' : ''
                    }`}
                  >
                    <div className="flex items-start gap-2 border-b border-teal-100 bg-teal-50/70 px-3 py-2">
                      <span className="mt-px inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-teal-600 text-[11px] font-extrabold text-white">
                        {idx + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-[13.5px] font-extrabold leading-snug text-teal-900">
                          {formatText(prettify(f.label))}
                        </div>
                        {f.note && (
                          <div className="mt-0.5 text-[11.5px] font-semibold leading-snug text-slate-500">
                            {formatText(prettify(f.note))}
                          </div>
                        )}
                      </div>
                    </div>
                    <div
                      className={`flex flex-1 flex-col justify-center gap-1.5 px-3 py-2.5 transition ${
                        masked ? 'chem-mask bg-rose-500/90 text-transparent selection:bg-transparent' : ''
                      }`}
                      title={masked ? 'タップで開く' : undefined}
                    >
                      {lines.map((line, li) => {
                        const steps = splitSteps(tidyArrows(line)).map(subscriptize);
                        return (
                          <div
                            key={li}
                            className={`flex flex-wrap items-center gap-x-1 gap-y-1 text-[15px] font-bold leading-relaxed ${
                              masked ? 'text-transparent' : 'text-slate-900'
                            }`}
                          >
                            {steps.map((st, si) => (
                              <Fragment key={si}>
                                {si > 0 && (
                                  <span aria-hidden="true" className={`px-0.5 text-base font-extrabold ${masked ? 'text-transparent' : 'text-teal-600'}`}>
                                    ⇒
                                  </span>
                                )}
                                {steps.length > 1 ? (
                                  <span className={`rounded-lg px-2 py-0.5 ${masked ? '' : 'bg-teal-50 ring-1 ring-teal-200'}`}>
                                    {formatText(st)}
                                  </span>
                                ) : (
                                  <span>{formatText(st)}</span>
                                )}
                              </Fragment>
                            ))}
                          </div>
                        );
                      })}
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>

          {/* ② 比較・整理表 */}
          <section aria-label="比較・整理表">
            <h3 className="mb-2 flex items-center gap-1.5 text-[13px] font-extrabold tracking-wide text-[#2C3E50]">
              <Table2 size={15} aria-hidden="true" />
              <span>{prettify(sheet.table.caption || '比較・整理まとめ')}</span>
            </h3>

            {/* スマホ：行ごとのカード（横スクロールなし） */}
            <div className="flex flex-col gap-2.5 md:hidden">
              {sheet.table.rows.map((row, ri) => (
                <div key={ri} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
                  <div className="bg-[#2C3E50] px-3 py-1.5 text-[13.5px] font-extrabold leading-snug text-white">
                    {formatText(prettify(row[0] ?? ''))}
                  </div>
                  <dl className="divide-y divide-slate-100">
                    {row.slice(1).map((cell, k) => {
                      const ci = k + 1;
                      const cKey = `c:${ri}:${ci}`;
                      const cellMasked = redSheetMode && !revealedKeys[cKey];
                      const tone = tones[ci];
                      return (
                        <div
                          key={ci}
                          onClick={redSheetMode ? () => toggleReveal(cKey) : undefined}
                          className={`flex gap-2 px-3 py-2 ${TONE_CELL[tone]} ${redSheetMode ? 'cursor-pointer select-none' : ''}`}
                        >
                          <dt className={`w-[6em] shrink-0 pt-px text-[11.5px] font-extrabold leading-snug ${TONE_HEAD_TEXT[tone]}`}>
                            {formatText(prettify(sheet.table.headers[ci] ?? ''))}
                          </dt>
                          <dd className="min-w-0 flex-1 text-[13.5px] font-semibold leading-relaxed text-slate-800">
                            <span className={cellMasked ? 'chem-mask inline-block rounded bg-rose-500/85 px-1 text-transparent selection:bg-transparent' : undefined}>
                              {formatText(prettify(cell))}
                            </span>
                          </dd>
                        </div>
                      );
                    })}
                  </dl>
                </div>
              ))}
            </div>

            {/* PC：色分けした表（折り返し表示・横スクロールなし） */}
            <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs md:block">
              <table className="w-full border-collapse text-left text-[14px]">
                <thead>
                  <tr>
                    {sheet.table.headers.map((h, hi) => (
                      <th
                        key={hi}
                        className={`border-b border-slate-200 px-4 py-2.5 text-[13px] font-extrabold leading-snug ${
                          hi === 0 ? 'bg-[#2C3E50] text-white' : `${TONE_HEAD_BG[tones[hi]]} ${TONE_HEAD_TEXT[tones[hi]]}`
                        }`}
                      >
                        {formatText(prettify(h))}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {sheet.table.rows.map((row, ri) => (
                    <tr key={ri} className="border-b border-slate-100 last:border-b-0">
                      {row.map((cell, ci) => {
                        const cKey = `c:${ri}:${ci}`;
                        const cellMasked = redSheetMode && ci > 0 && !revealedKeys[cKey];
                        return (
                          <td
                            key={ci}
                            onClick={redSheetMode && ci > 0 ? () => toggleReveal(cKey) : undefined}
                            className={`px-4 py-2.5 align-top leading-relaxed ${
                              ci === 0
                                ? 'w-[22%] min-w-[8em] bg-slate-50 font-extrabold text-[#1E293B]'
                                : `font-medium text-slate-800 ${TONE_CELL[tones[ci]]}`
                            } ${redSheetMode && ci > 0 ? 'cursor-pointer select-none' : ''}`}
                          >
                            <span className={cellMasked ? 'chem-mask inline-block rounded bg-rose-500/85 px-1 text-transparent selection:bg-transparent' : undefined}>
                              {formatText(prettify(cell))}
                            </span>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* ③ 急所 */}
          <section aria-label="共通テストの急所">
            <h3 className="mb-2 flex items-center gap-1.5 text-[13px] font-extrabold tracking-wide text-amber-800">
              <AlertTriangle size={15} aria-hidden="true" />
              <span>共通テストの急所（ひっかけ注意）</span>
            </h3>
            <ul className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
              {sheet.traps.map((trap, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-[#FFFBEB] px-3 py-2.5"
                >
                  <span className="inline-flex shrink-0 flex-col items-center rounded-lg bg-amber-400 px-2 py-1 text-center leading-none text-amber-950">
                    <span className="text-[9px] font-extrabold">急所</span>
                    <span className="text-base font-extrabold">{idx + 1}</span>
                  </span>
                  <span className="min-w-0 pt-0.5 text-[13.5px] font-semibold leading-relaxed text-slate-800">
                    {formatText(prettify(trap))}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </main>

      {/* 下部固定アクションバー */}
      <footer className="flex-none border-t border-[#E6DEC8] bg-white px-3 pt-2 pb-[calc(0.55rem+env(safe-area-inset-bottom,0px))] md:px-6 md:py-3">
        <div className="mx-auto max-w-5xl">
          <button
            type="button"
            data-chem-summary-start
            onClick={onStart}
            className="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#2C3E50] px-5 py-2.5 text-sm font-extrabold tracking-wider text-white shadow-md transition-all duration-200 hover:bg-[#1B2631] active:bg-[#1B2631] md:py-3 md:text-[15px]"
          >
            <span>
              {isOverlay
                ? '問題・解説にもどる'
                : `確認問題へ進む（全${subQuestionCount}問）`}
            </span>
            <ChevronRight size={17} className="stroke-[2.5]" aria-hidden="true" />
          </button>
        </div>
      </footer>
    </div>
  );
}
