/*
 * 単元ごとの「実際に出たもの」（2026-12-29）。
 * 既存の台帳（共テ 令和6〜8年度・無機のセンター試験）を単元で引くだけ。新しい論点は作らない。
 */
import { CENTER_COVERAGE } from './centerCoverage';
import { chapterIdOfProblem, KYOTSU_COVERAGE } from './kyotsuCoverage';

export interface ExamHistoryRow {
  year: number;
  /** 例：R8本／2019本 */
  tag: string;
  kind: '共テ' | 'センター';
  topic: string;
  /** いま解いた問題で練習できる論点 */
  here: boolean;
}

export function examHistoryOf(chapterId: string, problemId?: string): ExamHistoryRow[] {
  const basic = chapterId.startsWith('chem_basic_');
  const kyotsu: ExamHistoryRow[] = KYOTSU_COVERAGE
    // 化学基礎の単元には、化学の試験の論点を混ぜない
    .filter((e) => (e.subject === '化学基礎') === basic && e.problemIds.some((id) => chapterIdOfProblem(id) === chapterId))
    .map((e) => ({
      year: 2018 + e.reiwa, tag: `R${e.reiwa}${e.exam}`, kind: '共テ' as const, topic: e.topic,
      here: Boolean(problemId && e.problemIds.includes(problemId)),
    }));
  const center: ExamHistoryRow[] = CENTER_COVERAGE
    .filter((e) => e.chapterId === chapterId)
    .map((e) => ({
      year: e.year, tag: `${e.year}${e.exam}`, kind: 'センター' as const, topic: e.topic,
      here: Boolean(problemId && e.problemIds.includes(problemId)),
    }));
  return [...kyotsu, ...center].sort((a, b) => Number(b.here) - Number(a.here) || b.year - a.year);
}
