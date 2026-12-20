import { useState } from 'react';
import { AlertTriangle, ArrowRight } from 'lucide-react';
import type { ChemCourseId } from '../chemistry/config';
import {
  LOW_UNITS,
  TOPIC_CHAPTERS,
  YOSO_CAVEATS,
  YOSO_DAIMON,
  YOSO_PRIORITY,
  YOSO_TOPICS,
  YOSO_UNITS,
  courseOfChapter,
  type Mark,
} from '../chemistry/yoso2027';

interface Props {
  onStartUnit?: (course: ChemCourseId, chapterId: string) => void;
}

const MARK_CLASS: Record<string, string> = {
  '◎': 'bg-rose-100 text-rose-800 border-rose-300',
  '○': 'bg-amber-100 text-amber-800 border-amber-300',
  '△': 'bg-sky-100 text-sky-800 border-sky-300',
  '▲': 'bg-slate-100 text-slate-500 border-slate-300',
  '－': 'bg-slate-50 text-slate-400 border-slate-200',
};

function MarkBadge({ mark, low }: { mark: Mark; low?: boolean }) {
  const shown = low && mark === '△' ? '▲' : mark;
  return (
    <span
      className={`inline-flex h-6 w-6 items-center justify-center rounded-md border text-[13px] font-black leading-none ${MARK_CLASS[shown] ?? MARK_CLASS['－']}`}
      aria-label={shown === '◎' ? '最優先' : shown === '○' ? '優先' : shown === '△' ? '余裕があれば' : '低'}
    >
      {shown}
    </span>
  );
}

const BLOCK_TONE: Record<string, string> = {
  A: 'border-rose-300 bg-rose-50',
  B: 'border-amber-300 bg-amber-50',
  C: 'border-sky-300 bg-sky-50',
  D: 'border-slate-300 bg-slate-50',
};
const BLOCK_BADGE: Record<string, string> = {
  A: 'bg-rose-600',
  B: 'bg-amber-600',
  C: 'bg-sky-600',
  D: 'bg-slate-500',
};

const GROUPS = ['理論', '無機', '有機', '高分子・総合'] as const;
const card = 'rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs sm:p-5';
const h2 = 'text-sm font-black text-slate-900 sm:text-base';

export default function ChemYosoPanel({ onStartUnit }: Props) {
  const [basis, setBasis] = useState<'honOnly' | 'honTsuishi'>('honOnly');
  const [openTopic, setOpenTopic] = useState<string | null>(null);

  const topicLinks = (name: string) => TOPIC_CHAPTERS[name] ?? [];

  const UnitButtons = ({ name }: { name: string }) => {
    const links = topicLinks(name);
    if (!onStartUnit || links.length === 0) return null;
    return (
      <div className="mt-2 flex flex-wrap gap-1.5">
        {links.map(l => (
          <button
            key={l.chapterId}
            type="button"
            onClick={() => onStartUnit(courseOfChapter(l.chapterId), l.chapterId)}
            className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1.5 text-[11.5px] font-extrabold text-white transition hover:bg-slate-700 cursor-pointer"
          >
            <span>{l.label}</span>
            <ArrowRight size={12} aria-hidden="true" />
          </button>
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-4" data-yoso-panel>
      {/* 注意書き（最初に見せる） */}
      <section className="rounded-2xl border border-amber-300 bg-amber-50 p-4 sm:p-5">
        <h2 className="flex items-center gap-1.5 text-sm font-black text-amber-900 sm:text-base">
          <AlertTriangle size={16} aria-hidden="true" />
          共通テスト化学 2027 予想（出題の優先度）
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-amber-900">
          2017〜2026年の本試験・追試験の全小問を細目に分けて数えた<strong>「勉強の優先順位の目安」</strong>です。当たる予言ではありません。
        </p>
        <ul className="mt-2 space-y-1 text-[11.5px] leading-relaxed text-amber-900">
          {YOSO_CAVEATS.map((c, i) => (
            <li key={i} className="flex gap-1.5">
              <span aria-hidden="true">・</span>
              <span>{c}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* 優先順位 A〜D */}
      <section className={card}>
        <h2 className={h2}>勉強の優先順位（A → D の順）</h2>
        <div className="mt-3 space-y-3">
          {YOSO_PRIORITY.map(b => (
            <div key={b.id} className={`rounded-xl border p-3 ${BLOCK_TONE[b.id]}`}>
              <div className="flex items-start gap-2">
                <span className={`mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-black text-white ${BLOCK_BADGE[b.id]}`}>
                  {b.id}
                </span>
                <h3 className="min-w-0 text-[13px] font-black leading-snug text-slate-900">{b.title}</h3>
              </div>
              <p className="mt-1.5 text-[11.5px] leading-relaxed text-slate-700">{b.lead}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {b.topics.map(t => {
                  const has = topicLinks(t).length > 0;
                  const active = openTopic === `${b.id}:${t}`;
                  return (
                    <button
                      key={t}
                      type="button"
                      disabled={!has || !onStartUnit}
                      onClick={() => setOpenTopic(active ? null : `${b.id}:${t}`)}
                      className={`rounded-full border px-2.5 py-1 text-[11.5px] font-bold transition ${
                        active ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-300 bg-white text-slate-800'
                      } ${has && onStartUnit ? 'cursor-pointer hover:border-slate-500' : 'cursor-default opacity-90'}`}
                    >
                      {t}
                    </button>
                  );
                })}
              </div>
              {b.topics.map(t => (openTopic === `${b.id}:${t}` ? <UnitButtons key={t} name={t} /> : null))}
            </div>
          ))}
        </div>
        <p className="mt-2 text-[11px] text-slate-500">細目名を押すと、対応する単元の演習へ進むボタンが出ます。</p>
      </section>

      {/* 単元レベル */}
      <section className={card}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className={h2}>単元ごとの出やすさ（19単元）</h2>
          <div className="inline-flex rounded-lg border border-slate-200 p-0.5 text-[11.5px] font-extrabold" role="tablist">
            {([['honOnly', '本試のみ'], ['honTsuishi', '本試＋追試']] as const).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={basis === id}
                onClick={() => setBasis(id)}
                className={`rounded-md px-2.5 py-1 cursor-pointer ${basis === id ? 'bg-slate-900 text-white' : 'text-slate-600'}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <p className="mt-1 text-[11px] text-slate-500">◎ 最優先 ／ ○ 優先 ／ △ 余裕があれば ／ ▲ 低い。「本試10年」は2017〜2026のうち何年出たか。</p>
        <div className="mt-3 space-y-3">
          {GROUPS.map(g => (
            <div key={g}>
              <div className="mb-1 text-[11px] font-black tracking-wide text-slate-500">{g}</div>
              <div className="overflow-hidden rounded-xl border border-slate-200">
                {YOSO_UNITS.filter(u => u.group === g).map(u => (
                  <div key={u.name} className="grid grid-cols-[28px_1fr_auto] items-center gap-2 border-b border-slate-100 px-2.5 py-2 last:border-b-0 sm:grid-cols-[28px_1fr_auto_auto_auto]">
                    <MarkBadge mark={u[basis]} low={LOW_UNITS.has(u.name)} />
                    <div className="min-w-0">
                      <div className="text-[12.5px] font-bold leading-snug text-slate-900">{u.name}</div>
                      <div className="text-[10.5px] text-slate-500 sm:hidden">
                        本試 {u.honshi10}／直近5年 {u.recent5}／追試 {u.tsuishi9}
                      </div>
                    </div>
                    <span className="hidden text-[11px] text-slate-600 sm:inline">本試10年 <b>{u.honshi10}</b></span>
                    <span className="hidden text-[11px] text-slate-600 sm:inline">直近5年 <b>{u.recent5}</b></span>
                    <span className="hidden text-[11px] text-slate-600 sm:inline">追試9年 <b>{u.tsuishi9}</b></span>
                    {!u.in2026 && <span className="col-start-2 text-[10.5px] font-bold text-slate-400 sm:col-start-auto">2026は出題なし</span>}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 大問別 */}
      <section className={card}>
        <h2 className={h2}>大問ごとの有力な細目</h2>
        <p className="mt-1 text-[11px] text-slate-500">表示中の基準：{basis === 'honOnly' ? '本試のみ' : '本試＋追試'}（上の切り替えと連動）。◎＝上位3、○＝4〜6位、△＝7〜8位。</p>
        <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
          {YOSO_DAIMON.map(d => (
            <div key={d.no} className="rounded-xl border border-slate-200">
              <div className="border-b border-slate-100 bg-slate-50 px-3 py-1.5 text-[12.5px] font-black text-slate-900">
                第{d.no}問 <span className="font-bold text-slate-500">{d.title}</span>
              </div>
              <ol className="divide-y divide-slate-100">
                {d.rows.map(r => {
                  const cell = r[basis];
                  return (
                    <li key={r.rank} className="flex items-center gap-2 px-3 py-1.5">
                      <span className="w-4 shrink-0 text-right text-[11px] font-bold text-slate-400">{r.rank}</span>
                      <MarkBadge mark={cell.mark} />
                      <span className="min-w-0 flex-1 text-[12.5px] font-semibold leading-snug text-slate-800">{cell.name}</span>
                    </li>
                  );
                })}
              </ol>
            </div>
          ))}
        </div>
      </section>

      {/* 細目ランキング */}
      <section className={card}>
        <h2 className={h2}>細目ランキング（上位{YOSO_TOPICS.length}）</h2>
        <p className="mt-1 text-[11px] text-slate-500">数字は 本試10年／直近5年／追試9年 で出た年数。大問は出やすい順。</p>
        <ol className="mt-3 space-y-2">
          {YOSO_TOPICS.map(t => (
            <li key={t.rank} className="rounded-xl border border-slate-200 p-2.5">
              <div className="flex items-start gap-2">
                <span className="w-6 shrink-0 pt-0.5 text-right text-xs font-black text-slate-400">{t.rank}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="text-[13px] font-black leading-snug text-slate-900">{t.name}</span>
                    <span className="text-[10.5px] font-bold text-slate-500">第{t.daimon}問</span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-600">
                    {t.honshi10}/10・{t.recent5}/5・{t.tsuishi9}/9
                    {t.comment ? <span className="text-slate-500">　{t.comment}</span> : null}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1" title="左：本試のみ／右：本試＋追試">
                  <MarkBadge mark={t.honOnly} />
                  <MarkBadge mark={t.honTsuishi} />
                </div>
              </div>
              <div className="pl-8">
                <UnitButtons name={t.name} />
              </div>
            </li>
          ))}
        </ol>
        <p className="mt-2 text-[11px] text-slate-500">右の記号：左が本試のみ、右が本試＋追試。</p>
      </section>
    </div>
  );
}
