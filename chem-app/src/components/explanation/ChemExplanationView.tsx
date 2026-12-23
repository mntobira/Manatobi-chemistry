import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ChevronRight, Home, ListOrdered, ArrowLeft, BookOpen, CheckCircle2, ChevronUp, Circle, FileText, KeyRound, Lightbulb, Save, Target, X, XCircle, BookOpenCheck } from 'lucide-react';
import '../step-explanation.css';
import './chem-explanation.css';
import type { Chapter, Problem, SubQuestion } from '../../types/curriculum';
import { formatText } from '../../utils/textFormatter';
import { answerCardMarker, optionCircledMark, splitQuestionLabel } from '../../utils/questionDisplay';
import { isAnswerCorrect } from '../../utils/answerJudge';
import { ExplanationBody } from '../ExplanationBody';
import { LeadText, Visuals, isInlineLead, leadProse, useChemParts } from '../ChemReadingView';
import { buildExplanationSlices } from './explanationSlices';
import { isAttempted } from './helpers';
import { ReasonBox } from './ReasonBox';
import { ReviewTopNav } from './ReviewTopNav';
import type { ReviewNav } from './types';

/**
 * 化学の「解答と解説」専用画面（2026-12-18）
 * ------------------------------------------------------------
 * これまでは問題文・図の全文を上に固定し、その下に小問カード（あなたの解答／正解／解説／思考手順…）を縦に積んでいたため、
 *   ・選択肢が1画面に収まらない
 *   ・解説に要らない「図1の説明」が常に画面を占める
 * という状態だった。
 *
 * 新しい作り（1画面に1つのこと）
 *   ［問N］タブ  … 設問ごとに切り替え（✓/✗で正誤がひと目で分かる）
 *   本体        … 設問文 ＋ 選択肢①〜④それぞれに「正解／あなたの解答」と「なぜ○／×か」を直接つける（1画面に収める）
 *   解き方ボタン … 押すと下から「解き方・解説・鉄則・関連知識」が出る（普段は隠れていて画面を圧迫しない）
 *   問題・資料   … 押すと本文と図表が出る（解説に必要なときだけ見る）
 *  PC は左に問題・資料を常時表示し、右に選択肢と解き方を並べる。
 */
export interface ChemExplanationViewProps {
  question: Problem;
  chapter: Chapter;
  answers: Record<string, string>;
  /** 章の中での問題番号（1始まり） */
  qNumber: number;
  isMobile: boolean;
  isGuest?: boolean;
  scorePercentage: number;
  savingNote: boolean;
  onSaveNote: () => void;
  onBack: () => void;
  onHome?: () => void;
  onNextQuestion?: () => void;
  isLastQuestion?: boolean;
  onReturnToBattle?: () => void;
  reviewNav?: ReviewNav;
  onOpenSummaryPrint?: () => void;
  focusSubQuestionId?: string | null;
}

/** 「詳しい結果」から開いたときの下の出口。3段にせず、主ボタン1つ＋小さな2〜3個に詰める */
function CexReviewBar({ reviewNav }: { reviewNav: ReviewNav }) {
  const main = reviewNav.onNext
    ? <button type="button" className="cex-next" data-review-next onClick={reviewNav.onNext}><span>{reviewNav.nextLabel}</span><ChevronRight size={17} aria-hidden="true" /></button>
    : reviewNav.onRetryWrong
      ? <button type="button" className="cex-next" onClick={reviewNav.onRetryWrong}><Target size={16} aria-hidden="true" /><span>{reviewNav.retryLabel}</span></button>
      : null;
  return (
    <nav className="cex-exit" data-review-actions aria-label="次にすること">
      {main}
      <div className="cex-exit-sub">
        <button type="button" data-review-chapters onClick={reviewNav.onChapters}><ListOrdered size={15} aria-hidden="true" />単元選択</button>
        {reviewNav.onHome && <button type="button" data-review-home onClick={reviewNav.onHome}><Home size={15} aria-hidden="true" />ホーム</button>}
        {reviewNav.onNext && reviewNav.onRetryWrong && (
          <button type="button" data-review-retry onClick={reviewNav.onRetryWrong}><Target size={15} aria-hidden="true" />解き直し</button>
        )}
      </div>
    </nav>
  );
}

const FIT_MAX = 6;
const SEP = /[・、,，\s]+/;
const toSet = (s: unknown) => new Set(String(s ?? '').split(SEP).map((t) => t.trim()).filter(Boolean));
/** 理由の末尾に付く「（要点：…）」は選択肢ごとに繰り返さず、一覧の下に1回だけ出す */
const POINT_SUFFIX = /（要点：(?:プリントの要点：)?(.*)）\s*$/s;
const stripPoint = (why: string) => why.replace(POINT_SUFFIX, '');
const stripCorrectLead = (why: string) => why.replace(/^\s*正しい[。、，,]\s*/, '');

type Verdict = 'ok' | 'ng' | 'none';

function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="cex-sheet-wrap" role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" className="cex-sheet-scrim" aria-label="閉じる" onClick={onClose} />
      <div className="cex-sheet">
        <header className="cex-sheet-head">
          <h3>{title}</h3>
          <button type="button" className="cex-sheet-close" onClick={onClose}><X size={16} aria-hidden="true" />閉じる</button>
        </header>
        <div className="cex-sheet-body">{children}</div>
      </div>
    </div>
  );
}

export function ChemExplanationView(props: ChemExplanationViewProps) {
  const {
    question, chapter, answers, qNumber, isMobile, isGuest, scorePercentage, savingNote, onSaveNote, onBack,
    onHome, onNextQuestion, isLastQuestion, onReturnToBattle, reviewNav, onOpenSummaryPrint, focusSubQuestionId,
  } = props;
  const subs: SubQuestion[] = question.subQuestions ?? [];
  const isDesktop = !isMobile;

  const verdictOf = (sq: SubQuestion): Verdict => (!isAttempted(answers[sq.id]) ? 'none' : isAnswerCorrect(sq, answers[sq.id]) ? 'ok' : 'ng');
  const firstWrong = subs.findIndex((sq) => verdictOf(sq) === 'ng');
  const [tab, setTab] = useState(Math.max(0, firstWrong));
  const [sheet, setSheet] = useState<null | 'solve'>(null);
  // スマホ：資料はシートで覆わず、解説の上に並べて見る
  const [showMat, setShowMat] = useState(false);

  const { sliceForSq } = useMemo(() => buildExplanationSlices(question, focusSubQuestionId ?? null), [question, focusSubQuestionId]);
  const parts = useChemParts(question);
  // 図表の無い短い前置きは「問題・資料」の欄を作らず、設問の上に表示する
  const inlineLead = isInlineLead(parts);
  const hasMaterial = !inlineLead && Boolean(leadProse(parts) || parts.tables.length || parts.figs.length);

  const sq = subs[Math.min(tab, subs.length - 1)];
  const sqIndex = Math.max(0, subs.indexOf(sq));
  const marker = answerCardMarker(sq, sqIndex, question);
  const verdict = sq ? verdictOf(sq) : 'none';
  const rightSet = toSet(sq?.correctAnswer);
  const mineSet = toSet(answers[sq?.id ?? '']);
  const options = sq?.options ?? [];
  const texts = sq?.optionTexts ?? [];
  const sharedPoint = sq?.distractors?.map((d) => d.why.match(POINT_SUFFIX)?.[1]).find(Boolean);
  const prompt = sq ? (sq.blankHint || splitQuestionLabel(sq.label || '', marker).body || '').trim() : '';
  const mineMarks = options.filter((o) => mineSet.has(o.trim())).map((o) => optionCircledMark(o, options.indexOf(o)) || o).join('・');
  const rightMarks = options.filter((o) => rightSet.has(o.trim())).map((o) => optionCircledMark(o, options.indexOf(o)) || o).join('・');

  // 選択肢が1画面に収まらないときだけ、文字と余白を段階的に縮める（モバイルのみ）
  const pageRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = pageRef.current;
    if (!el || isDesktop) return undefined;
    // 資料を開いている間は文字を縮めない（下半分をスクロールして読む）
    if (showMat) { el.removeAttribute('data-fit'); return undefined; }
    const fit = () => {
      el.removeAttribute('data-fit');
      for (let lv = 0; lv <= FIT_MAX; lv++) {
        if (lv > 0) el.setAttribute('data-fit', String(lv));
        if (el.scrollHeight <= el.clientHeight + 1) return;
      }
    };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [tab, question.id, isDesktop, focusSubQuestionId, showMat]);

  const sqSlice = sq ? sliceForSq(sq).trim() : '';
  const dd = sq?.detailedExplanation;
  const steps = dd?.steps ?? [];
  const hasSolve = Boolean(sqSlice || steps.length || dd?.printRule || dd?.theme || (question.surroundingKnowledge?.length ?? 0) > 0);

  const solveContent = sq ? (
    <div className="cex-solve">
      {dd?.theme && <p className="cex-theme"><Lightbulb size={15} aria-hidden="true" /><span>{formatText(dd.theme)}</span></p>}
      {steps.length > 0 && (
        <section>
          <h4><Target size={15} aria-hidden="true" />正解までの道すじ</h4>
          <ol className="cex-steps">
            {steps.map((st, i) => (
              <li key={i}><span className="cex-step-no">{i + 1}</span><span>{formatText(st.replace(/^[①-⑩]\s*/, ''))}</span></li>
            ))}
          </ol>
        </section>
      )}
      {sqSlice && (
        <section>
          <h4><BookOpen size={15} aria-hidden="true" />解説</h4>
          <div className="cex-prose"><ExplanationBody text={sqSlice} tone="light" /></div>
        </section>
      )}
      {dd?.printRule && (
        <section className="cex-rule">
          <h4><KeyRound size={15} aria-hidden="true" />プリントの鉄則</h4>
          <p>{formatText(dd.printRule)}</p>
        </section>
      )}
      {(question.surroundingKnowledge?.length ?? 0) > 0 && (
        <details className="cex-more">
          <summary>関連知識・類似問題</summary>
          <div className="cex-more-body">
            {question.surroundingKnowledge.map((k, i) => {
              const m = k.match(/^(【.*?】)(.*)/s);
              return m
                ? <p key={i}><b>{m[1].replace(/[【】]/g, '')}</b><br />{formatText(m[2].trim())}</p>
                : <p key={i}>{formatText(k)}</p>;
            })}
          </div>
        </details>
      )}
      {!isGuest && (
        <ReasonBox chapterId={chapter.id} questionId={question.id} correct={scorePercentage === 100} qNo={qNumber} />
      )}
    </div>
  ) : null;

  const materialContent = (
    <div className="crq cex-mat-inner">
      <div className="crq-card crq-card-static">
        <p className="crq-head"><i>{question.category || '問題・資料'}</i><span>本文と図表</span></p>
        <LeadText parts={parts} />
        <Visuals parts={parts} />
      </div>
    </div>
  );

  // 次へボタン（同じ大問に未確認の設問があれば先にそちらへ）
  const hasNextSub = tab < subs.length - 1;
  const nextLabel = hasNextSub
    ? `${answerCardMarker(subs[tab + 1], tab + 1, question)}へ`
    : isLastQuestion ? '結果を見る' : '次の問題へ';
  const onNext = () => { if (hasNextSub) setTab(tab + 1); else onNextQuestion?.(); };

  const verdictLabel = verdict === 'ok' ? '正解' : verdict === 'ng' ? '不正解' : '未解答';

  return (
    <div className="cex" data-chem-explanation data-desktop={isDesktop ? '' : undefined} data-solo={isDesktop && !hasMaterial && hasSolve ? '' : undefined} role="region" aria-label="解答と解説">
      {onReturnToBattle && (
        <button type="button" onClick={onReturnToBattle} className="cex-battle">バトル結果・解説に戻る</button>
      )}
      {onHome && (
        <div className="cex-homebar">
          <button type="button" className="cex-home" data-explanation-home onClick={onHome} aria-label="ホームに戻る"><ArrowLeft size={14} aria-hidden="true" />ホーム</button>
        </div>
      )}
      {reviewNav ? (
        <ReviewTopNav reviewNav={reviewNav} />
      ) : (
        <header className="cex-head">
          {!onNextQuestion && (
            <button type="button" className="cex-icon" onClick={onBack} aria-label="単元選択に戻る"><ArrowLeft size={18} aria-hidden="true" /></button>
          )}
          <div className="cex-title">
            <b>Q{qNumber}</b>
            <span>{question.category || chapter.realTitle}</span>
          </div>
          <span className="cex-score" data-tone={scorePercentage >= 80 ? 'hi' : scorePercentage <= 40 ? 'lo' : 'mid'} aria-label={`正答率 ${scorePercentage}%`}>
            正答率 <b>{scorePercentage}%</b>
          </span>
          {onOpenSummaryPrint && (
            <button type="button" className="cex-icon" onClick={onOpenSummaryPrint} aria-label="まとめプリントを見る"><BookOpenCheck size={17} aria-hidden="true" /></button>
          )}
          <button type="button" className="cex-icon" onClick={onSaveNote} disabled={savingNote} aria-label={savingNote ? 'ノートに保存中' : 'ノートに保存'}><Save size={17} aria-hidden="true" /></button>
        </header>
      )}

      <div className="cex-layout">
        {isDesktop && hasMaterial && <aside className="cex-mat" aria-label="問題・資料">{materialContent}</aside>}

        <div className="cex-main">
          <div className="cex-tabs-row">
            {subs.length > 1 && <div className="cex-tabs" role="tablist" aria-label="設問">
              {subs.map((s, i) => {
                const v = verdictOf(s);
                return (
                  <button key={s.id} type="button" role="tab" aria-selected={i === tab} data-state={v} data-cex-tab={`q${i + 1}`} onClick={() => setTab(i)}>
                    <span>{answerCardMarker(s, i, question)}</span>
                    {v === 'ok' ? <CheckCircle2 size={15} aria-label="正解" /> : v === 'ng' ? <XCircle size={15} aria-label="不正解" /> : <Circle size={14} aria-label="未解答" />}
                  </button>
                );
              })}
            </div>}
            {!isDesktop && hasMaterial && (
              <button type="button" className="cex-mat-btn" data-cex-material aria-pressed={showMat} onClick={() => setShowMat(v => !v)}>
                <FileText size={15} aria-hidden="true" />{showMat ? '資料を閉じる' : '問題・資料'}
              </button>
            )}
          </div>

          {!isDesktop && hasMaterial && showMat && <div className="cex-matpane" aria-label="問題・資料">{materialContent}</div>}

          {sq && (
            <div className="cex-page" ref={pageRef} key={sq.id} data-verdict={verdict}>
              <div className="cex-q">
              <p className="cex-verdict" data-state={verdict}>
                {verdict === 'ok' ? <CheckCircle2 size={17} aria-hidden="true" /> : verdict === 'ng' ? <XCircle size={17} aria-hidden="true" /> : <Circle size={16} aria-hidden="true" />}
                <b>{verdictLabel}</b>
                {verdict === 'ng' && <span>あなた {mineMarks || '—'} → 正解 {rightMarks}</span>}
                {verdict === 'ok' && <span>正解 {rightMarks}</span>}
                {verdict === 'none' && <span>正解は {rightMarks}</span>}
              </p>
              {inlineLead && leadProse(parts) && (
                <div className="crq-lead">
                  <LeadText parts={parts} />
                </div>
              )}
              {prompt && <p className="cex-prompt" data-cex-prompt>{formatText(prompt)}</p>}
              <ol className="cex-choices" data-cex-choices>
                {options.map((opt, oi) => {
                  const isRight = rightSet.has(opt.trim());
                  const isMine = mineSet.has(opt.trim());
                  const tone = isRight ? 'right' : isMine ? 'wrong' : 'plain';
                  const why = sq.distractors?.find((d) => d.no === oi + 1)?.why;
                  const mark = optionCircledMark(opt, oi) || opt;
                  return (
                    <li key={opt + oi} className="cex-choice" data-tone={tone} data-mine={isMine || undefined}>
                      <span className="cex-mark" aria-label={`選択肢${mark}`}>{mark}</span>
                      <div className="cex-ctext">
                        <p className="cex-copt">
                          {(isRight || isMine) && (
                            <em className="cex-chip" data-tone={tone}>{isRight && isMine ? 'あなた・正解' : isRight ? '正解' : 'あなた'}</em>
                          )}
                          {formatText(texts[oi] ?? opt)}
                        </p>
                        {why && (
                          <p className="cex-why">
                            <i aria-hidden="true">{isRight ? '○' : '×'}</i>
                            <span>{formatText(isRight ? stripCorrectLead(stripPoint(why)) : stripPoint(why))}</span>
                          </p>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
              {sharedPoint && <p className="cex-point"><b>要点</b><span>{formatText(sharedPoint)}</span></p>}
              </div>
              {isDesktop && hasSolve && solveContent}
            </div>
          )}

          {(() => {
            const solveBtn = !isDesktop && hasSolve ? (
              <button type="button" className="cex-solve-btn" data-cex-solve onClick={() => setSheet('solve')}>
                <Lightbulb size={16} aria-hidden="true" />
                <span>解き方・解説</span>
                <ChevronUp size={16} aria-hidden="true" />
              </button>
            ) : null;
            const nextBtn = !reviewNav && onNextQuestion ? (
              <button type="button" className="cex-next" data-cex-next data-final={!hasNextSub ? '' : undefined} onClick={onNext}>
                <span>{nextLabel}</span>
                <ChevronRight size={17} aria-hidden="true" />
              </button>
            ) : null;
            if (!solveBtn && !nextBtn) return null;
            return <footer className="cex-foot" data-two={solveBtn && nextBtn ? '' : undefined}>{solveBtn}{nextBtn}</footer>;
          })()}
        </div>
      </div>

      {reviewNav && <CexReviewBar reviewNav={reviewNav} />}

      {sheet === 'solve' && <Sheet title={`${marker}の解き方`} onClose={() => setSheet(null)}>{solveContent}</Sheet>}
    </div>
  );
}
