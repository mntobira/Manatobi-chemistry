import { useMemo, useState } from 'react';
import { ALL_CHEM_CHAPTER_SPECS } from '../chemistry/curriculumAdapter';
import { chapterIdOfProblem, groupKyotsuByExam, KYOTSU_COVERAGE, KYOTSU_THEME_FREQUENCY } from '../chemistry/kyotsuCoverage';
import type { ChemCourseId } from '../chemistry/config';

/** 共通テスト（全分野）の論点 → アプリ内の問題。問題を押すとその単元を開く。 */
export default function KyotsuCoverageSection({ onStartUnit }: { onStartUnit?: (course: ChemCourseId, chapterId: string) => void }) {
  const groups = useMemo(() => groupKyotsuByExam(), []);
  const titles = useMemo(
    () => new Map(ALL_CHEM_CHAPTER_SPECS.flatMap(c => c.problems.map(p => [p.id, p.title] as const))),
    [],
  );
  const [openExam, setOpenExam] = useState<string | null>(null);

  return (
    <section className="space-y-2.5" data-kyotsu-coverage>
      <div className="rounded-2xl border border-teal-200 bg-teal-50/70 p-4 sm:p-5">
        <h2 className="text-sm font-black text-teal-950 sm:text-base">
          共通テスト 化学・化学基礎（令和6〜8年度 本試験・追試験）の論点 {KYOTSU_COVERAGE.length} 件 × アプリ内の問題
        </h2>
        <p className="mt-1.5 text-xs font-semibold leading-relaxed text-teal-900/85">
          公式の問題冊子12冊について、各設問の冒頭文などを手がかりに論点を整理し、近い論点を練習できる問題を紐づけました。論点名は自作の見出しで、問題は過去問の転載ではありません。
          形式・数値・難度は本番と同じではないため、仕上げは大学入試センターの過去問で確認してください。
        </p>
      </div>
      <details className="rounded-2xl border border-slate-200 bg-white px-4 py-3" data-kyotsu-analysis>
        <summary className="cursor-pointer text-sm font-black text-slate-900">よく出るテーマ（化学6冊中の冊数）</summary>
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {KYOTSU_THEME_FREQUENCY.map(([theme, n]) => (
            <li key={theme} className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700">{theme} {n}/6</li>
          ))}
        </ul>
        <p className="mt-2 text-[11px] font-semibold leading-relaxed text-slate-500">本文のキーワードによる集計の目安で、配点の割合や今後の出題を示すものではありません。</p>
      </details>
      {groups.map(group => {
        const open = openExam === group.label;
        return (
          <article key={group.label} className="overflow-hidden rounded-2xl border border-slate-200 bg-white" data-kyotsu-exam={group.label}>
            <button
              type="button"
              onClick={() => setOpenExam(open ? null : group.label)}
              aria-expanded={open}
              className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left cursor-pointer hover:bg-slate-50"
            >
              <span className="text-sm font-black text-slate-900">{group.label}</span>
              <span className="shrink-0 rounded-full bg-teal-700 px-2.5 py-1 text-[11px] font-black text-white">
                {open ? '閉じる' : `${group.entries.length}件`}
              </span>
            </button>
            {open && (
              <ul className="space-y-1.5 border-t border-slate-100 bg-slate-50/60 px-3 py-3">
                {group.entries.map(entry => (
                  <li key={entry.no} className="rounded-xl border border-slate-200 bg-white px-3 py-2">
                    <p className="text-xs font-bold leading-snug text-slate-800">
                      <span className="mr-2 rounded-md bg-slate-800 px-1.5 py-0.5 text-[10.5px] font-black text-white">{entry.no}</span>
                      {entry.topic}
                    </p>
                    <div className="mt-1.5 flex flex-col gap-1">
                      {entry.problemIds.map(id => {
                        const chapterId = chapterIdOfProblem(id);
                        return (
                          <button
                            key={id}
                            type="button"
                            disabled={!onStartUnit}
                            onClick={() => onStartUnit?.(chapterId.replace(/_ch\d+$/, '') as ChemCourseId, chapterId)}
                            data-kyotsu-problem={id}
                            className="rounded-lg border border-teal-100 bg-teal-50 px-2 py-1 text-left text-[11px] font-semibold leading-snug text-teal-900 cursor-pointer hover:bg-teal-100"
                          >
                            {titles.get(id)} →
                          </button>
                        );
                      })}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </article>
        );
      })}
    </section>
  );
}
