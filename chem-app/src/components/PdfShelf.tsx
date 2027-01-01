/**
 * 過去問分析画面の「PDF冊子」タブ。冊子は小さな表紙だけを並べ、押すと詳細（説明・開く・保存）が下から出る。
 */
import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { BookOpen, CheckCircle2, Download, FileText, Gift, Sparkles, X } from 'lucide-react';
import { CHEM_PDF_CATALOG, type ChemPdfEntry } from '../chemistry/chemistryPdfCatalog.generated';
import { CHEM_COURSES } from '../chemistry/config';
import { useSuppressBannerAd } from '../utils/adSuppress';
import { pdfViewerStore } from '../utils/pdfViewer';

export type PdfPart = 'questions' | 'answers' | 'explanations';

export interface PdfShelfProps {
  /** 持っている模試PDF（ガチャの景品）の id */
  owned: ReadonlySet<string>;
  savingId: string | null;
  onOpen: (entry: ChemPdfEntry, part?: PdfPart) => void;
  onSave: (entry: ChemPdfEntry) => void;
  onGacha: (entry: ChemPdfEntry) => void;
}

const BIBLE_DESCRIPTION =
  'センター試験（1990〜2020）の伝統ひっかけから、2025年の共テ過去最低平均点（45.34点）・2026年正答率30.1%のエステル化平衡定数トラップまで、試験直前15分で総点検できる凝縮バイブルPDFです。見開き2ページ表示・高精細印刷に対応しています。';

const subjectOf = (entry: ChemPdfEntry) => (entry.examCategory === 'basic' ? '化学基礎' : '化学');
const roundOf = (entry: ChemPdfEntry) => /第\d+回/.exec(entry.title)?.[0] ?? entry.badge;
const courseOf = (entry: ChemPdfEntry) =>
  CHEM_COURSES.find(c => c.id === entry.course)?.shortLabel ?? entry.title;

/** 一覧と詳細で使う短い名前 */
function shortName(entry: ChemPdfEntry): string {
  if (entry.kind === 'mock') return `${subjectOf(entry)} ${roundOf(entry)}`;
  if (entry.kind === 'summary') return `${courseOf(entry)} まとめ`;
  return '37年分析バイブル';
}

function Tile({ entry, label, locked, onPick }: {
  entry: ChemPdfEntry;
  label: string;
  locked?: boolean;
  onPick: (entry: ChemPdfEntry) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onPick(entry)}
      aria-label={`${shortName(entry)}の詳細を見る${locked ? '（ガチャの景品）' : ''}`}
      className="flex min-w-0 flex-col items-center gap-1 rounded-xl border border-slate-200 bg-white p-1.5 transition hover:border-sky-300 active:scale-95 cursor-pointer"
      data-pdf-tile={entry.id}
    >
      <span className="relative">
        <img src={entry.thumb} alt="" loading="lazy" className={`h-14 w-10 rounded border border-slate-200 object-cover ${locked ? 'opacity-55' : ''}`} />
        {locked && (
          <span className="absolute -right-2 -bottom-1 rounded-full border border-amber-300 bg-amber-100 p-0.5 text-amber-800">
            <Gift size={12} aria-hidden="true" />
          </span>
        )}
      </span>
      <span className="text-center text-[11.5px] font-extrabold leading-tight text-slate-900">{label}</span>
      <span className="text-[10px] font-bold text-slate-500">{entry.pages}ページ</span>
    </button>
  );
}

function ShelfGroup({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="space-y-1.5">
      <h2 className="flex flex-wrap items-baseline gap-x-2 text-sm font-black text-slate-900">
        {title}
        {note && <small className="text-[11px] font-bold text-slate-500">{note}</small>}
      </h2>
      {children}
    </section>
  );
}

const PRIMARY = 'flex w-full min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 text-[13px] font-extrabold text-white cursor-pointer';
const SECONDARY = 'flex w-full min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-[13px] font-extrabold text-slate-800 disabled:opacity-60 cursor-pointer';

/** 冊子1つの詳細。下のナビに隠れないよう body の直下に出し、開いている間は広告を止める */
function PdfDetail({ entry, owned, savingId, onOpen, onSave, onGacha, onClose }: PdfShelfProps & {
  entry: ChemPdfEntry;
  onClose: () => void;
}) {
  useSuppressBannerAd();
  useEffect(() => {
    // 冊子リーダーを重ねて開いている間の Esc は、リーダーだけを閉じる
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !pdfViewerStore.get()) onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const locked = entry.kind === 'mock' && !owned.has(entry.id);
  const variant = (part: PdfPart) => entry.variants?.find(v => v.part === part);
  const saving = savingId === entry.id;
  const saveButton = (label: string) => (
    <button type="button" className={SECONDARY} onClick={() => onSave(entry)} disabled={saving}>
      <Download size={15} aria-hidden="true" />
      <span>{saving ? '保存中…' : label}</span>
    </button>
  );

  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-900/45 sm:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${shortName(entry)}の詳細`}
        className="max-h-[85dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-[#FFFDF8] p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] font-modern text-slate-800 shadow-xl sm:rounded-3xl"
        onClick={e => e.stopPropagation()}
        data-pdf-detail={entry.id}
      >
        <div className="flex gap-3">
          <img src={entry.thumb} alt="" className="h-28 w-20 shrink-0 rounded-md border border-slate-200 bg-white object-cover" />
          <div className="min-w-0 flex-1">
            <h3 className="text-base font-black leading-snug text-slate-900">{shortName(entry)}</h3>
            <p className="mt-0.5 text-[11.5px] font-bold text-slate-500">
              {entry.kind !== 'bible' && `${entry.badge}・`}{entry.pages}ページ・{entry.kb}KB
            </p>
            <p className="mt-1 text-[11.5px] leading-snug text-slate-600">{entry.title}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="閉じる" className="-mt-1 -mr-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 cursor-pointer">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <p className="mt-3 text-[12.5px] leading-relaxed text-slate-700">
          {entry.kind === 'bible' ? BIBLE_DESCRIPTION : entry.subtitle}
        </p>

        <div className="mt-3 space-y-2">
          {locked ? (
            <>
              <p className="text-[12px] font-bold text-slate-600">当てると、問題冊子・A4横マークシート・詳解を開いて印刷できます。</p>
              <button
                type="button"
                className="flex w-full min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 text-[13px] font-extrabold text-amber-900 cursor-pointer"
                onClick={() => onGacha(entry)}
                data-mock-pdf-gacha={entry.examId}
              >
                <Gift size={15} aria-hidden="true" />
                <span>{subjectOf(entry)}ガチャの景品です（ガチャへ）</span>
              </button>
            </>
          ) : entry.kind === 'mock' ? (
            <>
              {variant('questions') && (
                <button type="button" className={PRIMARY} onClick={() => onOpen(entry, 'questions')}>
                  <FileText size={15} aria-hidden="true" />
                  <span>問題冊子を開く（{variant('questions')!.pages}p）</span>
                </button>
              )}
              <div className="grid grid-cols-2 gap-2">
                {variant('answers') && (
                  <button type="button" className={SECONDARY} onClick={() => onOpen(entry, 'answers')}>
                    <CheckCircle2 size={15} aria-hidden="true" />
                    <span>マークシート</span>
                  </button>
                )}
                {variant('explanations') && (
                  <button type="button" className={SECONDARY} onClick={() => onOpen(entry, 'explanations')}>
                    <Sparkles size={15} aria-hidden="true" />
                    <span>詳解（{variant('explanations')!.pages}p）</span>
                  </button>
                )}
              </div>
              {saveButton('3冊まとめて保存')}
            </>
          ) : (
            <>
              <button type="button" className={PRIMARY} onClick={() => onOpen(entry)}>
                <BookOpen size={15} aria-hidden="true" />
                <span>開く（見開き・印刷対応）</span>
              </button>
              {saveButton('PDFを保存')}
            </>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}

export function PdfShelf(props: PdfShelfProps) {
  const { owned } = props;
  const [picked, setPicked] = useState<ChemPdfEntry | null>(null);
  const bible = CHEM_PDF_CATALOG.find(e => e.kind === 'bible');
  const summaries = CHEM_PDF_CATALOG.filter(e => e.kind === 'summary');
  const mocks = CHEM_PDF_CATALOG.filter(e => e.kind === 'mock');
  const mockRows = (['basic', 'advanced'] as const)
    .map(category => mocks.filter(e => e.examCategory === category))
    .filter(row => row.length > 0);

  return (
    <div className="space-y-3" data-pdf-shelf>
      {bible && (
        <button
          type="button"
          onClick={() => setPicked(bible)}
          className="flex w-full items-center gap-3 rounded-xl border border-sky-200 bg-sky-50 p-2 text-left transition hover:border-sky-400 cursor-pointer"
          data-pdf-tile={bible.id}
        >
          <img src={bible.thumb} alt="" className="h-12 w-9 shrink-0 rounded border border-slate-200 bg-white object-cover" />
          <span className="min-w-0 flex-1">
            <span className="block text-[13px] font-black text-slate-900">{shortName(bible)}</span>
            <span className="block text-[11px] font-bold text-slate-600">試験直前の最終確認・{bible.pages}ページ</span>
          </span>
          <span className="shrink-0 pr-1 text-[11px] font-extrabold text-sky-800">詳細</span>
        </button>
      )}

      <ShelfGroup title="まとめプリント集" note={`全${summaries.length}冊`}>
        <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
          {summaries.map(entry => <Tile key={entry.id} entry={entry} label={courseOf(entry)} onPick={setPicked} />)}
        </div>
      </ShelfGroup>

      <ShelfGroup title="実戦模試" note="ガチャの景品です">
        {mockRows.map(row => (
          <div key={row[0].examCategory} className="space-y-1">
            <h3 className="text-[11px] font-extrabold text-slate-600">{subjectOf(row[0])}</h3>
            <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-6">
              {row.map(entry => (
                <Tile key={entry.id} entry={entry} label={roundOf(entry)} locked={!owned.has(entry.id)} onPick={setPicked} />
              ))}
            </div>
          </div>
        ))}
      </ShelfGroup>

      {picked && <PdfDetail {...props} entry={picked} onClose={() => setPicked(null)} />}
    </div>
  );
}
