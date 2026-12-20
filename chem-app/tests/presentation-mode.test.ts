import { describe, expect, it } from 'vitest';
import { ALL_CHEM_CHAPTER_SPECS, chemProblemToCurriculum } from '../src/chemistry/curriculumAdapter';
import { chemModeMetrics, chemPresentationMode } from '../src/chemistry/presentationMode';
import type { Problem } from '../src/types/curriculum';

type Probe = Pick<Problem, 'text' | 'imageUrl' | 'chemFigures' | 'chemDataTable' | 'subQuestions'>;

function sub(over: Record<string, unknown> = {}) {
  return {
    id: 's1',
    type: 'multiple_choice',
    label: '1　次のうち正しいものを選べ。',
    options: ['1', '2', '3', '4'],
    optionTexts: ['水は100℃で沸騰する', '氷は水に沈む', '鉄は磁石につく', 'ヘリウムは燃える'],
    ...over,
  };
}
const probe = (over: Partial<Probe> & Record<string, unknown> = {}): Probe =>
  ({ text: '【短い問題】\n次の記述の正誤を答えよ。', subQuestions: [sub()], ...over }) as unknown as Probe;

describe('化学の演習UIモード判定（従来デッキ / 英文解釈型）', () => {
  it('短い文・4択の正誤問題は従来のデッキ表示', () => {
    expect(chemPresentationMode(probe())).toBe('deck');
  });

  it('図があり本文もある問題は読解型（本文と図を同時に大きく見る）', () => {
    const p = probe({
      text: '【状態図】\n' + '図1は純物質の圧力と温度の状態図であり、実線の融解曲線と破線の融解曲線を示している。三重点と臨界点を図から読み取り、沸点と融点の圧力依存性を考えよ。',
      chemFigures: [{ url: '/x.png', label: '図1', caption: '' }],
    });
    expect(chemModeMetrics(p).hasVisual).toBe(true);
    expect(chemPresentationMode(p)).toBe('reading');
  });

  it('本文が長い問題は読解型', () => {
    expect(chemPresentationMode(probe({ text: '【長文】\n' + 'あ'.repeat(240) }))).toBe('reading');
  });

  it('選択式以外（記述・並べ替え）が混ざる問題は常に従来表示', () => {
    const p = probe({
      text: '【長文】\n' + 'あ'.repeat(400),
      subQuestions: [sub(), sub({ id: 's2', type: 'fill_in' })],
    });
    expect(chemModeMetrics(p).allMultipleChoice).toBe(false);
    expect(chemPresentationMode(p)).toBe('deck');
  });

  it('小問なしは従来表示（安全側）', () => {
    expect(chemPresentationMode(probe({ subQuestions: [] }))).toBe('deck');
  });

  it('PCでは小問が2つ以上なら読解型にして右ペインの縦溢れを防ぐ', () => {
    const p = probe({ subQuestions: [sub({ id: 's1' }), sub({ id: 's2' })] });
    expect(chemPresentationMode(p, { desktop: true })).toBe('reading');
    expect(chemPresentationMode(p)).toBe('deck');
  });

  it('実データ：問題文の先頭に管理用タイトルを付けない', () => {
    const keep = new Set(['chem_basic_change_ch16_p2', 'chem_polymer_ch11_p2']);
    let count = 0;
    for (const spec of ALL_CHEM_CHAPTER_SPECS) {
      for (const prob of spec.problems) {
        count++;
        const converted = chemProblemToCurriculum(prob);
        if (!keep.has(converted.id)) {
          expect(converted.text.trimStart().startsWith('【')).toBe(false);
        }
      }
    }
    expect(count).toBeGreaterThanOrEqual(454);
  });

  it('実データ：短文はデッキ、長文・図表は読解型に振り分ける', () => {
    const counts = { deck: 0, reading: 0 };
    for (const spec of ALL_CHEM_CHAPTER_SPECS) {
      for (const prob of spec.problems) counts[chemPresentationMode(chemProblemToCurriculum(prob))]++;
    }
    const total = counts.deck + counts.reading;
    expect(total).toBeGreaterThanOrEqual(454);
    expect(counts.deck / total).toBeGreaterThan(0.1);
    expect(counts.reading / total).toBeGreaterThan(0.25);
    expect(counts.reading + counts.deck).toBe(total);
  });
});
