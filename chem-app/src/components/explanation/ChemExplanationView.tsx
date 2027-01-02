import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { QuestionKindBadge } from '../QuestionKindBadge';
import { ArrowLeft, BookOpenCheck, CheckCircle2, ChevronRight, Circle, FileText, Home, Lightbulb, Save, Target, X, XCircle } from 'lucide-react';
import '../step-explanation.css';
import './chem-explanation.css';
import type { Chapter, Problem, SubQuestion } from '../../types/curriculum';
import { formatText } from '../../utils/textFormatter';
import { answerCardMarker, optionCircledMark, splitQuestionLabel } from '../../utils/questionDisplay';
import { isAnswerCorrect } from '../../utils/answerJudge';
import { ExplanationBody } from '../ExplanationBody';
import { OptionBody, PromptText, RankChains, breakSentences } from '../ChemText';
import { breakSlashes, splitOption, textWidth } from '../chemOptionLayout';
import { LeadText, Visuals, leadProse, useChemParts } from '../ChemReadingView';
import { optionSplits, overflows, resetFit, zoomToFit } from '../chemFit';
import { askExcerpt, conditionExcerpt, emphasize, isNegativeAsk, isShortChoice, keyRest, optionDiff, parseWhy, shortAsk, stripEcho, type Why, type WhyPart } from './chemExplain';
import { buildExplanationSlices } from './explanationSlices';
import { isAttempted } from './helpers';
import { PrintExcerpt, excerptQuery } from './PrintExcerpt';
import { ReasonBox } from './ReasonBox';
import { solutionBlocks } from './SolutionSteps';
import { SOLUTION_FRAMES, UNIT_FRAMES } from '../../chemistry/solutionFrames';
import { DiagramView } from './DiagramView';
import { essentialSteps } from './essentialSteps';
import { ExamHistory } from './ExamHistory';
import { diagramOf } from './explainDiagram';
import { pickFigure } from './solveFig';
import { Figure } from '../summary/figures/registry';
import { DEFAULT_ENV, EnvContext } from '../summary/summaryEnv';
import { getSummaryPrintUnits } from '../../chemistry/summaryPrintMap';
import { ReviewTopNav } from './ReviewTopNav';
import type { ReviewNav } from './types';

/**
 * 化学の「解答と解説」画面（2026-12-27 作り直し）
 *  ・選択肢ごとに「〇 正解／× 不正解」と、正しい理由・どこが違うかを直接書く（太字・下線つき）
 *  ・長い条件は、表示中の選択肢に関係する部分だけを抜き出して載せる（全文はボタン）
 *  ・1画面に収める。入らなければ ①②｜③④ のタブに分け、細かい補足はボタンの中へ
 *  ・解説・プリント・共通テスト出題は「解説」ボタンで開く
 *  ・左上の ← で演習をいったん終える（続きから再開できる）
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
  /** 左上の ←（問題画面の ← と同じ行き先） */
  onExit?: () => void;
  onNextQuestion?: () => void;
  isLastQuestion?: boolean;
  onReturnToBattle?: () => void;
  reviewNav?: ReviewNav;
  onOpenSummaryPrint?: () => void;
  focusSubQuestionId?: string | null;
}

const SEP = /[・、,，\s]+/;
/** 式どうしの「→」は反応の矢印と紛らわしいので、誤・正の2行にする */
const FORMULA = /\$|→|⟶|\\ce\{|rightarrow/;
const toSet = (v: unknown) => new Set(String(v ?? '').split(SEP).map((t) => t.trim()).filter(Boolean));

type Verdict = 'ok' | 'ng' | 'none';
interface Layout { split: number[]; level: number }

/**
 * 試す順：全部1画面 → ①②｜③④（違う所だけ・補足はボタンへ・条件の抜粋を短く）
 *   → さらに詰める（問いは1行・番号と文を続ける・長い選択肢文は先頭の数行）→ どうしても入らないときだけ1つずつ
 */
function layouts(n: number): Layout[] {
  const loose = [0, 1, 2, 3, 4];
  const dense = [5, 6, 7, 8];
  const splits = n > 1 ? optionSplits(n, 3) : [];
  const out: Layout[] = [{ split: [n], level: 0 }];
  for (const levels of [loose, dense]) {
    for (const size of [2, 3]) {
      const same = splits.filter((x) => x.length === size).slice(0, levels === dense || n >= 6 ? 1 : 2);
      for (const level of levels) for (const split of same) out.push({ split, level });
    }
  }
  for (const level of [...loose, ...dense]) out.push({ split: n > 1 ? Array<number>(n).fill(1) : [n], level });
  return out;
}

/** PCの左の資料：文字を小さくする前に、図を低くする → 列を広げる。それでも入らないときだけ縮める */
function fitMaterial(box: HTMLElement) {
  const layout = box.closest<HTMLElement>('.cex-layout');
  layout?.removeAttribute('data-wide');
  resetFit(box);
  box.style.removeProperty('--fig-h');
  const steps = [
    () => box.style.setProperty('--fig-h', 'max(220px, 31vh)'),
    () => layout?.setAttribute('data-wide', ''),
    () => box.style.setProperty('--fig-h', 'max(180px, 23vh)'),
  ];
  for (const step of steps) {
    if (!overflows(box)) return;
    step();
  }
  if (overflows(box)) zoomToFit(box);
}

function useViewport() {
  const read = () => `${window.innerWidth}x${window.innerHeight}`;
  const [size, setSize] = useState(read);
  useEffect(() => {
    const on = () => setSize(read());
    window.addEventListener('resize', on);
    void document.fonts?.ready.then(() => setSize(`${read()}f`));
    return () => window.removeEventListener('resize', on);
  }, []);
  return { size, wide: window.innerWidth >= 900 };
}

function Sheet({ title, onClose, children, tall }: { title: string; onClose: () => void; children: React.ReactNode; tall?: boolean }) {
  return (
    <div className="cex-sheet-wrap" role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" className="cex-sheet-scrim" aria-label="閉じる" onClick={onClose} />
      <div className="cex-sheet" data-tall={tall || undefined}>
        <header className="cex-sheet-head">
          <h3>{title}</h3>
          <button type="button" className="cex-sheet-close" onClick={onClose}><X size={16} aria-hidden="true" />閉じる</button>
        </header>
        {children}
      </div>
    </div>
  );
}

/** 中身が長いシートは、項目をタブにして1つずつ見せる */
type SheetTab = { id: string; label: string; node: React.ReactNode | ((go: (id: string) => void) => React.ReactNode) };
function SheetTabs({ tabs }: { tabs: SheetTab[] }) {
  const [current, setCurrent] = useState(0);
  const go = (id: string) => setCurrent(Math.max(0, tabs.findIndex((t) => t.id === id)));
  const node = tabs[current]?.node;
  return (
    <>
      {tabs.length > 1 && (
        <div className="cex-seg" role="tablist">
          {tabs.map((t, i) => (
            <button key={t.id} type="button" role="tab" aria-selected={i === current} data-cex-sheettab={t.id} onClick={() => setCurrent(i)}>{t.label}</button>
          ))}
        </div>
      )}
      <div className="cex-sheet-body" key={tabs[current]?.id}>{typeof node === 'function' ? node(go) : node}</div>
    </>
  );
}

function WhyLines({ units, truthy, label, underline }: { units: WhyPart[]; truthy: boolean; label?: string; underline: boolean }) {
  return (
    <>
      {units.map((u, i) => (
        <p key={i} className="cex-why">
          {i === 0 && label && <b className="cex-why-h">{label}</b>}
          {u.head && <b className="cex-part">{formatText(u.head)}：</b>}
          {formatText(emphasize(breakSlashes(u.text), truthy, underline && i === 0))}
        </p>
      ))}
    </>
  );
}

export function ChemExplanationView(props: ChemExplanationViewProps) {
  const {
    question, chapter, answers, qNumber, isGuest, scorePercentage, savingNote, onSaveNote, onBack,
    onExit, onNextQuestion, isLastQuestion, onReturnToBattle, reviewNav, onOpenSummaryPrint, focusSubQuestionId,
  } = props;
  const subs: SubQuestion[] = question.subQuestions ?? [];
  const { size, wide } = useViewport();

  const verdictOf = (sq: SubQuestion): Verdict => (!isAttempted(answers[sq.id]) ? 'none' : isAnswerCorrect(sq, answers[sq.id]) ? 'ok' : 'ng');
  const firstWrong = subs.findIndex((sq) => verdictOf(sq) === 'ng');
  const [tab, setTab] = useState(() => Math.max(0, focusSubQuestionId ? subs.findIndex((s) => s.id === focusSubQuestionId) : firstWrong));
  const [sheet, setSheet] = useState<null | { kind: 'more' } | { kind: 'unit' } | { kind: 'material' } | { kind: 'option'; index: number }>(null);

  const { sliceForSq } = useMemo(() => buildExplanationSlices(question, focusSubQuestionId ?? null), [question, focusSubQuestionId]);
  const parts = useChemParts(question);
  const lead = leadProse(parts);
  const hasVisuals = Boolean(parts.tables.length || parts.figs.length);
  // PC は図表を左に出したままにする（本文も左に置く）
  const aside = wide && hasVisuals;

  const sq = subs[Math.min(tab, subs.length - 1)];
  const sqIndex = Math.max(0, subs.indexOf(sq!));
  const marker = sq ? answerCardMarker(sq, sqIndex, question) : '';
  const verdict = sq ? verdictOf(sq) : 'none';
  const rightSet = toSet(sq?.correctAnswer);
  const mineSet = toSet(answers[sq?.id ?? '']);
  const options = sq?.options ?? [];
  const texts = options.map((o, i) => sq?.optionTexts?.[i] ?? o);
  const marks = options.map((o, i) => optionCircledMark(o, i) || o);
  const whys: Why[] = options.map((_, i) => parseWhy(stripEcho(sq?.distractors?.find((d) => d.no === i + 1)?.why ?? '', texts[i]!)));
  const rights = options.map((o) => rightSet.has(o.trim()));
  const mine = options.map((o) => mineSet.has(o.trim()));
  const negative = isNegativeAsk(sq?.label ?? '');
  const answerIndex = rights.filter(Boolean).length === 1 ? rights.indexOf(true) : -1;
  const prompt = sq ? (sq.blankHint || splitQuestionLabel(sq.label || '', marker).body || '').trim() : '';
  const ask = shortAsk(prompt);
  const pick = (flags: boolean[]) => marks.filter((_, i) => flags[i]).join('・');

  const matRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const box = matRef.current;
    if (!box) return;
    const run = () => fitMaterial(box);
    run();
    box.addEventListener('load', run, true);
    return () => box.removeEventListener('load', run, true);
  }, [size, aside, question.id]);

  /* ---------- 1画面に収まる分け方を実測で決める ---------- */
  const list = useMemo(() => layouts(options.length), [options.length]);
  const fitKey = `${sq?.id}|${size}`;
  const [fit, setFit] = useState({ key: fitKey, at: 0 });
  if (fit.key !== fitKey) setFit({ key: fitKey, at: 0 });
  const layout = list[Math.min(fit.at, list.length - 1)]!;
  const groups: number[][] = [];
  layout.split.reduce((from, count) => {
    groups.push(Array.from({ length: count }, (_, k) => from + k));
    return from + count;
  }, 0);
  const pagesRef = useRef<HTMLDivElement>(null);
  const lastResort = fit.at >= list.length - 1;
  useLayoutEffect(() => {
    const root = pagesRef.current;
    if (!root || fit.key !== fitKey || lastResort) return;
    const over = Array.from(root.querySelectorAll(':scope > [data-opts]')).some((el) => el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1);
    if (over) setFit((f) => ({ ...f, at: f.at + 1 }));
  }, [fit.at, fit.key, fitKey, lastResort]);

  const level = layout.level;
  const dense = level >= 5;
  const condLimit = (wide ? [260, 210, 160, 90, 0] : [92, 80, 56, 32, 0])[Math.min(level, 4)]!;
  const askLimit = (wide ? [320, 260, 200, 150, 120] : [110, 96, 72, 56, 44])[Math.min(level, 4)]!;

  const sqSlice = sq ? sliceForSq(sq).trim() : '';
  const dd = sq?.detailedExplanation;
  const steps = dd?.steps ?? [];
  const points = [...new Set(whys.map((w) => w.point).filter(Boolean) as string[])];

  const hasPrint = getSummaryPrintUnits(chapter.id).length > 0;
  // 解き方の図：急所（プリントの要点）。要点の無い小問は、正解の理由を急所にする
  const rightIndexes = rights.flatMap((r, i) => (r ? [i] : []));
  const keyText = (i: number) => keyRest(whys[i]!.parts).key.map((u) => (u.head ? `${u.head}：${u.text}` : u.text)).join('');
  const essentials = [...new Set([dd?.authoredRule, ...whys.map((w) => w.rule), ...points].filter(Boolean) as string[])];
  const reasons = rightIndexes.slice(0, 2).map(keyText).filter(Boolean);
  const core = essentials.length ? essentials : reasons;
  const flowSteps = essentialSteps(steps, [...core, ...reasons]);
  /* ---------- 解説ページ（方針 → ①②③ → 答え）。選択肢の吟味より先に出す ---------- */
  const frame = sq ? SOLUTION_FRAMES[sq.id] : undefined;
  const unitFrame = UNIT_FRAMES[chapter.id];
  // 手順の控え（短い解説の末尾に自動で付くもの）は、番号の手順と重なるので除く
  const prose = frame ? '' : sqSlice.split('【解き方の流れ】')[0]!.trim();
  const figure = !frame && sq ? pickFigure(`${dd?.theme ?? ''} ${prompt}`, question.title ?? '', chapter.id) : null;
  const paragraphs = prose ? breakSentences(breakSlashes(prose)).split(/\n+/).reduce<string[]>((out, line) => {
    // $$…$$ の途中では切らない
    const last = out[out.length - 1];
    if (last !== undefined && (last.split('$').length - 1) % 2) out[out.length - 1] = `${last}\n${line}`;
    else if (line.trim()) out.push(line);
    return out;
  }, []) : [];
  const answerNode = rightIndexes.length ? rightIndexes.map((i) => (
    <div className="sm-answer" key={i}><b>{marks[i]}</b><span><OptionBody text={texts[i]!} /></span></div>
  )) : null;
  const exBlocks: React.ReactNode[] = !sq ? [] : [
    <div className="cex-context">
      <p className="cex-ask" data-cex-prompt>
        <i>問い</i><QuestionKindBadge kind={sq.kind} /><PromptText text={ask || prompt} />
        <button type="button" data-cex-material onClick={() => setSheet({ kind: 'material' })}><FileText size={13} aria-hidden="true" />{hasVisuals ? '図表・全文' : '全文'}</button>
      </p>
    </div>,
    ...(unitFrame ? [<button type="button" className="sol-unit" data-cex-unit onClick={() => setSheet({ kind: 'unit' })}>この単元の解き方の型</button>] : []),
    ...solutionBlocks({ frame, rules: core, steps: flowSteps, answer: answerNode }),
    ...(figure ? [
      <section className="sol-fig">
        <p className="sol-figtag"><FileText size={14} aria-hidden="true" />図で確認（まとめプリント）</p>
        <EnvContext.Provider value={{ ...DEFAULT_ENV, kf: 1.25 }}><Figure id={figure} /></EnvContext.Provider>
      </section>,
    ] : []),
    ...(paragraphs.length ? [
      <p className="sol-block">くわしい説明</p>,
      <DiagramView blocks={diagramOf(prose)} />,
      <RankChains text={[...steps, prose].join('\n')} />,
      ...paragraphs.map((t) => <div className="cex-prose"><ExplanationBody text={t} tone="light" /></div>),
    ] : []),
    ...(isGuest ? [] : [<ReasonBox chapterId={chapter.id} questionId={question.id} correct={scorePercentage === 100} qNo={qNumber} />]),
  ];

  const measureRef = useRef<HTMLDivElement>(null);
  const [split, setSplit] = useState<{ key: string; pages: number[][] }>({ key: '', pages: [] });
  useLayoutEffect(() => {
    const box = measureRef.current;
    const root = pagesRef.current;
    if (!box || !root) return;
    const run = () => {
      const room = root.clientHeight;
      const pages: number[][] = [];
      let used = 0;
      Array.from(box.children).forEach((el, i) => {
        const h = (el as HTMLElement).offsetHeight;
        if (!h) return;
        if (!pages.length || used + 7 + h > room) { pages.push([i]); used = h; }
        else { pages[pages.length - 1]!.push(i); used += 7 + h; }
      });
      // 見出しだけがページの最後に残らないようにする
      for (let k = 0; k < pages.length - 1; k++) {
        const last = pages[k]![pages[k]!.length - 1]!;
        if (pages[k]!.length > 1 && box.children[last]!.classList.contains('sol-block')) pages[k + 1]!.unshift(pages[k]!.pop()!);
      }
      setSplit((s) => (s.key === fitKey && JSON.stringify(s.pages) === JSON.stringify(pages) ? s : { key: fitKey, pages }));
    };
    run();
    const watch = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(run);
    watch?.observe(root);
    Array.from(box.children).forEach((el) => watch?.observe(el));
    return () => watch?.disconnect();
  }, [fitKey, exBlocks.length]);
  const exPages = split.key === fitKey && split.pages.length ? split.pages : [exBlocks.map((_, i) => i)];
  const total = exPages.length + groups.length;
  const [view, setView] = useState({ key: sq?.id, page: 0 });
  if (view.key !== sq?.id) setView({ key: sq?.id, page: 0 });
  const page = Math.min(view.key === sq?.id ? view.page : 0, total - 1);
  const setPage = (p: number) => setView({ key: sq?.id, page: p });

  const moreTabs: SheetTab[] = sq ? [
    ...(hasPrint ? [{
      id: 'print', label: 'プリント', node: (
        <div className="cex-solve">
          <PrintExcerpt chapterId={chapter.id} query={excerptQuery(sq)} onOpenFull={onOpenSummaryPrint}
            empty={<p className="cex-know">この小問にぴったりの箇所は見つかりませんでした。{onOpenSummaryPrint && <button type="button" className="cex-item-more" onClick={onOpenSummaryPrint}>プリント全体を見る</button>}</p>} />
        </div>
      ),
    }] : []),
    {
      id: 'know', label: '共テ出題', node: <ExamHistory key={question.id} chapterId={chapter.id} problemId={question.id} wide={wide} />,
    },
  ] : [];

  const material = (
    <div className="crq cex-mat-inner">
      <div className="crq-card crq-card-static">
        <LeadText parts={parts} />
        <Visuals parts={parts} onScreen />
      </div>
    </div>
  );

  // 理由の行：組合せは、項目ごとに整理した説明を使う（正しい値は「正しくは」の行で示す）
  const diffOf = (i: number) => (!rights[i] && !negative && answerIndex >= 0 ? optionDiff(texts[i]!, texts[answerIndex]!) : null);
  const reasonsOf = (i: number) => (diffOf(i) && whys[i]!.swaps) || whys[i]!.parts;

  const renderOption = (i: number) => {
    const right = rights[i]!;
    const truthy = negative ? !right : right;
    const why = whys[i]!;
    const diff = diffOf(i);
    const { key, rest } = keyRest(reasonsOf(i));
    const diffShort = Boolean(diff && diff.reduce((n, d) => n + textWidth(d.mine) + textWidth(d.right), 0) <= 56);
    // 入らないときは、組合せは「違う項目だけ」にする（全文は「くわしく」）
    const compact = Boolean(level > 0 && diff && diff.length < splitOption(texts[i]!).length);
    const showRest = level === 0;
    const label = truthy ? '正しい理由' : negative ? '誤っている点' : '違う点';
    // 項目が全部違って長いときは、色だけ付けて正しい内容は「くわしく」に回す
    const hideRows = Boolean(level >= 2 && diff && !compact && !diffShort);
    const allRows = diff && !hideRows && (compact || diffShort || why.swaps) ? diff : null;
    // いちばん詰める段：違う項目と理由は先頭の1つだけ（残りは「くわしく」）
    const rows = allRows && level >= 8 ? allRows.slice(0, 1) : allRows;
    return (
      <li key={i} className="cex-item" data-right={right || undefined} data-mine={mine[i] || undefined}>
        <p className="cex-ihead">
          <span className="cex-mark" aria-label={`選択肢${marks[i]}`}>{marks[i]}</span>
          <strong className="cex-judge">{right ? '〇 正解' : '× 不正解'}</strong>
          {mine[i] && <em className="cex-chip">あなたの解答</em>}
          {negative && <span className="cex-truth">{right ? 'この文が誤り' : 'この文は正しい'}</span>}
          {(compact || hideRows || level >= 6 || (!showRest && rest.length > 0)) && (
            <button type="button" className="cex-item-more" data-cex-option={i + 1} onClick={() => setSheet({ kind: 'option', index: i })}>くわしく</button>
          )}
        </p>
        {!compact && <p className="cex-copt"><OptionBody text={texts[i]!} differs={diff?.map((d) => d.index)} /></p>}
        <div className="cex-whybox" data-compact={compact || undefined}>
          {rows?.map((d) => (
            compact || diffShort
              ? FORMULA.test(d.mine + d.right)
                ? (
                  <React.Fragment key={d.index}>
                    <p className="cex-diff">{d.label && <b>{formatText(d.label)}</b>}<em>誤</em><s>{formatText(d.mine)}</s></p>
                    <p className="cex-diff">{d.label && <b>{formatText(d.label)}</b>}<em data-right>正</em><strong>{formatText(d.right)}</strong></p>
                  </React.Fragment>
                )
                : (
                  <p key={d.index} className="cex-diff">
                    {d.label && <b>{formatText(d.label)}</b>}<s>{formatText(d.mine)}</s><i aria-label="正しくは">→</i><strong>{formatText(d.right)}</strong>
                  </p>
                )
              : <p key={d.index} className="cex-diff">{d.label && <b>{formatText(d.label)}</b>}<i>正しくは</i><strong>{formatText(d.right)}</strong></p>
          ))}
          {hideRows && <p className="cex-same">色の付いた項目が違う（正しくは {pick(rights)}）</p>}
          {compact && rows?.length === allRows?.length && <p className="cex-same">ほかの項目は正解と同じ</p>}
          {allRows && rows && allRows.length > rows.length && <p className="cex-same">違う項目はほかにもあります（くわしく）</p>}
          <WhyLines units={showRest ? [...key, ...rest] : level >= 8 ? key.slice(0, 1) : key} truthy={truthy} label={label} underline />
          {!right && !negative && !diff && answerIndex >= 0 && isShortChoice(texts[answerIndex]!) && (
            <p className="cex-ans">正しくは <strong>{marks[answerIndex]} {formatText(texts[answerIndex]!)}</strong></p>
          )}
        </div>
      </li>
    );
  };

  const renderContext = (group: number[]) => {
    // 詰めるとき：問いは1行にして、条件は「全文」の中で読む
    if (dense) {
      return (
        <div className="cex-context">
          <p className="cex-ask cex-ask-mini" data-cex-prompt>
            <i>問い</i><QuestionKindBadge kind={sq?.kind} /><span>{formatText(askExcerpt(ask.split('\n')[0] ?? '', wide ? 90 : 30).text)}</span>
            <button type="button" data-cex-material onClick={() => setSheet({ kind: 'material' })}><FileText size={13} aria-hidden="true" />全文</button>
          </p>
        </div>
      );
    }
    const about = group.map((i) => `${texts[i]} ${whys[i]!.parts.map((p) => p.text).join('')}`).join(' ');
    const askCut = askExcerpt(ask, askLimit);
    const leadCut = !aside && lead && condLimit ? conditionExcerpt(lead, about, condLimit) : null;
    const full = !aside && (hasVisuals || (lead && (!leadCut || leadCut.cut)));
    const fullBtn = (full || askCut.cut) && (
      <button type="button" data-cex-material onClick={() => setSheet({ kind: 'material' })}>
        <FileText size={13} aria-hidden="true" />{full && hasVisuals ? '図表・全文' : '全文'}
      </button>
    );
    return (
      <div className="cex-context">
        {ask && (
          <p className="cex-ask" data-cex-prompt>
            <i>問い</i><QuestionKindBadge kind={sq?.kind} /><PromptText text={askCut.text} />
            {!leadCut && fullBtn}
          </p>
        )}
        {(leadCut || (!ask && full)) && (
          <p className="cex-cond" data-cex-cond>
            <i>条件</i>
            {leadCut && <span>{formatText(leadCut.text)}</span>}
            {fullBtn}
          </p>
        )}
      </div>
    );
  };

  // 次へ：解説 → 選択肢の吟味 → 同じ大問の次の問 → 次の問題
  const hasNextPage = page < total - 1;
  const hasNextSub = tab < subs.length - 1;
  const groupMarks = (k: number) => groups[k]!.map((i) => marks[i]).join('');
  const nextLabel = hasNextPage
    ? page + 1 < exPages.length ? '解説のつづきへ' : page + 1 === exPages.length ? '選択肢の吟味へ' : `${groupMarks(page + 1 - exPages.length)}の吟味へ`
    : hasNextSub ? `${answerCardMarker(subs[tab + 1]!, tab + 1, question)}の解説へ` : isLastQuestion ? '結果を見る' : '次の問題へ';
  const onNext = () => {
    if (hasNextPage) setPage(page + 1);
    else if (hasNextSub) setTab(tab + 1);
    else onNextQuestion?.();
  };

  const moreBtn = sq ? (
    <button type="button" className="cex-solve-btn" data-cex-solve onClick={() => setSheet({ kind: 'more' })}>
      <Lightbulb size={16} aria-hidden="true" /><span>プリント・出題</span>
    </button>
  ) : null;

  return (
    <div className="cex" data-chem-explanation role="region" aria-label="解答と解説">
      {onReturnToBattle && (
        <button type="button" onClick={onReturnToBattle} className="cex-battle">バトル結果・解説に戻る</button>
      )}
      <header className="cex-head">
        <button type="button" className="cex-back" data-explanation-home onClick={onExit ?? onBack} aria-label="単元選択に戻る"><ArrowLeft size={20} aria-hidden="true" /></button>
        {reviewNav ? (
          <div className="cex-head-nav"><ReviewTopNav reviewNav={reviewNav} /></div>
        ) : (
          <>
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
          </>
        )}
      </header>

      <div className="cex-layout" data-aside={aside || undefined}>
        {aside && <aside className="cex-mat" aria-label="問題・資料"><div className="cex-mat-fit" ref={matRef} key={question.id}>{material}</div></aside>}

        <div className="cex-main">
          {subs.length > 1 && (
            <div className="cex-tabs" role="tablist" aria-label="設問">
              {subs.map((s, i) => {
                const v = verdictOf(s);
                return (
                  <button key={s.id} type="button" role="tab" aria-selected={i === tab} data-state={v} data-cex-tab={`q${i + 1}`} onClick={() => setTab(i)}>
                    <span>{answerCardMarker(s, i, question)}</span>
                    {v === 'ok' ? <CheckCircle2 size={15} aria-label="正解" /> : v === 'ng' ? <XCircle size={15} aria-label="不正解" /> : <Circle size={14} aria-label="未解答" />}
                  </button>
                );
              })}
            </div>
          )}

          {sq && (
            <>
              {!dense && <p className="cex-verdict" data-state={verdict}>
                <b>{verdict === 'ok' ? '〇 正解' : verdict === 'ng' ? '× 不正解' : '未解答'}</b>
                {verdict !== 'none' && <span>あなた <strong>{pick(mine) || '—'}</strong></span>}
                <span>正解 <strong>{pick(rights)}</strong></span>
              </p>}
              <div className="cex-seg" role="tablist" aria-label="解説と選択肢の吟味" data-many={total > 3 || undefined}>
                {exPages.map((_, k) => (
                  <button key={`ex${k}`} type="button" role="tab" aria-selected={k === page} data-cex-go={k} data-cex-ex onClick={() => setPage(k)}>
                    解説{exPages.length > 1 ? k + 1 : ''}
                  </button>
                ))}
                {groups.map((g, k) => (
                  <button key={k} type="button" role="tab" aria-selected={exPages.length + k === page} data-cex-go={exPages.length + k} data-has-right={g.some((i) => rights[i]) || undefined} onClick={() => setPage(exPages.length + k)}>
                    {groupMarks(k)}
                    {g.some((i) => rights[i]) && <em aria-label="正解">{total > 3 ? '〇' : '正解'}</em>}
                    {total <= 3 && !g.some((i) => rights[i]) && g.some((i) => mine[i]) && <em data-mine>あなた</em>}
                  </button>
                ))}
              </div>
              <div className="cex-pages" ref={pagesRef} data-level={level} data-tight={level >= 2 || undefined} data-dense={dense || undefined} data-last={lastResort || undefined} data-cex-choices>
                <div className="cex-measure" ref={measureRef} key={`m-${sq.id}`} aria-hidden="true" inert>
                  {exBlocks.map((node, i) => <div key={i} className={React.isValidElement<{ className?: string }>(node) ? node.props.className === 'sol-block' ? 'sol-block-wrap sol-block' : undefined : undefined}>{node}</div>)}
                </div>
                {exPages.map((ids, k) => (
                  <section key={`${sq.id}-ex${k}`} className="cex-pg" data-ex data-on={k === page || undefined} aria-hidden={k !== page}>
                    {ids.map((i) => <React.Fragment key={i}>{exBlocks[i]}</React.Fragment>)}
                  </section>
                ))}
                {groups.map((g, k) => (
                  <section key={`${sq.id}-${fit.at}-${k}`} className="cex-pg" data-opts data-on={exPages.length + k === page || undefined} aria-hidden={exPages.length + k !== page}>
                    {renderContext(g)}
                    <ol className="cex-list" data-count={g.length}>{g.map(renderOption)}</ol>
                  </section>
                ))}
              </div>
            </>
          )}

          {!reviewNav && (moreBtn || onNextQuestion) && (
            <footer className="cex-foot">
              {moreBtn}
              {onNextQuestion && (
                <button type="button" className="cex-next" data-cex-next data-final={!hasNextPage && !hasNextSub ? '' : undefined} onClick={onNext}>
                  <span>{nextLabel}</span>
                  <ChevronRight size={17} aria-hidden="true" />
                </button>
              )}
            </footer>
          )}
          {reviewNav && (
            <nav className="cex-exit" data-review-actions aria-label="次にすること">
              {moreBtn}
              {hasNextPage || hasNextSub ? (
                <button type="button" className="cex-next" data-cex-next onClick={onNext}><span>{nextLabel}</span><ChevronRight size={17} aria-hidden="true" /></button>
              ) : reviewNav.onNext ? (
                <button type="button" className="cex-next" data-review-next onClick={reviewNav.onNext}><span>{reviewNav.nextLabel}</span><ChevronRight size={17} aria-hidden="true" /></button>
              ) : reviewNav.onRetryWrong ? (
                <button type="button" className="cex-next" onClick={reviewNav.onRetryWrong}><Target size={16} aria-hidden="true" /><span>{reviewNav.retryLabel}</span></button>
              ) : null}
              {reviewNav.onHome && <button type="button" className="cex-exit-icon" data-review-home onClick={reviewNav.onHome} aria-label="ホームに戻る"><Home size={17} aria-hidden="true" /></button>}
              {reviewNav.onNext && reviewNav.onRetryWrong && !hasNextPage && !hasNextSub && (
                <button type="button" className="cex-exit-icon" data-review-retry onClick={reviewNav.onRetryWrong} aria-label="解き直し"><Target size={17} aria-hidden="true" /></button>
              )}
            </nav>
          )}
        </div>
      </div>

      {sheet?.kind === 'unit' && unitFrame && (
        <Sheet title={unitFrame.title} onClose={() => setSheet(null)}>
          <div className="cex-sheet-body">
            <ol className="sol-unitlist">{solutionBlocks({ frame: { plan: '', steps: unitFrame.steps }, rules: [], steps: [], answer: null }).map((node, i) => <li key={i}>{node}</li>)}</ol>
          </div>
        </Sheet>
      )}
      {sheet?.kind === 'more' && <Sheet tall title={`${marker}のプリント・出題`} onClose={() => setSheet(null)}><SheetTabs tabs={moreTabs} /></Sheet>}
      {sheet?.kind === 'material' && <Sheet title="問題の全文" onClose={() => setSheet(null)}><div className="cex-sheet-body">{material}{ask && <p className="cex-ask"><i>問い</i><PromptText text={prompt} /></p>}</div></Sheet>}
      {sheet?.kind === 'option' && sq && (
        <Sheet title={`${marks[sheet.index]} ${rights[sheet.index] ? '〇 正解' : '× 不正解'}`} onClose={() => setSheet(null)}>
          <div className="cex-sheet-body">
            <p className="cex-copt"><OptionBody text={texts[sheet.index]!} differs={diffOf(sheet.index)?.map((d) => d.index)} /></p>
            {diffOf(sheet.index)?.map((d) => (
              <p key={d.index} className="cex-diff">{d.label && <b>{formatText(d.label)}</b>}<i>正しくは</i><strong>{formatText(d.right)}</strong></p>
            ))}
            <WhyLines units={(() => { const k = keyRest(reasonsOf(sheet.index)); return [...k.key, ...k.rest]; })()} truthy={negative ? !rights[sheet.index] : rights[sheet.index]!} underline />
            {whys[sheet.index]!.point && <p className="cex-point"><b>要点</b><span>{formatText(whys[sheet.index]!.point!)}</span></p>}
          </div>
        </Sheet>
      )}
    </div>
  );
}
