/**
 * 実戦通し模試（ChemMockExam）の純粋ロジック。
 * 表示（3画面）から切り離し、保存・採点・並び替えだけを扱う。
 * 文字列や計算は分割前と同一（挙動を変えない）。
 */
import type { ChemCourseId } from '../../chemistry/config';
import type { ChemDifficultyLevel, ChemMockExamSpec, ChemMockItem, ChemMockSection } from '../../chemistry/types';
import {
  emptyMockState,
  mockStorageKey,
  parseMockState,
  type MockProgressState,
} from '../../chemistry/mockProgress';
import { MOCK_CHOICE_REV } from '../../chemistry/mockChoiceOrder';
import { isAnswered as isItemAnswered, isPickedCorrect, nextPicked } from '../../chemistry/multiSelect';
import { safeLocalStorage } from '../../utils/safeLocalStorage';

export type MockExamKind = 'written' | 'listening';

const KATAKANA_SLOTS = [
  'ア', 'イ', 'ウ', 'エ', 'オ',
  'カ', 'キ', 'ク', 'ケ', 'コ',
  'サ', 'シ', 'ス', 'セ', 'ソ',
  'タ', 'チ', 'ツ', 'テ', 'ト',
] as const;

export const CIRCLED_NUMS = ['①', '②', '③', '④', '⑤', '⑥'] as const;

export const DIFFICULTY_META: Record<
  ChemDifficultyLevel | 'basic' | 'kyotsu' | 'nijii',
  { label: string; className: string }
> = {
  foundation: { label: '★基礎（A問題・必答）', className: 'bg-sky-100 text-sky-900 border-sky-300' },
  kyotsu_standard: { label: '★★共テ標準（B問題）', className: 'bg-amber-100 text-amber-950 border-amber-300' },
  kyotsu_2ji: { label: '★★★満点・2次（C問題）', className: 'bg-purple-100 text-purple-950 border-purple-300' },
  basic: { label: '★基礎（A問題・必答）', className: 'bg-sky-100 text-sky-900 border-sky-300' },
  kyotsu: { label: '★★共テ標準（B問題）', className: 'bg-amber-100 text-amber-950 border-amber-300' },
  nijii: { label: '★★★満点・2次（C問題）', className: 'bg-purple-100 text-purple-950 border-purple-300' },
};

export function recommendCourseForSection(exam: ChemMockExamSpec, sec: ChemMockSection, sectionIndex: number): ChemCourseId {
  if (exam.examCategory === 'basic') {
    return sectionIndex === 0 ? 'chem_basic_matter' : 'chem_basic_change';
  }
  const t = `${sec.title} ${sec.leadText ?? ''}`;
  if (/(高分子|酵素|ペプチド|ナイロン|ポリ|イオン交換|糖|核酸|ゴム)/.test(t) || sectionIndex === 4) {
    return 'chem_polymer';
  }
  if (/(芳香族|有機|エステル|アルケン|サリチル|フェノール|オゾン|ラクトン|アミン)/.test(t) || sectionIndex === 3) {
    return 'chem_organic';
  }
  if (/(無機|錯|沈殿|気体|工業|鉄鉱石|脱硫|ケイ素|ヨウ素|ハーバー|接触法)/.test(t) && sectionIndex === 2) {
    return 'chem_inorganic';
  }
  return 'chem_theory';
}

export interface FlatMockEntry {
  section: ChemMockSection;
  sectionIndex: number;
  item: ChemMockItem;
  globalNo: number;
  markSlot: string;
}

export function readMock(uid: string): MockProgressState {
  try {
    const ls = safeLocalStorage();
    return ls ? parseMockState(ls.getItem(mockStorageKey(uid))) : emptyMockState();
  } catch {
    return emptyMockState();
  }
}

export function writeMock(uid: string, next: MockProgressState): void {
  try {
    safeLocalStorage()?.setItem(mockStorageKey(uid), JSON.stringify({ ...next, choiceRev: MOCK_CHOICE_REV }));
  } catch {
    /* ignore quota errors */
  }
}

export function flattenExam(exam: ChemMockExamSpec): FlatMockEntry[] {
  const out: FlatMockEntry[] = [];
  let n = 1;
  exam.sections.forEach((sec, sectionIndex) => {
    for (const item of sec.items) {
      const slot = item.markSlot || KATAKANA_SLOTS[n - 1] || String(n);
      out.push({ section: sec, sectionIndex, item, globalNo: n++, markSlot: slot });
    }
  });
  return out;
}

/** 解答 state を更新する（単一選択は上書き・複数選択はトグル） */
export function withPicked(
  prev: Record<string, number>,
  item: ChemMockItem,
  idx: number,
): Record<string, number> {
  const next = nextPicked(item, prev[item.id], idx);
  const out = { ...prev };
  if (next === undefined) delete out[item.id];
  else out[item.id] = next;
  return out;
}

export function scoreChemMock(exam: ChemMockExamSpec, answers: Record<string, number>) {
  let earnedPoints = 0;
  let totalPoints = 0;
  let correctCount = 0;
  let totalCount = 0;
  let answeredCount = 0;

  const sectionScores = exam.sections.map(sec => {
    let secPts = 0;
    let secMax = 0;
    let secCorrect = 0;
    for (const item of sec.items) {
      totalCount += 1;
      totalPoints += item.points;
      secMax += item.points;
      const picked = answers[item.id];
      if (isItemAnswered(item, picked)) {
        answeredCount += 1;
        if (isPickedCorrect(item, picked)) {
          earnedPoints += item.points;
          secPts += item.points;
          correctCount += 1;
          secCorrect += 1;
        }
      }
    }
    return {
      id: sec.id,
      daimonLabel: sec.daimonLabel,
      title: sec.title,
      recommendedMinutes: sec.recommendedMinutes,
      earnedPoints: secPts,
      maxPoints: secMax,
      correctCount: secCorrect,
      itemCount: sec.items.length,
    };
  });

  return {
    earnedPoints,
    totalPoints,
    correctCount,
    totalCount,
    answeredCount,
    unansweredCount: totalCount - answeredCount,
    pct: totalPoints > 0 ? Math.round((earnedPoints / totalPoints) * 100) : 0,
    sectionScores,
  };
}
