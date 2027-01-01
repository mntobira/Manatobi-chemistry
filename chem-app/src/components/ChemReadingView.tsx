import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { QuestionKindBadge } from './QuestionKindBadge';
import { OptionBody, PromptText } from './ChemText';
import { breakItems, optionLayout, textWidth, shortHead, splitOption } from './chemOptionLayout';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import './chem-reading.css';
import { screenLead } from './chemScreenLead';
import { fitWide, goPage, overflows, pageCount, paginate, resetFit, shrinkToFit, splitUnits, zoomToFit, transposeWide } from './chemFit';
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
  renderMultipleChoiceControl: (sq: SubQuestion, opts?: { marksOnly?: boolean; bodies?: React.ReactNode[] }) => React.ReactNode;
  canGoPrevious: boolean;
  handlePrevious: () => void;
  handleNext: () => void;
  isDesktop?: boolean;
}

/*
 * 1画面に必ず収める。ただし文字は読める大きさより小さくしない（2026-12-26 ご指摘）
 *   1. 資料と設問を同じ画面に並べる。読める大きさで入らなければ「資料」と「問N」の画面に分ける
 *   2. 選択肢が入らないときは、問題文を残したまま選択肢だけをタブで切り替える（chemFit.ts）
 *      図や資料も、十分な大きさで置けるなら問題文の上に残す
 * data-fit の段階：スマホは 0〜2（最小15px）、PC は 0〜1（最小16px）
 */
const SPLIT_FIT_MAX = 1;
const PAGE_LEVEL = 1;

/** 図をほかの物と同じ画面に置くのは、図だけで出すときの9割以上の大きさを保てる場合だけ */
const FIG_KEEP = 0.9;
/** 図の縦横比（読み込んだら覚えておく） */
const ratioCache = new Map<string, number>();
const DEFAULT_RATIO = 1.7;

/** 図が小さくなりすぎていないか。column は図だけを出したときに使える範囲 */
function figureLargeEnough(card: HTMLElement, column: HTMLElement, ratios: number[]) {
  const frame = card.querySelector<HTMLElement>('[data-fig-frame]');
  if (!frame) return true;
  const pad = (el: HTMLElement) => {
    const cs = getComputedStyle(el);
    return { x: parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight), y: parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) };
  };
  const fp = pad(frame);
  const w = frame.clientWidth - fp.x;
  const h = frame.clientHeight - fp.y;
  const fullW = card.clientWidth - pad(card).x - 10;
  const fullH = column.clientHeight - 110;
  return ratios.every(r => Math.min(h, w / r) >= FIG_KEEP * Math.min(fullH, fullW / r));
}

/** 選択肢を切り替えて資料と同じ画面に置くとき、図は図だけのときのこの割合以上の大きさを保つ */
/** 短い選択肢は横に2〜3個並べて、切り替えを減らす。PC は幅があるので、1行が長めでも2列 */
const optionCols = (texts: readonly string[], deskLimit: number) => {
  const w = Math.max(...texts.map(textWidth));
  if (w <= 10) return 3;
  return w <= 18 || Math.max(...texts.flatMap(splitOption).map(textWidth)) <= deskLimit ? 2 : undefined;
};

const FIG_MIN = 0.72;

function unfix(card: HTMLElement, q: HTMLElement) {
  card.style.removeProperty('flex');
  card.removeAttribute('data-fixed');
  q.style.removeProperty('flex');
}

/** 資料を上に残し、問題文も残して、選択肢だけを切り替えれば同じ画面に置けるか */
function fitSplitPaged(card: HTMLElement, q: HTMLElement, ratios: number[]): boolean {
  const body = q.parentElement!;
  resetFit(card);
  resetFit(q);
  const rest = Array.from(card.children).filter(el => !el.matches('[data-crq-figs], [data-crq-pager]')) as HTMLElement[];
  const others = () => rest.reduce((h, el) => h + (el.offsetHeight ? el.offsetHeight + 8 : 0), 0);
  const full = ratios.length ? Math.min(body.clientHeight - 110, (card.clientWidth - 22) / Math.min(...ratios)) : 0;
  card.setAttribute('data-fixed', '');
  q.style.flex = '1 1 0';
  for (const limit of [2, 3]) {
    for (const scale of ratios.length ? [1, 0.9, 0.8, FIG_MIN] : [1]) {
      const img = full * scale;
      // 低い枠では「図1」の札と拡大を左の列に置くので、上の段の高さは要らない
      card.style.flex = `0 0 ${Math.ceil(others() + (full ? img + (img <= 170 ? 18 : 46) : 16))}px`;
      fitWide(card);
      if (overflows(card)) continue;
      if (shrinkToFit(q, 2) || (paginate(q, 1, 2) && pageCount(q) <= limit)) return true;
    }
  }
  unfix(card, q);
  resetFit(q);
  return false;
}

/** 資料と設問を同じ画面に置けるか。置けたら true */
function fitSplit(card: HTMLElement, q: HTMLElement, figOk: () => boolean): boolean {
  unfix(card, q);
  resetFit(card);
  resetFit(q);
  for (let lv = 0; lv <= SPLIT_FIT_MAX; lv++) {
    if (lv > 0) {
      card.setAttribute('data-fit', String(lv));
      q.setAttribute('data-fit', String(lv));
    }
    const body = q.parentElement!;
    fitWide(card);
    fitWide(q);
    if (!overflows(card) && !overflows(q) && !overflows(body) && figOk()) return true;
  }
  return false;
}

/** 入らない分の切り替えタブ。中のボタンは chemFit が作る */
function Pager() {
  return (
    <div
      className="crq-pager"
      data-crq-pager
      hidden
      role="tablist"
      aria-label="表示の切り替え"
      onClick={e => {
        const b = (e.target as HTMLElement).closest<HTMLElement>('[data-crq-go]');
        if (b) goPage(b, Number(b.dataset.crqGo));
      }}
    />
  );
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

const figureName = (fig: { label: string; caption?: string }, i: number) =>
  (/^図\s*[0-9０-９]+/.exec(fig.label)?.[0] ?? /^図\s*[0-9０-９]+/.exec(fig.caption ?? '')?.[0] ?? `図${i + 1}`);

/** 問題画面の図：説明文は出さず「図1」の札だけを図の上に重ねる。複数の図は札で切り替える */
function ScreenFigures({ figs, names }: { figs: ChemParts['figs']; names?: string[] }) {
  const [index, setIndex] = useState(0);
  const i = Math.min(index, figs.length - 1);
  const fig = figs[i]!;
  return (
    <>
      <ChemFitFigure
        key={fig.url}
        src={fig.url}
        caption={fig.caption}
        hideCaption
        badge={
          <div className="crq-figtags">
            {figs.map((f, k) =>
              figs.length === 1 ? (
                <span key={k} className="crq-figtag" aria-current="true">{names?.[k] ?? figureName(f, k)}</span>
              ) : (
                <button key={k} type="button" className="crq-figtag" aria-current={k === i} data-crq-figtag={k} onClick={() => setIndex(k)}>
                  {names?.[k] ?? figureName(f, k)}
                </button>
              ),
            )}
          </div>
        }
      />
    </>
  );
}

export function Visuals({ parts, onScreen = false, narrow = false, figNames }: { parts: ChemParts; onScreen?: boolean; narrow?: boolean; figNames?: string[] }) {
  const { figs } = parts;
  const tables = narrow ? parts.tables.map(transposeWide) : parts.tables;
  return (
    <>
      {tables.map((t, i) => (
        <div className="crq-block" key={`t${i}${narrow ? 'n' : ''}`} data-unit="table">
          <MarkableChemTable caption={t.caption || `表${i + 1}`} headers={t.headers} rows={t.rows} large />
        </div>
      ))}
      {figs.length > 0 && (
        <div className="crq-block" data-crq-figs>
          <div className="crq-fig">
            {onScreen ? (
              <ScreenFigures key={figs[0]!.url} figs={figs} names={figNames} />
            ) : figs.length === 1 ? (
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

/** units：問題画面で、入らないときに文単位で送れるようにする */
export function LeadText({ parts, units = false }: { parts: ChemParts; units?: boolean }) {
  const text = leadProse(parts);
  if (!text.trim()) return null;
  if (!units) return <p className="crq-text" data-crq-text>{formatText(breakItems(text))}</p>;
  return (
    <p className="crq-text" data-crq-text data-unit-group>
      {splitUnits(breakItems(text)).map((line, i) => (
        <span className="ct-row" data-unit-group key={i}>
          {line.map((s, k) => <span data-unit="text" key={k}>{formatText(s)}</span>)}
        </span>
      ))}
    </p>
  );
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
  // 組合せ（区切りのある選択肢）は、短くても表にして問題欄に置く
  return optionLayout(sq.optionTexts) !== null || sq.optionTexts.some(t => textWidth(t) > LONG_CHOICE_WIDTH);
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
  const n = subs.length;
  const id = currentQuestion.id;
  const baseParts = useChemParts(currentQuestion);
  // 画面に出す前置きは、図の言い直しを除いたもの
  const lead = screenLead(id, leadProse(baseParts));
  const parts: ChemParts = { ...baseParts, lead: { ...baseParts.lead, proseText: lead } };
  const hasFig = parts.figs.length > 0;
  const hasTable = parts.tables.length > 0;
  const hasMaterial = hasFig || hasTable || lead.length > 0;
  // 前置きが短い図の問題は、図を先に置く
  const figFirst = hasFig && !hasTable && lead.length <= 120;

  // 資料は「本文・表1」「図1」「図2」…の単位で、1つずつ大きく見られるようにする
  const figNames = parts.figs.map(figureName);
  const textName = lead && hasTable ? '本文・表1' : lead ? '本文' : hasTable ? '表1' : '';
  const mats = [
    ...(textName ? [{ key: 'text', name: textName }] : []),
    ...figNames.map((name, i) => ({ key: `fig${i}`, name })),
  ];
  const partsOf = (key: string): ChemParts =>
    key === 'text' ? { ...parts, figs: [] } : { ...parts, tables: [], figs: [parts.figs[Number(key.slice(3))]!] };
  const namesOf = (key: string) => (key === 'text' ? [] : [figNames[Number(key.slice(3))]!]);

  // mat: '' は設問の画面。資料の画面では mats の key（'first' は先頭）
  const fresh = { id, page: 1, mat: '', paged: false, visited: false, promoted: false };
  const [stored, setView] = useState(fresh);
  const view = stored.id === id ? stored : fresh;
  // 図表の無い短い前置きは1ページ使わず、各［問N］の設問の上に表示する（2026-12-23 ご指摘）。
  // ただし文字が小さくなりすぎる長い設問では「本文」の画面へ移す
  const inlineLead = isInlineLead(parts) && !view.promoted;
  const twoPane = !inlineLead && hasMaterial;
  const paged = !isDesktop && twoPane && view.paged;
  const split = !isDesktop && twoPane && !paged;
  const page = Math.max(1, Math.min(n, view.page));

  const [size, setSize] = useState(0);
  // ボタンに文が入った選択肢が読める大きさで収まらない設問は、文を上に並べて番号ボタンにする
  const [asList, setAsList] = useState<{ id: string; subs: string[] }>({ id: '', subs: [] });
  const listed = asList.id === id ? asList.subs : [];
  // PC：選択肢は押せるカードにする。カードが入らない設問だけ、番号ボタンの形に戻す
  const [plain, setPlain] = useState<{ id: string; subs: string[] }>({ id: '', subs: [] });
  const noCards = plain.id === id ? plain.subs : [];
  const usesCards = (sq: SubQuestion) =>
    isDesktop && !noCards.includes(sq.id) && !sq.optionImages &&
    sq.optionTexts?.length === sq.options.length && optionLayout(sq.optionTexts)?.kind !== 'table';
  // PC：一緒に置くと図が小さくなる問題は、左欄をタブで1つずつ見せる
  const [desk, setDesk] = useState({ id: '', key: '' });
  // スマホで分けた場合も、図が十分な大きさで入る設問には図を一緒に置く。表示前に全部の問を測る
  const [figFit, setFigFit] = useState<{ id: string; res: boolean[] }>({ id: '', res: [] });
  // PC：図の無い問題は、半分の幅に収まるなら2問を左右に並べる。表示前に全部の組を測る
  const [pairFit, setPairFit] = useState<{ id: string; res: boolean[] }>({ id: '', res: [] });

  const rootRef = useRef<HTMLElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const bandRef = useRef<HTMLDivElement>(null);
  const qRefs = useRef<(HTMLDivElement | null)[]>([]);

  const known = figFit.id === id ? figFit.res : [];
  const probing = paged && hasFig && known.length < n;
  const figOnAll = paged && hasFig && !probing && known.every(Boolean);

  const pairs = Array.from({ length: Math.ceil(n / 2) }, (_, k) => [2 * k, 2 * k + 1].filter(i => i < n));
  const fullPairs = Math.floor(n / 2);
  const pairKnown = pairFit.id === id ? pairFit.res : [];
  const paired = isDesktop && !hasFig && n >= 2 && pairKnown.every(Boolean);
  const pairProbing = paired && pairKnown.length < fullPairs;
  const groups = paired ? pairs : subs.map((_, i) => [i]);
  const groupIndex = Math.max(0, groups.findIndex(g => g.includes(page - 1)));

  // 全部の問に図が置けるなら、図だけのタブは要らない
  const tabMats = paged ? (figOnAll ? mats.filter(m => m.key === 'text') : mats) : [];
  const matKey = paged && !probing && view.mat ? (tabMats.find(m => m.key === view.mat) ?? tabMats[0])?.key ?? '' : '';
  const shownIdx: number[] = matKey || n === 0
    ? []
    : probing
      ? [known.length]
      : pairProbing
        ? pairs[pairKnown.length]!
        : groups[groupIndex]!;
  const cur = shownIdx[0] ?? -1;
  const withFig = paged && hasFig && cur >= 0 && (probing || Boolean(known[cur]));
  const deskKey = isDesktop && desk.id === id ? desk.key : '';

  // 画面の大きさやフォント・図の読み込みが変わったら測り直す
  const again = () => {
    setView(v => ({ ...v, paged: false, promoted: false, mat: '', visited: !v.mat && v.visited }));
    setSize(k => k + 1);
    setAsList({ id: '', subs: [] });
    setPlain({ id: '', subs: [] });
    setDesk({ id: '', key: '' });
    setFigFit({ id: '', res: [] });
    setPairFit({ id: '', res: [] });
  };

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    let last = `${root.clientWidth}x${root.clientHeight}`;
    let alive = true;
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => {
      const now = `${root.clientWidth}x${root.clientHeight}`;
      if (now !== last) {
        last = now;
        again();
      }
    });
    ro?.observe(root);
    // 図の読み込み後は、もう一度測る（画面の分け方は戻さない）
    const loaded = () => setSize(k => k + 1);
    root.addEventListener('load', loaded, true);
    if (document.fonts && document.fonts.status !== 'loaded') void document.fonts.ready.then(() => alive && again());
    // 数式などの文字は後から読み込まれることがあるので、そのたびに測り直す
    document.fonts?.addEventListener?.('loadingdone', loaded);
    return () => {
      alive = false;
      ro?.disconnect();
      root.removeEventListener('load', loaded, true);
      document.fonts?.removeEventListener?.('loadingdone', loaded);
    };
  }, []);

  // 図の縦横比が分かったら、分け方から決め直す
  useEffect(() => {
    parts.figs.forEach(f => {
      if (ratioCache.has(f.url)) return;
      const im = new Image();
      im.onload = () => {
        if (!im.naturalHeight) return;
        ratioCache.set(f.url, im.naturalWidth / im.naturalHeight);
        again();
      };
      im.src = f.url;
    });
  }, [id]);

  useLayoutEffect(() => {
    const card = cardRef.current;
    const qs = qRefs.current.slice(0, shownIdx.length).filter((el): el is HTMLDivElement => Boolean(el));
    const q = qs[0];
    const ratios = parts.figs.map(f => ratioCache.get(f.url) ?? DEFAULT_RATIO);
    const qMax = isDesktop ? 1 : 2;

    /** 設問1つを収める。画面の作りを変える必要があるときは true */
    const settleQuestion = (el: HTMLElement, i: number): boolean => {
      if (shrinkToFit(el, qMax)) return false;
      const sub = subs[i]!;
      if (el.hasAttribute('data-cards')) {
        setPlain({ id, subs: [...noCards, sub.id] });
        return true;
      }
      const canList = Boolean(sub.optionTexts?.length) && !listsChoicesInStem(sub) && !listed.includes(sub.id);
      const toList = () => setAsList({ id, subs: [...listed, sub.id] });
      const choices = el.querySelector<HTMLElement>('.crq-choices');
      // ボタンの文が画面の大半を占めるときは、文を上に出して切り替えられるようにする
      if (canList && choices && choices.offsetHeight > el.clientHeight * 0.45) {
        toList();
        return true;
      }
      // 問題文を残したまま、選択肢を2つのタブ（①②｜③④）で切り替える
      if (paginate(el, PAGE_LEVEL, qMax)) return false;
      // 入らなければ、短い前置きは「本文」の画面へ移して、設問の画面を空ける
      if (!isDesktop && inlineLead && lead) {
        setView({ ...view, id, promoted: true, paged: true, visited: true, mat: !view.visited && page === 1 ? 'first' : '' });
        return true;
      }
      if (canList) {
        toList();
        return true;
      }
      // 6個がどうしても入らないときだけ、2個ずつ3タブ
      if (!paginate(el, PAGE_LEVEL, qMax, 3)) zoomToFit(el);
      return false;
    };

    if (paired) {
      const band = bandRef.current;
      const blocks = qs.map(el => el.querySelector<HTMLElement>('.crq-choices')!);
      blocks.forEach(el => el.style.removeProperty('min-height'));
      if (band) fitWide(band);
      if (qs.length < 2) {
        if (q) settleQuestion(q, cur);
        return;
      }
      const ok = qs.map(el => shrinkToFit(el, qMax)).every(Boolean) && !(band && overflows(band));
      const carded = shownIdx.filter((_, k) => qs[k]?.hasAttribute('data-cards')).map(i => subs[i]!.id);
      // 左右に並べて入らないときは、まず番号ボタンの形にしてみる。それでもだめなら1問ずつ（カードに戻す）
      if (!ok && carded.length) setPlain({ id, subs: [...noCards, ...carded] });
      else if (!ok) {
        setPlain({ id: '', subs: [] });
        setPairFit({ id, res: [false] });
      } else if (pairProbing) setPairFit({ id, res: [...pairKnown, true] });
      // 左右の選択肢の上端をそろえる（入らなくなるなら、そろえない）
      else {
        const tall = Math.max(...blocks.map(el => el.offsetHeight));
        blocks.forEach(el => { el.style.minHeight = `${tall}px`; });
        if (qs.some(overflows)) blocks.forEach(el => el.style.removeProperty('min-height'));
      }
      return;
    }

    if ((split || withFig) && card && q) {
      const together = fitSplit(card, q, () => figureLargeEnough(card, q.parentElement!, ratios));
      const ok = together || fitSplitPaged(card, q, hasFig ? ratios : []);
      // 図と同じ画面に置くために、ボタンの中の文は上に出して切り替えられるようにする
      const sub = subs[cur]!;
      if (!ok && hasFig && sub.optionTexts?.length && !listsChoicesInStem(sub) && !listed.includes(sub.id)) {
        setAsList({ id, subs: [...listed, sub.id] });
        return;
      }
      if (probing) setFigFit({ id, res: [...known, ok] });
      // 問1を開いた瞬間なら、先に資料の画面を見せる
      else if (!ok && split) setView({ ...view, id, paged: true, visited: true, mat: !view.visited && page === 1 ? 'first' : '' });
      else if (!ok) setFigFit({ id, res: known.map((v, i) => v && i !== cur) });
      return;
    }
    // 念のため：測れなかった設問には図を置かない
    if (probing) {
      setFigFit({ id, res: [...known, false] });
      return;
    }

    if (q && settleQuestion(q, cur)) return;
    if (card) {
      const ok = shrinkToFit(card, qMax);
      if (
        isDesktop && desk.id !== id && hasFig && mats.length >= 2 &&
        (!ok || !figureLargeEnough(card, card, ratios))
      ) {
        setDesk({ id, key: mats[0]!.key });
        return;
      }
      if (!ok && !paginate(card, PAGE_LEVEL, qMax)) zoomToFit(card);
    }
  }, [id, view.page, view.mat, paged, split, probing, known.join(), paired, pairKnown.length, inlineLead, isDesktop, size, listed.join(), noCards.join(), desk, matKey, withFig]);

  const markers = subs.map((sq, i) => answerCardMarker(sq, i, currentQuestion));
  const marker = (i: number) => markers[i] || `問${i + 1}`;
  const groupName = (g: number[]) => (g.length > 1 ? `${marker(g[0]!)}・${marker(g[1]!).replace(/^問/, '')}` : marker(g[0]!));
  const hasAnswer = (sq: SubQuestion) => {
    const a = answers[sq.id];
    return Array.isArray(a) ? a.length > 0 : Boolean(a);
  };

  // 画面の並び：資料の各タブ → 設問（PCは2問ずつのことがある）
  const screens = [
    ...tabMats.map(m => ({ key: m.key, name: m.name, mat: m.key, page: 1 })),
    ...groups.map(g => ({ key: `q${g[0]! + 1}`, name: groupName(g), mat: '', page: g[0]! + 1 })),
  ];
  const at = matKey ? tabMats.findIndex(m => m.key === matKey) : tabMats.length + groupIndex;
  const goScreen = (k: number) => {
    const to = screens[k];
    if (to) setView({ ...view, id, visited: true, mat: to.mat, page: to.page });
  };
  const isLast = at >= screens.length - 1;
  const nextLabel = isLast ? '解答と解説を見る' : `${screens[at + 1]!.name}へ`;
  const onNext = () => (isLast ? handleNext() : goScreen(at + 1));
  const onBack = () => (at <= 0 ? handlePrevious() : goScreen(at - 1));

  const renderQuestion = (i: number, slot: number) => {
    const sub = subs[i]!;
    const cards = usesCards(sub);
    const inStem = !cards && (listsChoicesInStem(sub) || listed.includes(sub.id));
    // 短い選択肢は2列の大きなタイル、長い選択肢は縦に並ぶカード
    const tiles = cards && sub.optionTexts!.every(t => textWidth(t) <= 30);
    const layout = inStem ? optionLayout(sub.optionTexts!) : null;
    const combo = layout?.kind === 'table' ? layout : null;
    const prompt = (sub.blankHint || splitQuestionLabel(sub.label || '', markers[i] ?? '').body || '').trim();
    return (
      <div
        className="crq-q"
        key={`${sub.id}${split || withFig ? 's' : ''}${paired ? 'p' : ''}${inStem ? 'l' : ''}${cards ? 'c' : ''}`}
        ref={el => { qRefs.current[slot] = el; }}
        data-marks={inStem ? '' : undefined}
        data-cards={cards ? (tiles ? 'tiles' : 'list') : undefined}
      >
        <div className="crq-stem">
          {!paired && inlineLead && lead && (
            <div className="crq-lead" data-unit-group>
              <LeadText parts={parts} units />
            </div>
          )}
          <p className="crq-prompt" data-crq-prompt data-unit-group>
            <span className="crq-qno">{marker(i)}</span>
            <QuestionKindBadge kind={sub.kind} />
            <span className="crq-ptext">{prompt ? <PromptText text={prompt} units /> : <span data-unit="text">正しいものを選べ。</span>}</span>
          </p>
          {combo && combo.legend.length > 0 && (
            <ul className="crq-legend" data-unit-group>
              {combo.legend.map(l => (
                <li key={l.key} data-unit="text"><b>{l.key}</b><span><OptionBody text={l.text} /></span></li>
              ))}
            </ul>
          )}
          <Pager />
          {combo ? (
            <div className="crq-combos" data-crq-opts data-unit-group>
              {(combo.halves ? [0, Math.ceil(combo.rows.length / 2)] : [0]).map((from, half) => (
                <table className="crq-combo" key={from} data-unit-group>
                  {combo.heads.some(Boolean) && (
                    <thead>
                      <tr><th aria-label="番号" />{combo.heads.map((h, k) => <th key={k}>{(combo.halves ? shortHead(h) : h).split(/(?<=\S)(?=[（(])/).map((part, n) => <span className="block" key={n}>{formatText(part)}</span>)}</th>)}</tr>
                    </thead>
                  )}
                  <tbody>
                    {combo.rows.slice(from, combo.halves && !half ? Math.ceil(combo.rows.length / 2) : undefined).map((row, k) => (
                      <tr
                        key={k}
                        data-unit="opt"
                        data-mark={CIRCLED[from + k]}
                        // PC は表の行を押しても、番号ボタンと同じように選べる
                        onClick={isDesktop ? e => e.currentTarget.closest('.crq-q')?.querySelectorAll<HTMLButtonElement>('[data-crq-choices] button')[from + k]?.click() : undefined}
                      >
                        <th scope="row">{CIRCLED[from + k]}</th>
                        {row.map((c, j) => <td key={j}><OptionBody text={c} /></td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              ))}
            </div>
          ) : inStem && (
            <ol className="crq-opts" data-crq-opts data-unit-group data-cols={optionCols(sub.optionTexts!, !isDesktop ? 0 : paired ? 28 : 56)}>
              {sub.optionTexts!.map((t, k) => (
                <li key={k} data-unit="opt" data-mark={CIRCLED[k]}><b>{CIRCLED[k]}</b><span><OptionBody text={t} /></span></li>
              ))}
            </ol>
          )}
        </div>
        <div className="crq-choices" data-crq-choices>{renderMultipleChoiceControl(sub, { marksOnly: inStem, bodies: cards ? sub.optionTexts!.map((t, k) => <OptionBody key={k} text={t} />) : undefined })}</div>
      </div>
    );
  };

  return (
    <section
      className="crq"
      ref={rootRef}
      data-chem-reading
      data-desktop={isDesktop ? '' : undefined}
      data-inline={twoPane || paired ? undefined : ''}
      data-paged={paged ? '' : undefined}
      data-pair={paired ? '' : undefined}
      aria-label="化学 読解型の問題画面"
    >
      {isDesktop && twoPane && !paired && (
        <aside className="crq-mat" aria-label="問題・資料">
          <div className="crq-card crq-card-static" key={`${id}:${deskKey || 'all'}`} ref={cardRef}>
            <p className="crq-head"><i>{currentQuestion.category || '問題・資料'}</i><span>本文と図表</span></p>
            {deskKey && (
              <div className="crq-optpages" role="group" aria-label="資料の表示">
                {mats.map(m => (
                  <button key={m.key} type="button" aria-pressed={deskKey === m.key} data-crq-deskpage={m.key} onClick={() => setDesk({ id, key: m.key })}>
                    {m.name}
                  </button>
                ))}
              </div>
            )}
            {(!deskKey || deskKey === 'text') && <LeadText parts={parts} units />}
            <Visuals parts={deskKey ? partsOf(deskKey) : parts} figNames={deskKey ? namesOf(deskKey) : figNames} onScreen narrow={!isDesktop} />
            <Pager />
          </div>
        </aside>
      )}

      <div className="crq-main">
        {/* 2問を並べて1画面で終わる問題は、切り替えるものが無いのでタブを出さない */}
        <div className="crq-top" hidden={paired && screens.length === 1}>
          <div className="crq-tabs" role="tablist" aria-label="ページ" data-many={screens.length >= 6 ? '' : undefined}>
            {screens.map((sc, k) => (
              <button key={sc.key} type="button" role="tab" aria-selected={at === k} data-crq-tab={sc.key} onClick={() => goScreen(k)}>
                {sc.name}
                {!sc.mat && groups[k - tabMats.length]!.every(i => hasAnswer(subs[i]!)) && <span className="crq-done" aria-label="回答済み">✓</span>}
              </button>
            ))}
          </div>
        </div>

        {paired && hasMaterial && (
          <div className="crq-card crq-band" ref={bandRef} data-crq-material>
            <LeadText parts={parts} />
            <Visuals parts={parts} onScreen narrow={!isDesktop} />
          </div>
        )}

        <div className="crq-body" data-split={split || withFig ? '' : undefined}>
          {matKey ? (
            <div className="crq-card crq-pane" key={`${id}:${matKey}`} ref={cardRef} data-crq-material>
              {matKey === 'text' && <LeadText parts={parts} units />}
              <Visuals parts={partsOf(matKey)} figNames={namesOf(matKey)} onScreen narrow={!isDesktop} />
              <Pager />
            </div>
          ) : (
            (split || withFig) && (
              <div
                className="crq-card crq-pane"
                key={withFig ? `fig${cur}` : 'split'}
                ref={cardRef}
                data-crq-material
                data-figfirst={figFirst || withFig ? '' : undefined}
              >
                {split && <LeadText parts={parts} />}
                <Visuals parts={withFig ? { ...parts, tables: [] } : parts} figNames={figNames} onScreen narrow={!isDesktop} />
              </div>
            )
          )}
          {shownIdx.map((i, slot) => renderQuestion(i, slot))}
        </div>

        <div className="crq-foot">
          {/* 押せないボタンは置かない（次へボタンを横いっぱいにする） */}
          {(at > 0 || canGoPrevious) && (
            <button type="button" className="crq-back" onClick={onBack} aria-label={at <= 0 ? '前の問題へ' : '前の画面へ'}>
              <ChevronLeft size={18} aria-hidden="true" />
              {at <= 0 ? '前の問題' : '戻る'}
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
