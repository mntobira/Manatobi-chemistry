import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import './chem-reading.css';
import type { Problem, SubQuestion } from '../types/curriculum';
import { formatText } from '../utils/textFormatter';
import { answerCardMarker, splitQuestionLabel } from '../utils/questionDisplay';
import { ChemFitFigure, MarkableChemTable, parseChemLead, type ChemStructuredTable } from './ChemMaterialDeck';
import { FigureCarousel } from './ListeningMaterials';

/**
 * 化学・読解型UI（スマホ）
 * ------------------------------------------------------------
 * マナトビリスニングの「英文解釈」（ReadingQuiz）と同じ作法で、
 * 文章・図・選択肢が多い問題を「1画面に1つのこと」で見せる。
 *
 *   ［問題・資料］ … 本文と図・表を、大きい文字のまま同時に読む（スクロールで全部見える）
 *   ［問1］［問2］… 設問文と選択肢だけを大きく見る。必要なら「問題・資料を見る」でその場に重ねて確認
 *   フッター       … 「問1へ ›」→「問2へ ›」→「解答と解説を見る ›」
 *
 * 解答の状態・採点・次へ／前へは Quiz.tsx のものをそのまま使う（解説の流れは従来どおり）。
 * 文章が短い問題は従来の「資料デッキ＋選択肢」のままにする（chemistry/presentationMode.ts が判定）。
 */
export interface ChemReadingViewProps {
  currentQuestion: Problem;
  answers: Record<string, string | string[]>;
  renderMultipleChoiceControl: (sq: SubQuestion) => React.ReactNode;
  canGoPrevious: boolean;
  handlePrevious: () => void;
  handleNext: () => void;
  /** 従来の「資料デッキ＋選択肢」表示へ切り替える */
  onUseDeck: () => void;
}

const FORMULA_MASSES = '頻出式量：H₂O=18 / CO₂=44 / NH₃=17 / NaOH=40 / H₂SO₄=98 / CaCO₃=100 / AgCl=143.5 / BaSO₄=233 / CuSO₄·5H₂O=250';

function ChemMaterials({ problem }: { problem: Problem }) {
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
  return (
    <>
      <p className="crq-text" data-crq-text>{formatText(lead.proseText)}</p>
      {tables.map((t, i) => (
        <div className="crq-block" key={`t${i}`}>
          <MarkableChemTable caption={t.caption} headers={t.headers} rows={t.rows} large />
        </div>
      ))}
      {figs.length > 0 && (
        <div className="crq-block" data-crq-figs>
          <p className="crq-label">図・グラフ{figs.length > 1 ? `（${figs.length}枚・左右で切替）` : '（タップで○×・拡大可）'}</p>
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

export function ChemReadingView({
  currentQuestion,
  answers,
  renderMultipleChoiceControl,
  canGoPrevious,
  handlePrevious,
  handleNext,
  onUseDeck,
}: ChemReadingViewProps) {
  const subs = currentQuestion.subQuestions ?? [];
  // 0 = 問題・資料 ／ 1..n = 問1..問n
  const [page, setPage] = useState(0);
  const [peek, setPeek] = useState(false);
  const [memo, setMemo] = useState('');
  useEffect(() => {
    setPage(0);
    setPeek(false);
    setMemo('');
  }, [currentQuestion.id]);

  const markers = subs.map((sq, i) => answerCardMarker(sq, i, currentQuestion));
  const sub = page > 0 ? subs[page - 1] : undefined;
  const hasAnswer = (sq: SubQuestion) => {
    const a = answers[sq.id];
    return Array.isArray(a) ? a.length > 0 : Boolean(a);
  };

  const goPage = (n: number) => {
    setPage(Math.max(0, Math.min(subs.length, n)));
    setPeek(false);
  };
  const isLast = page >= subs.length;
  const nextLabel = page === 0
    ? `${markers[0] || '問1'}へ`
    : isLast ? '解答と解説を見る' : `${markers[page] || `問${page + 1}`}へ`;

  const onNext = () => (page > 0 && isLast ? handleNext() : goPage(page + 1));
  const onBack = () => (page === 0 ? handlePrevious() : goPage(page - 1));

  const prompt = sub
    ? (sub.blankHint || splitQuestionLabel(sub.label || '', markers[page - 1] ?? '').body || '').trim()
    : '';

  return (
    <section className="crq" data-chem-reading aria-label="化学 読解型の問題画面">
      <div className="crq-top">
        <div className="crq-tabs" role="tablist" aria-label="ページ">
          <button type="button" role="tab" aria-selected={page === 0} data-crq-tab="material" onClick={() => goPage(0)}>
            問題・資料
          </button>
          {subs.map((sq, i) => (
            <button key={sq.id} type="button" role="tab" aria-selected={page === i + 1} data-crq-tab={`q${i + 1}`} onClick={() => goPage(i + 1)}>
              {markers[i] || `問${i + 1}`}
              {hasAnswer(sq) && <span className="crq-done" aria-label="回答済み">✓</span>}
            </button>
          ))}
        </div>
        <button type="button" className="crq-switch" onClick={onUseDeck} aria-label="従来の資料デッキ表示に切り替える">
          従来表示
        </button>
      </div>

      <div className="crq-body" data-crq-page={page === 0 ? 'material' : 'question'}>
        {page === 0 ? (
          <div className="crq-card">
            <p className="crq-head"><i>{currentQuestion.category || '問題・資料'}</i><span>本文と図表を見ながら読もう</span></p>
            <ChemMaterials problem={currentQuestion} />
          </div>
        ) : sub ? (
          <div className="crq-q" key={sub.id}>
            <p className="crq-prompt" data-crq-prompt>
              <span className="crq-qno">{markers[page - 1] || `問${page}`}</span>
              <span>{prompt ? formatText(prompt) : '正しいものを選べ。'}</span>
            </p>
            <button type="button" className="crq-peek-btn" aria-expanded={peek} onClick={() => setPeek(v => !v)}>
              {peek ? '問題・資料を閉じる ▲' : '問題・資料を見る ▼'}
            </button>
            {peek && (
              <div className="crq-peek" data-crq-peek>
                <ChemMaterials problem={currentQuestion} />
              </div>
            )}
            <div className="crq-choices" data-crq-choices>{renderMultipleChoiceControl(sub)}</div>
            <details className="crq-memo">
              <summary>計算メモ・式量{memo.trim() ? ' ●' : ''}</summary>
              <p>{FORMULA_MASSES}</p>
              <textarea value={memo} onChange={e => setMemo(e.target.value)} placeholder="モル比・連立式・構造候補などをメモ" />
            </details>
          </div>
        ) : null}
      </div>

      <div className="crq-foot">
        <button type="button" className="crq-back" onClick={onBack} disabled={page === 0 && !canGoPrevious} aria-label={page === 0 ? '前の問題へ' : '前のページへ'}>
          <ChevronLeft size={18} aria-hidden="true" />
          {page === 0 ? '前の問題' : '戻る'}
        </button>
        <button type="button" className="crq-next" data-final={page > 0 && isLast ? '' : undefined} onClick={onNext} data-crq-next>
          <span>{nextLabel}</span>
          <ChevronRight size={18} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
