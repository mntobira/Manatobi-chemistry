import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ALL_CHEM_CHAPTER_SPECS } from '../src/chemistry/curriculumAdapter';
import { CHEM_MOCK_EXAMS } from '../src/chemistry/materials/mockExams';
import type { ChemSubItem } from '../src/chemistry/types';

type Item = ChemSubItem & { where: string };

const items: Item[] = [
  ...ALL_CHEM_CHAPTER_SPECS.flatMap(ch => ch.problems.flatMap(p => p.subItems.map(s => ({ ...s, where: s.id })))),
  ...CHEM_MOCK_EXAMS.flatMap(e => e.sections.flatMap(sec => sec.items.map(s => ({ ...s, where: s.id })))),
];

const normalized = (text: string) => text.normalize('NFKC').replace(/\s+/g, '');

/** 旧課程の定義・旧名称。まとめプリント（新課程準拠）と食い違うので、戻ってきたら落とす */
const OUTDATED: readonly [string, RegExp][] = [
  ['遷移元素は3〜12族', /3族?[〜~\-–]11族/],
  ['典型元素は1・2族と13〜18族', /12族?[〜~\-–]18族/],
  ['2族はすべてアルカリ土類金属', /(Be|ベリリウム)[^。」]{0,30}(Mg|マグネシウム)[^。」]{0,20}(除く|除いた|アルカリ土類(金属)?(に(は)?(含めない|含まない)|ではない))/],
  ['2族はすべてアルカリ土類金属', /アルカリ土類(金属)?[((](Be|ベリリウム)[,、・](Mg|マグネシウム)(を)?除/],
  ['錯イオンはシアニド・ヒドロキシド', /シアノ(鉄|銀|銅)|ヒドロキソ/],
  ['熱化学は反応エンタルピーで書く', /熱化学方程式/],
  ['18族は貴ガス（旧称は併記のときだけ）', /(?<!貴ガス[（(])希ガス/],
];

/** 段落は書式ごとに文字が分割されているので、つなげてから検査する */
function printText(node: unknown): string {
  if (typeof node === 'string') return `${node}\n`;
  if (Array.isArray(node)) return node.map(printText).join('');
  if (!node || typeof node !== 'object') return '';
  return Object.entries(node)
    .map(([key, value]) =>
      key === 'r' && Array.isArray(value)
        ? `${value.map(run => (run as { t?: string }).t ?? '').join('')}\n`
        : printText(value),
    )
    .join('');
}

const summaryDirs = ['src/chemistry/summaryPrint/units', 'src/components/summary/figures'];
const summarySources: [string, string][] = summaryDirs.flatMap(dir =>
  readdirSync(dir).map(file => {
    const text = readFileSync(`${dir}/${file}`, 'utf8');
    return [file, file.endsWith('.json') ? printText(JSON.parse(text)) : text] as [string, string];
  }),
);

const appSources: [string, string][] = [
  ...ALL_CHEM_CHAPTER_SPECS.map(ch => [ch.id, JSON.stringify(ch)] as [string, string]),
  ...CHEM_MOCK_EXAMS.map(exam => [exam.id, JSON.stringify(exam)] as [string, string]),
  ['wordbook.tsv', readFileSync('src/chemistry/materials/wordbook.tsv', 'utf8')],
  ...summarySources,
];

/** 公開する教材に、特定の学校の試験の話を載せない（このテストにも校名は書かない） */
const NAMED_SCHOOL_EXAM = /[一-龠々ヶ]{2,}(高校|高等学校)の(定期|中間|期末|実力)/;

function hitsOf(rules: readonly [string, RegExp][]): string[] {
  return appSources.flatMap(([where, text]) => {
    const flat = normalized(text);
    return rules
      .filter(([, pattern]) => pattern.test(flat))
      .map(([rule, pattern]) => `${where}: ${rule} … ${flat.match(pattern)![0]}`);
  });
}

describe('問題データの整合性（全問）', () => {
  it('問題IDが重複していない', () => {
    const ids = items.map(item => item.id);
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
  });

  it('正解番号が選択肢の範囲内で、選択肢ごとの解説がそろっている', () => {
    const broken = items.filter(item => {
      const correct = item.multiAnswer ?? [item.answer];
      return (
        correct.some(i => !Number.isInteger(i) || i < 0 || i >= item.choices.length) ||
        item.reasons.length !== item.choices.length ||
        item.answer !== correct[0]
      );
    });
    expect(broken.map(item => item.where)).toEqual([]);
  });

  it('同じ問題の中に同じ選択肢がない', () => {
    const broken = items.filter(item => new Set(item.choices.map(normalized)).size !== item.choices.length);
    expect(broken.map(item => item.where)).toEqual([]);
  });

  it('旧課程の定義・旧名称が残っていない', () => {
    expect(hitsOf(OUTDATED)).toEqual([]);
  });

  it('特定の学校名が載っていない', () => {
    expect(hitsOf([['学校名', NAMED_SCHOOL_EXAM]])).toEqual([]);
  });
});

describe('化学基礎の範囲', () => {
  it('単位格子（化学の範囲）の図を化学基礎の問題・模試で使わない', () => {
    const basic = [
      ...ALL_CHEM_CHAPTER_SPECS.filter((c) => c.id.startsWith('chem_basic')),
      ...CHEM_MOCK_EXAMS.filter((m) => m.examCategory === 'basic'),
    ];
    const used = basic.filter((x) => /crystal-lattices|unitcells/.test(JSON.stringify(x))).map((x) => x.id);
    expect(used).toEqual([]);
  });
});
