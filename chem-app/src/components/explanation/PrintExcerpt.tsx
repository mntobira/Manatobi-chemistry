/**
 * 解説の中の「まとめプリントより」。プリントと同じ描き方で、この小問に関係する箇所だけを出す。
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { BookOpenCheck } from 'lucide-react';
import { pickExcerpt, type ExcerptQuery } from '../../chemistry/printExcerpt';
import { splitBoxes, splitTableRows } from '../../chemistry/summaryPaginate';
import { SUMMARY_PRINT_UNITS, getSummaryPrintUnits, loadSummaryUnit } from '../../chemistry/summaryPrintMap';
import type { SummaryBlock } from '../../chemistry/summaryPrint.types';
import type { SubQuestion } from '../../types/curriculum';
import { applyFigures } from '../summary/figures/apply';
import { TopBlock, splitCanvases, splitCardTables, splitWideTables } from '../summary/SummaryBlocks';
import { DEFAULT_ENV, EnvContext, type SummaryEnv } from '../summary/summaryEnv';

const PAGE_PT = 523.3;

export function excerptQuery(sq: SubQuestion): ExcerptQuery {
  const answer = String(sq.correctAnswer)
    .split(/[,\s]+/)
    .map(a => sq.optionTexts?.[sq.options.indexOf(a)] ?? a)
    .join(' ');
  const dd = sq.detailedExplanation;
  return { theme: dd?.theme ?? '', key: answer, body: `${sq.label} ${sq.blankHint ?? ''} ${sq.explanation ?? ''}` };
}

/** 問題 id（例: theory_ch11_p2）から、まとめプリントを持つ章の id を作る */
export function chapterIdOf(problemId: string): string | undefined {
  const m = problemId.match(/(basic_matter|basic_change|theory|inorganic|organic|polymer)_ch\d+/);
  const id = m ? `chem_${m[0]}` : undefined;
  return id && getSummaryPrintUnits(id).length ? id : undefined;
}

/** 単元ごとの下ごしらえは1回だけ（模試では小問の数だけ呼ばれる） */
const PREPARED = new Map<string, Promise<SummaryBlock[]>>();
function unitBlocks(id: string): Promise<SummaryBlock[]> {
  let p = PREPARED.get(id);
  if (!p) {
    p = loadSummaryUnit(id).then(d => splitTableRows(splitCardTables(splitCanvases(splitBoxes(splitWideTables(applyFigures(id, d.blocks)))))));
    p.catch(() => PREPARED.delete(id));
    PREPARED.set(id, p);
  }
  return p;
}

interface Props {
  /** 章の id。指定がなければ全単元から探す */
  chapterId?: string;
  query: ExcerptQuery;
  onOpenFull?: () => void;
  /** 該当する箇所が無いときに出すもの */
  empty?: React.ReactNode;
}

export function PrintExcerpt({ chapterId, query, onOpenFull, empty }: Props) {
  const [blocks, setBlocks] = useState<SummaryBlock[] | null | undefined>(undefined);
  const [width, setWidth] = useState(0);
  const boxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let alive = true;
    setBlocks(undefined);
    const units = chapterId ? getSummaryPrintUnits(chapterId) : SUMMARY_PRINT_UNITS;
    Promise.all(units.map(u => unitBlocks(u.id)))
      .then(rows => alive && setBlocks(pickExcerpt(rows, query)))
      .catch(() => alive && setBlocks(null));
    return () => {
      alive = false;
    };
  }, [chapterId, query.theme, query.key, query.body]);

  useLayoutEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const read = () => setWidth(Math.round(el.clientWidth));
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [blocks]);

  const env = useMemo<SummaryEnv>(() => {
    const ratio = Math.max(200, width) / PAGE_PT;
    return { ...DEFAULT_ENV, ratio, kf: Math.max(1.2, Math.min(1.42, ratio * 1.7)), availPt: PAGE_PT };
  }, [width]);

  if (blocks === undefined) return empty ? <p role="status">まとめプリントを読み込んでいます…</p> : null;
  if (!blocks) return <>{empty}</>;
  return (
    <section data-print-excerpt className="my-2 rounded-2xl border border-[#E6DEC8] bg-[#FFFEFA] px-2.5 py-2 text-left text-[#2E2A33]">
      <div className="mb-1 flex items-center justify-between gap-2">
        <h4 className="flex items-center gap-1.5 text-[13px] font-extrabold text-[#8A4B4B]">
          <BookOpenCheck size={15} aria-hidden="true" />
          まとめプリントより
        </h4>
        {onOpenFull && (
          <button type="button" onClick={onOpenFull} className="min-h-9 rounded-full border border-[#E6DEC8] bg-white px-3 text-xs font-bold text-slate-700">
            全体を見る
          </button>
        )}
      </div>
      <div ref={boxRef} className="font-modern min-w-0 overflow-x-clip">
        {width > 0 && (
          <EnvContext.Provider value={env}>
            {blocks.map((b, i) => (
              <TopBlock key={i} b={b} />
            ))}
          </EnvContext.Provider>
        )}
      </div>
    </section>
  );
}
