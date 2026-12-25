import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ChevronsUpDown } from 'lucide-react';
import './chem-reading.css';
import type { Problem, SubQuestion } from '../types/curriculum';
import { formatText } from '../utils/textFormatter';
import { answerCardMarker, splitQuestionLabel } from '../utils/questionDisplay';
import { ChemFitFigure, MarkableChemTable, parseChemLead, tightText, type ChemStructuredTable } from './ChemMaterialDeck';
import { FigureCarousel } from './ChemMaterials';

/**
 * 化学・読解型UI（スマホ／PC）
 * ------------------------------------------------------------
 * マナトビリスニングの「英文解釈」（ReadingQuiz）と同じ作法で、
 * 文章・図・選択肢が多い問題を「1画面に1つのこと」で見せる。
 *
 *  スマホ
 *   ［問題・資料］ … 本文と図・表を、大きい文字のまま同時に読む
 *   ［問1］［問2］… 設問文と選択肢だけ（図表は［問題・資料］に集約。選択肢をスクロールなしで1画面に収めるため）
 *   ※図表の無い短い前置きは［問題・資料］を作らず、各［問N］の設問の上に表示する（PCも左欄なし）
 *   フッター       … 「問1へ ›」→「問2へ ›」→「解答と解説を見る ›」
 *  PC
 *   左＝問題・資料（本文・表・図を常時表示）／右＝問1・問2…のタブ＋設問＋選択肢＋「次へ」
 *
 * 解答の状態・採点・次へ／前へは Quiz.tsx のものをそのまま使う（解説の流れは従来どおり）。
 */
export interface ChemReadingViewProps {
  currentQuestion: Problem;
  answers: Record<string, string | string[]>;
  renderMultipleChoiceControl: (sq: SubQuestion, opts?: { marksOnly?: boolean }) => React.ReactNode;
  canGoPrevious: boolean;
  handlePrevious: () => void;
  handleNext: () => void;
  isDesktop?: boolean;
}

/** 自動フィットの最大段階（chem-reading.css の [data-fit] と対応） */
const FIT_MAX = 6;
const MAT_FIT_MAX = 5;
const SPLIT_FIT_MAX = 3;

/** 最小段階でも溢れるときだけ「まだ下に続きがある」ことを示す（data-more）。末尾までスクロールすると消える */
function watchMore(el: HTMLElement): () => void {
  const upd = () => {
    const rest = el.scrollHeight - el.clientHeight - el.scrollTop;
    if (rest > 6) el.setAttribute('data-more', '');
    else el.removeAttribute('data-more');
  };
  upd();
  el.addEventListener('scroll', upd, { passive: true });
  return () => el.removeEventListener('scroll', upd);
}

export function useChemParts(problem: Problem) {
  const lead = useMemo(() => parseChemLead(problem.text), [problem.text]);
  const tables = useMemo<ChemStructuredTable[]>(
    () => [...(problem.chemDataTable ? [problem.chemDataTable] : []), ...lead.tables],
    [problem.chemDataTable, lead.tables],
  );
  const figs = useMemo(
    () =>
      problem.chemFigures && problem.chemFigures.length > 0
        ? problem.chemFigures.map((f, i) => ({ url: f.url, label: f.label || `図${i + 1}`, caption: f.caption }))
        : problem.imageUrl
          ? [{ url: problem.imageUrl, label: '図・グラフ', caption: problem.imageCaption }]
          : [],
    [problem.chemFigures, problem.imageUrl, problem.imageCaption],
  );
  return { lead, tables, figs };
}

export type ChemParts = ReturnType<typeof useChemParts>;

export function Visuals({ parts }: { parts: ChemParts }) {
  const { tables, figs } = parts;
  return (
    <>
      {tables.map((t, i) => (
        <div className="crq-block" key={`t${i}`}>
          <MarkableChemTable caption={t.caption} headers={t.headers} rows={t.rows} large />
        </div>
      ))}
      {figs.length > 0 && (
        <div className="crq-block" data-crq-figs>
          <div className="crq-fig">
            {figs.length === 1 ? (
              <ChemFitFigure src={figs[0]!.url} caption={figs[0]!.caption} />
            ) : (
              <FigureCarousel count={figs.length} labels={figs.map(f => f.label)}>
                {idx => <ChemFitFigure src={figs[idx]!.url} caption={figs[idx]!.caption} />}
              </FigureCarousel>
            )}
          </div>
        </div>
      )}
    </>
  );
}

/** 解くのに情報を足さない前置き（分類ラベル・「〜に関する次の記述について答えよ。」だけ）は画面に出さない */
const FILLER_LEAD = /^(?:共通テスト形式[：:][^。\n]*。?|[^。\n]{0,45}に関する次の(?:記述|問い)について答えよ。|[^。\n]{0,45}に関する次の問いに答えよ。)$/;
export function leadProse(parts: ChemParts): string {
  const text = tightText(parts.lead.proseText).trim();
  return FILLER_LEAD.test(text) ? '' : text;
}

export function LeadText({ parts }: { parts: ChemParts }) {
  const text = leadProse(parts);
  if (!text.trim()) return null;
  return <p className="crq-text" data-crq-text>{formatText(text)}</p>;
}

/** この字数以内で図表の無い前置きは、専用のページ／欄を作らず設問の上に置く */
export const INLINE_LEAD_MAX = 200;

export function isInlineLead(parts: ChemParts): boolean {
  return (
    parts.tables.length === 0 &&
    parts.figs.length === 0 &&
    leadProse(parts).length <= INLINE_LEAD_MAX
  );
}

const CIRCLED = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨', '⑩'];
/** 表示幅（全角=2）がこれを超える選択肢がある問題は、本文を問題欄に並べてボタンは番号だけにする */
const LONG_CHOICE_WIDTH = 36;
export function listsChoicesInStem(sq: SubQuestion | undefined): boolean {
  if (!sq?.optionTexts || sq.optionImages || sq.optionTexts.length !== sq.options.length) return false;
  return sq.optionTexts.some(t => [...t].reduce((n, c) => n + (c.charCodeAt(0) > 0x2e7f ? 2 : 1), 0) > LONG_CHOICE_WIDTH);
}

export function ChemReadingView({
  currentQuestion,
  answers,
  renderMultipleChoiceControl,
  canGoPrevious,
  handlePrevious,
  handleNext,
  isDesktop = false,
}: ChemReadingViewProps) {
  const subs = currentQuestion.subQuestions ?? [];
  const parts = useChemParts(currentQuestion);
  // 図表の無い短い前置きは1ページ使わず、各［問N］の設問の上に表示する（2026-12-23 ご指摘）
  const inlineLead = isInlineLead(parts);
  // 図表・長い本文のある問題：スマホは「上＝資料／下＝設問」を同じ画面に並べる（タブの行き来をなくす）
  const split = !isDesktop && !inlineLead;
  const [matBig, setMatBig] = useState(false);
  // 前置きが短い図の問題は、図を先に置いて開いた瞬間に図が見えるようにする
  const figFirst = parts.figs.length > 0 && parts.tables.length === 0 && leadProse(parts).length <= 120;
  // 1..n = 問1..問n
  const [page, setPage] = useState(1);
  useEffect(() => {
    setPage(1);
    setMatBig(false);
  }, [currentQuestion.id]);

  /*
   * ［問N］ページの自動フィット（2026-12-17 ご指摘「選択肢が1画面に入らずスクロールが必要」）
   * 選択肢の文章量は問題ごとに違うので、固定の文字サイズでは短い端末で溢れる。
   * そこで「まず標準サイズで描画 → 溢れていたら文字・余白を段階的に縮める」を
   * 描画直後（画面に出る前）に行い、1画面に収める。最小段階でも溢れる場合だけ内部スクロール。
   */
  const qRef = useRef<HTMLDivElement>(null);
  const fitKey = subs[page - 1]?.id;
  useLayoutEffect(() => {
    const el = qRef.current;
    if (!el) return undefined;
    const fit = () => {
      el.removeAttribute('data-fit');
      // 資料と同じ画面に置くときは、読める大きさを保つ（それでも溢れる分はスクロール）
      const max = split ? SPLIT_FIT_MAX : FIT_MAX;
      for (let lv = 0; lv <= max; lv++) {
        if (lv > 0) el.setAttribute('data-fit', String(lv));
        if (el.scrollHeight <= el.clientHeight + 1) return;
      }
    };
    let off = () => {};
    const run = () => {
      off();
      fit();
      off = watchMore(el);
    };
    run();
    window.addEventListener('resize', run);
    return () => {
      off();
      window.removeEventListener('resize', run);
    };
  }, [fitKey, split, matBig]);

  /* PC の左の資料欄は、本文が長い・図が大きいときは文字と図の高さを縮めて1画面に収める */
  const desktopCardRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = desktopCardRef.current;
    if (!el) return undefined;
    const fit = () => {
      el.removeAttribute('data-fit');
      for (let lv = 0; lv <= MAT_FIT_MAX; lv++) {
        if (lv > 0) el.setAttribute('data-fit', String(lv));
        if (el.scrollHeight <= el.clientHeight + 1) return;
      }
    };
    let off = () => {};
    const run = () => {
      off();
      fit();
      off = watchMore(el);
    };
    run();
    // 図の読み込みや数式の組版後に高さが変わるため、遅延して再測定する。
    const t1 = window.setTimeout(run, 250);
    const t2 = window.setTimeout(run, 900);
    window.addEventListener('resize', run);
    return () => {
      off();
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.removeEventListener('resize', run);
    };
  }, [isDesktop, currentQuestion.id]);

  /* スマホの資料欄は縮めず、続きがあることだけ示す */
  const splitCardRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = splitCardRef.current;
    if (!el) return undefined;
    let off = watchMore(el);
    const run = () => { off(); off = watchMore(el); };
    const t1 = window.setTimeout(run, 250);
    const t2 = window.setTimeout(run, 900);
    return () => {
      off();
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [split, matBig, fitKey, currentQuestion.id]);

  const markers = subs.map((sq, i) => answerCardMarker(sq, i, currentQuestion));
  const sub = subs[page - 1];
  const inStem = listsChoicesInStem(sub);
  const hasAnswer = (sq: SubQuestion) => {
    const a = answers[sq.id];
    return Array.isArray(a) ? a.length > 0 : Boolean(a);
  };

  const goPage = (n: number) => {
    setMatBig(false);
    setPage(Math.max(1, Math.min(subs.length, n)));
  };
  const isLast = page >= subs.length;
  const nextLabel = isLast ? '解答と解説を見る' : `${markers[page] || `問${page + 1}`}へ`;

  const onNext = () => (isLast ? handleNext() : goPage(page + 1));
  const onBack = () => (page === 1 ? handlePrevious() : goPage(page - 1));

  const prompt = sub
    ? (sub.blankHint || splitQuestionLabel(sub.label || '', markers[page - 1] ?? '').body || '').trim()
    : '';

  return (
    <section className="crq" data-chem-reading data-desktop={isDesktop ? '' : undefined} data-inline={inlineLead ? '' : undefined} aria-label="化学 読解型の問題画面">
      {isDesktop && !inlineLead && (
        <aside className="crq-mat" aria-label="問題・資料">
          <div className="crq-card crq-card-static" ref={desktopCardRef}>
            <p className="crq-head"><i>{currentQuestion.category || '問題・資料'}</i><span>本文と図表</span></p>
            <LeadText parts={parts} />
            <Visuals parts={parts} />
          </div>
        </aside>
      )}

      <div className="crq-main">
        <div className="crq-top">
          <div className="crq-tabs" role="tablist" aria-label="ページ">
            {subs.map((sq, i) => (
              <button key={sq.id} type="button" role="tab" aria-selected={page === i + 1} data-crq-tab={`q${i + 1}`} onClick={() => goPage(i + 1)}>
                {markers[i] || `問${i + 1}`}
                {hasAnswer(sq) && <span className="crq-done" aria-label="回答済み">✓</span>}
              </button>
            ))}
          </div>
          {split && (
            <button type="button" className="crq-grip" data-crq-resize aria-pressed={matBig} onClick={() => setMatBig(v => !v)}>
              <ChevronsUpDown size={14} aria-hidden="true" />
              {matBig ? '選択肢を広く' : '資料を広く'}
            </button>
          )}
        </div>

        <div className="crq-body" data-split={split ? (matBig ? 'material' : 'even') : undefined}>
          {split && (
            <>
              <div className="crq-card crq-pane" ref={splitCardRef} data-crq-material data-figfirst={figFirst ? '' : undefined}>
                <p className="crq-head"><i>{currentQuestion.category || '問題・資料'}</i><span>本文と図表</span></p>
                <LeadText parts={parts} />
                <Visuals parts={parts} />
              </div>
            </>
          )}
          {sub && (
            <div className="crq-q" key={sub.id} ref={qRef} data-marks={inStem ? '' : undefined}>
              <div className="crq-stem">
                {inlineLead && leadProse(parts) && (
                  <div className="crq-lead">
                    <LeadText parts={parts} />
                  </div>
                )}
                <p className="crq-prompt" data-crq-prompt>
                  <span className="crq-qno">{markers[page - 1] || `問${page}`}</span>
                  <span>{prompt ? formatText(prompt) : '正しいものを選べ。'}</span>
                </p>
                {inStem && (
                  <ol className="crq-opts" data-crq-opts>
                    {sub.optionTexts!.map((t, i) => (
                      <li key={i}><b>{CIRCLED[i]}</b><span>{formatText(t)}</span></li>
                    ))}
                  </ol>
                )}
              </div>
              <div className="crq-choices" data-crq-choices>{renderMultipleChoiceControl(sub, { marksOnly: inStem })}</div>
            </div>
          )}
        </div>

        <div className="crq-foot">
          {/* 押せないボタンは置かない（次へボタンを横いっぱいにする） */}
          {(page > 1 || canGoPrevious) && (
            <button type="button" className="crq-back" onClick={onBack} aria-label={page === 1 ? '前の問題へ' : '前の設問へ'}>
              <ChevronLeft size={18} aria-hidden="true" />
              {page === 1 ? '前の問題' : '戻る'}
            </button>
          )}
          <button type="button" className="crq-next" data-final={isLast ? '' : undefined} onClick={onNext} data-crq-next>
            <span>{nextLabel}</span>
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
