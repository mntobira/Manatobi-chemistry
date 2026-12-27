/**
 * まとめプリント（化学基礎の定期テスト対策と、化学の理論化学・無機化学・有機化学・高分子化合物）の単元と、アプリの演習単元の対応表。
 * 値の順に連結して、まとめプリントの「ページ」として左右ボタンで行き来できる。
 * 本文は src/chemistry/summaryPrint/units/*.json を単元ごとに遅延読み込みする。
 * 化学基礎・無機は docx の文字起こし、理論・有機・高分子は scripts/summary-print/content/*.txt から生成する。
 */
import type { SummaryPrintUnit, SummaryUnitData } from './summaryPrint.types';

const UNIT_LIST: readonly SummaryPrintUnit[] = [
  { id: 'm1-1', part: '物質の構成', title: '純物質と混合物' },
  { id: 'm1-2a', part: '物質の構成', title: '物質の分離・精製法・区別（方法・操作・用途）' },
  { id: 'm1-2b', part: '物質の構成', title: '同素体・炎色反応・成分元素の検出' },
  { id: 'm1-3', part: '物質の構成', title: '粒子の熱運動と物質の三態' },
  { id: 'm2-1a', part: '物質の構成粒子', title: '原子の構造・質量数と放射性同位体' },
  { id: 'm2-1b', part: '物質の構成粒子', title: '周期表と周期律・電子配置' },
  { id: 'm2-2', part: '物質の構成粒子', title: 'イオン' },
  { id: 'm2-3', part: '物質の構成粒子', title: 'イオン生成とエネルギー' },
  { id: 'm2-4', part: '物質の構成粒子', title: '原子の大きさとイオンの大きさ' },
  { id: 'm3-1', part: '化学結合', title: '結合の種類' },
  { id: 'm3-2', part: '化学結合', title: '結晶の種類と性質' },
  { id: 'm3-3', part: '化学結合', title: '分子の相互作用と性質' },
  { id: 'c1-1', part: '物質量と化学反応式', title: '物質量' },
  { id: 'c1-2', part: '物質量と化学反応式', title: '化学反応式とイオン反応式の作り方' },
  { id: 'c1-3', part: '物質量と化学反応式', title: '濃度' },
  { id: 'c2-1', part: '酸と塩基', title: '酸と塩基の定義' },
  { id: 'c2-2', part: '酸と塩基', title: '酸と塩基の強さ' },
  { id: 'c2-3', part: '酸と塩基', title: 'pHについて' },
  { id: 'c2-4', part: '酸と塩基', title: '中和とは何か' },
  { id: 'c2-5', part: '酸と塩基', title: '塩の分類' },
  { id: 'c2-6', part: '酸と塩基', title: '中和と中和滴定の計算方法' },
  { id: 'c2-7', part: '酸と塩基', title: '中和滴定の道具と方法' },
  { id: 'c2-8', part: '酸と塩基', title: '滴定曲線と二段階滴定' },
  { id: 'c3-1', part: '酸化還元反応', title: '酸化還元反応とは何か' },
  { id: 'c3-2', part: '酸化還元反応', title: '半反応式と酸化還元反応の反応式の作り方' },
  { id: 'c3-3', part: '酸化還元反応', title: '酸化剤と還元剤の量的関係' },
  { id: 'c3-4', part: '酸化還元反応', title: '酸化力と還元力としての強さ' },
  { id: 'c3-5', part: '酸化還元反応', title: '電池' },
  { id: 'c3-6', part: '酸化還元反応', title: '金属との反応' },
  // 化学 理論化学
  { id: 't1-1', part: '理論・気体', title: '気体の法則と状態方程式' },
  { id: 't1-2', part: '理論・気体', title: '分圧・水上置換・燃焼の圧力' },
  { id: 't1-3', part: '理論・気体', title: '蒸気圧・気液平衡・状態図' },
  { id: 't1-4', part: '理論・気体', title: '実在気体と理想気体' },
  { id: 't2-1', part: '理論・結晶', title: '金属結晶' },
  { id: 't2-2', part: '理論・結晶', title: 'イオン結晶とダイヤモンド型' },
  { id: 't3-1', part: '理論・溶液', title: '固体と気体の溶解度' },
  { id: 't3-2', part: '理論・溶液', title: '蒸気圧降下・沸点上昇・凝固点降下' },
  { id: 't3-3', part: '理論・溶液', title: '浸透圧と逆浸透' },
  { id: 't3-4', part: '理論・溶液', title: 'コロイド' },
  { id: 't4-1', part: '理論・反応と熱と速さ', title: '反応エンタルピーと結合エネルギー' },
  { id: 't4-2', part: '理論・反応と熱と速さ', title: 'エントロピーと自発変化' },
  { id: 't4-3', part: '理論・反応と熱と速さ', title: '反応速度と活性化エネルギー' },
  { id: 't4-4', part: '理論・反応と熱と速さ', title: '一次反応と半減期・アレニウスの式' },
  { id: 't5-1', part: '理論・化学平衡', title: '平衡定数と平衡の移動' },
  { id: 't5-2', part: '理論・化学平衡', title: '電離平衡・緩衝液・塩' },
  { id: 't5-3', part: '理論・化学平衡', title: '半中和点・多段階電離・希釈' },
  { id: 't5-4', part: '理論・化学平衡', title: '溶解度積' },
  { id: 't6-1', part: '理論・電気化学', title: '電池' },
  { id: 't6-2', part: '理論・電気化学', title: '電気分解とファラデーの法則' },
  { id: 't6-3', part: '理論・電気化学', title: '工業的な電解（膜法・銅の精錬）' },
  // 無機化学（２年生 ２学期 期末テストの完全対策プリント）
  { id: 'n1-1', part: '無機・非金属元素', title: '水素と貴ガス' },
  { id: 'n1-2', part: '無機・非金属元素', title: 'ハロゲン' },
  { id: 'n1-3', part: '無機・非金属元素', title: '酸素と硫黄（16族）' },
  { id: 'n2-1', part: '無機・非金属元素', title: '窒素とリン（15族）' },
  { id: 'n2-2', part: '無機・非金属元素', title: '炭素とケイ素（14族）' },
  { id: 'n3-1', part: '無機・典型金属元素', title: 'アルカリ金属（1族）' },
  { id: 'n3-2', part: '無機・典型金属元素', title: '2族元素' },
  { id: 'n3-3', part: '無機・典型金属元素', title: '両性元素と製錬・めっき' },
  { id: 'n4-1', part: '無機・遷移元素', title: '鉄' },
  { id: 'n4-2', part: '無機・遷移元素', title: '銅・銀（11族）' },
  { id: 'n4-3', part: '無機・遷移元素', title: 'クロム・マンガンと合金' },
  { id: 'n4-4', part: '無機・総まとめ', title: '化学反応式の15パターン' },
  { id: 'n5-1', part: '無機・総まとめ', title: '気体の実験室製法と発生装置' },
  { id: 'n5-2', part: '無機・総まとめ', title: '沈殿生成の組み合わせ' },
  { id: 'n5-3', part: '無機・総まとめ', title: '錯イオン' },
  { id: 'n5-4', part: '無機・総まとめ', title: '陽イオンの系統分析と陰イオンの検出' },
  { id: 'n5-5', part: '無機・総まとめ', title: '色のまとめ' },
  { id: 'n5-6', part: '無機・総まとめ', title: '8大工業的製法' },
  { id: 'o1-1', part: '有機・脂肪族炭化水素', title: '有機化合物の特徴と元素分析' },
  { id: 'o1-2', part: '有機・脂肪族炭化水素', title: '不飽和度と異性体' },
  { id: 'o1-3', part: '有機・脂肪族炭化水素', title: 'アルカンと置換反応' },
  { id: 'o1-4', part: '有機・脂肪族炭化水素', title: 'アルケン・アルキン' },
  { id: 'o1-5', part: '有機・脂肪族炭化水素', title: '石油の分留と利用' },
  { id: 'o2-1', part: '有機・酸素を含む脂肪族', title: 'アルコールとエーテル' },
  { id: 'o2-2', part: '有機・酸素を含む脂肪族', title: 'アルデヒドとケトン' },
  { id: 'o2-3', part: '有機・酸素を含む脂肪族', title: 'カルボン酸' },
  { id: 'o2-4', part: '有機・酸素を含む脂肪族', title: 'エステル' },
  { id: 'o2-5', part: '有機・酸素を含む脂肪族', title: '油脂とセッケン' },
  { id: 'o3-1', part: '有機・芳香族化合物', title: 'ベンゼンと芳香族炭化水素' },
  { id: 'o3-2', part: '有機・芳香族化合物', title: 'フェノール類' },
  { id: 'o3-3', part: '有機・芳香族化合物', title: 'サリチル酸' },
  { id: 'o3-4', part: '有機・芳香族化合物', title: 'アニリンとアゾ化合物' },
  { id: 'o3-5', part: '有機・芳香族化合物', title: '芳香族の異性体' },
  { id: 'o4-1', part: '有機・分離と構造決定', title: '抽出分離' },
  { id: 'o4-2', part: '有機・分離と構造決定', title: '医薬品と染料' },
  { id: 'o4-3', part: '有機・分離と構造決定', title: '構造決定' },
  { id: 'p1-1', part: '高分子・天然高分子化合物', title: '単糖類と二糖類' },
  { id: 'p1-2', part: '高分子・天然高分子化合物', title: '多糖類と繊維' },
  { id: 'p1-3', part: '高分子・天然高分子化合物', title: 'アミノ酸' },
  { id: 'p1-4', part: '高分子・天然高分子化合物', title: 'ペプチドとタンパク質' },
  { id: 'p1-5', part: '高分子・天然高分子化合物', title: '酵素と化学発光' },
  { id: 'p1-6', part: '高分子・天然高分子化合物', title: '核酸' },
  { id: 'p2-1', part: '高分子・合成高分子化合物', title: '合成繊維' },
  { id: 'p2-2', part: '高分子・合成高分子化合物', title: 'ビニロンとポリイミド' },
  { id: 'p2-3', part: '高分子・合成高分子化合物', title: '合成樹脂' },
  { id: 'p2-4', part: '高分子・合成高分子化合物', title: 'ゴム' },
  { id: 'p2-5', part: '高分子・合成高分子化合物', title: '機能性高分子とイオン交換樹脂' },
];

export const SUMMARY_PRINT_UNITS: readonly SummaryPrintUnit[] = UNIT_LIST;

const MATTER = 'chem_basic_matter_ch';
const CHANGE = 'chem_basic_change_ch';
const THEORY = 'chem_theory_ch';
const INORGANIC = 'chem_inorganic_ch';
const ORGANIC = 'chem_organic_ch';
const POLYMER = 'chem_polymer_ch';

const RAW: Record<string, readonly string[]> = {
  // ── 化学基礎① 物質の構成 ──
  [`${MATTER}01`]: ['m1-1'],
  [`${MATTER}02`]: ['m1-2a'],
  [`${MATTER}03`]: ['m1-2b'],
  [`${MATTER}04`]: ['m1-3'],
  [`${MATTER}05`]: ['m2-1a', 'm2-2'],
  [`${MATTER}06`]: ['m2-1b'],
  [`${MATTER}07`]: ['m2-3', 'm2-4'],
  [`${MATTER}08`]: ['m3-2'],
  [`${MATTER}09`]: ['m3-1'],
  [`${MATTER}10`]: ['m3-3'],
  [`${MATTER}11`]: ['m3-2'],
  [`${MATTER}12`]: ['m3-2', 'm1-3'],
  [`${MATTER}13`]: ['m1-2a'],
  [`${MATTER}14`]: ['m2-1a'],
  [`${MATTER}15`]: ['m1-2b'],
  [`${MATTER}16`]: ['m1-2a'],
  [`${MATTER}17`]: ['m3-2', 'm3-3'],
  [`${MATTER}18`]: ['m3-2', 'm3-3'],
  [`${MATTER}19`]: ['m2-1a', 'm2-2'],
  [`${MATTER}20`]: ['m1-2a'],
  [`${MATTER}21`]: ['m1-2b'],
  [`${MATTER}22`]: ['m3-2'],
  [`${MATTER}23`]: ['m1-2a'],
  [`${MATTER}24`]: ['m1-2b', 'm2-4'],
  [`${MATTER}25`]: ['m3-1', 'm3-2'],
  // ── 化学基礎② 物質の変化 ──
  [`${CHANGE}01`]: ['c1-1'],
  [`${CHANGE}02`]: ['c1-1'],
  [`${CHANGE}03`]: ['c1-2'],
  [`${CHANGE}04`]: ['c1-3'],
  [`${CHANGE}05`]: ['c2-1', 'c2-2'],
  [`${CHANGE}06`]: ['c2-3'],
  [`${CHANGE}07`]: ['c2-4', 'c2-5'],
  [`${CHANGE}08`]: ['c2-7'],
  [`${CHANGE}09`]: ['c2-6'],
  [`${CHANGE}10`]: ['c2-8'],
  [`${CHANGE}11`]: ['c3-1'],
  [`${CHANGE}12`]: ['c3-2', 'c3-3'],
  [`${CHANGE}13`]: ['c3-4', 'c3-6'],
  [`${CHANGE}14`]: ['c3-5'],
  [`${CHANGE}15`]: ['c3-3'],
  [`${CHANGE}16`]: ['c1-2'],
  [`${CHANGE}17`]: ['c1-2'],
  [`${CHANGE}18`]: ['c2-7'],
  [`${CHANGE}19`]: ['c2-8'],
  [`${CHANGE}20`]: ['c3-5', 'c3-6'],
  [`${CHANGE}21`]: ['c2-6'],
  [`${CHANGE}22`]: ['c2-3'],
  [`${CHANGE}23`]: ['c3-3'],
  [`${CHANGE}24`]: ['c2-6'],
  [`${CHANGE}25`]: ['c2-8'],
  [`${CHANGE}26`]: ['c1-3'],
  [`${CHANGE}27`]: ['c3-5'],
  [`${CHANGE}28`]: ['c3-3'],
  // ── 化学 理論化学 ──
  [`${THEORY}01`]: ['t1-1'],
  [`${THEORY}02`]: ['t1-2'],
  [`${THEORY}03`]: ['t1-3'],
  [`${THEORY}04`]: ['t1-4'],
  [`${THEORY}05`]: ['t2-1'],
  [`${THEORY}06`]: ['t2-2'],
  [`${THEORY}07`]: ['t3-1'],
  [`${THEORY}08`]: ['t3-2', 't3-3'],
  [`${THEORY}09`]: ['t3-4'],
  [`${THEORY}10`]: ['t4-1'],
  [`${THEORY}11`]: ['t4-3'],
  [`${THEORY}12`]: ['t5-1'],
  [`${THEORY}13`]: ['t5-2'],
  [`${THEORY}14`]: ['t5-4'],
  [`${THEORY}15`]: ['t6-1'],
  [`${THEORY}16`]: ['t6-2', 't6-3'],
  [`${THEORY}17`]: ['t4-3', 't3-2'],
  [`${THEORY}18`]: ['t4-2'],
  [`${THEORY}19`]: ['t5-3'],
  [`${THEORY}20`]: ['t3-3', 't3-2', 't3-1'],
  [`${THEORY}21`]: ['t5-3', 't1-2'],
  [`${THEORY}22`]: ['t4-4'],
  [`${THEORY}23`]: ['t6-2'],
  [`${THEORY}24`]: ['t2-1', 't1-2'],
  [`${THEORY}25`]: ['t3-3'],
  [`${THEORY}26`]: ['t4-4', 't5-1'],
  [`${THEORY}27`]: ['t6-1'],
  [`${THEORY}28`]: ['t1-3', 't1-4'],
  [`${THEORY}29`]: ['t1-4', 't3-1'],
  [`${THEORY}30`]: ['t1-3', 't5-3'],
  [`${THEORY}31`]: ['t4-1'],
  [`${THEORY}32`]: ['t1-3', 't3-1'],
  // ── 化学 無機化学 ──
  [`${INORGANIC}01`]: ['n1-1', 'n1-2'],
  [`${INORGANIC}02`]: ['n1-3'],
  [`${INORGANIC}03`]: ['n2-1'],
  [`${INORGANIC}04`]: ['n2-2'],
  [`${INORGANIC}05`]: ['n5-1'],
  [`${INORGANIC}06`]: ['n3-1'],
  [`${INORGANIC}07`]: ['n3-2'],
  [`${INORGANIC}08`]: ['n3-3'],
  [`${INORGANIC}09`]: ['n4-1'],
  [`${INORGANIC}10`]: ['n4-2', 'n5-3'],
  [`${INORGANIC}11`]: ['n4-3'],
  [`${INORGANIC}12`]: ['n5-4'],
  [`${INORGANIC}13`]: ['n4-4'],
  [`${INORGANIC}14`]: ['n5-5', 'n5-3'],
  [`${INORGANIC}15`]: ['n5-4'],
  [`${INORGANIC}16`]: ['n2-2'],
  [`${INORGANIC}17`]: ['n1-2', 'n2-1'],
  [`${INORGANIC}18`]: ['n5-3', 'n4-1'],
  [`${INORGANIC}19`]: ['n4-3', 'n3-3', 'n5-6'],
  [`${INORGANIC}20`]: ['n5-2'],
  [`${INORGANIC}21`]: ['n1-2'],
  [`${INORGANIC}22`]: ['n5-2', 'n5-5'],
  [`${INORGANIC}23`]: ['n5-3', 'n5-5', 'n4-1'],
  [`${INORGANIC}24`]: ['n5-6'],
  [`${INORGANIC}25`]: ['n5-4', 'n5-2'],
  [`${INORGANIC}26`]: ['n4-3'],
  [`${INORGANIC}27`]: ['n5-1'],
  [`${INORGANIC}28`]: ['n5-6'],
  [`${ORGANIC}01`]: ['o1-1', 'o1-2'],
  [`${ORGANIC}02`]: ['o1-3'],
  [`${ORGANIC}03`]: ['o1-4'],
  [`${ORGANIC}04`]: ['o2-1'],
  [`${ORGANIC}05`]: ['o2-2'],
  [`${ORGANIC}06`]: ['o2-3'],
  [`${ORGANIC}07`]: ['o2-4', 'o2-5'],
  [`${ORGANIC}08`]: ['o3-1'],
  [`${ORGANIC}09`]: ['o3-2'],
  [`${ORGANIC}10`]: ['o3-3'],
  [`${ORGANIC}11`]: ['o3-4'],
  [`${ORGANIC}12`]: ['o4-1'],
  [`${ORGANIC}13`]: ['o1-4'],
  [`${ORGANIC}14`]: ['o2-3', 'o1-1'],
  [`${ORGANIC}15`]: ['o4-2', 'o3-4'],
  [`${ORGANIC}16`]: ['o1-5'],
  [`${ORGANIC}17`]: ['o4-3'],
  [`${ORGANIC}18`]: ['o2-4'],
  [`${ORGANIC}19`]: ['o3-5', 'o3-1'],
  [`${ORGANIC}20`]: ['o2-4', 'o4-3'],
  [`${ORGANIC}21`]: ['o1-5', 'o3-1'],
  [`${ORGANIC}22`]: ['o2-5', 'o4-1', 'o1-1'],
  [`${ORGANIC}23`]: ['o3-5', 'o4-1'],
  [`${ORGANIC}24`]: ['o3-3', 'o4-1'],
  [`${ORGANIC}25`]: ['o3-4', 'o4-1'],
  [`${ORGANIC}26`]: ['o2-5'],
  [`${POLYMER}01`]: ['p1-1'],
  [`${POLYMER}02`]: ['p1-2'],
  [`${POLYMER}03`]: ['p1-3'],
  [`${POLYMER}04`]: ['p1-4', 'p1-5'],
  [`${POLYMER}05`]: ['p1-6'],
  [`${POLYMER}06`]: ['p2-1', 'p2-2'],
  [`${POLYMER}07`]: ['p2-3', 'p2-5'],
  [`${POLYMER}08`]: ['p2-4', 'p2-5'],
  [`${POLYMER}09`]: ['p1-1'],
  [`${POLYMER}10`]: ['p2-3'],
  [`${POLYMER}11`]: ['p1-5', 'p2-4'],
  [`${POLYMER}12`]: ['p2-2'],
  [`${POLYMER}13`]: ['p1-4', 'p1-5'],
  [`${POLYMER}14`]: ['p1-4'],
  [`${POLYMER}15`]: ['p2-4', 'p2-5'],
  [`${POLYMER}16`]: ['p1-4', 'p1-3'],
  [`${POLYMER}17`]: ['p2-2', 'p2-1'],
  [`${POLYMER}18`]: ['p1-2', 'p2-5'],
  [`${POLYMER}19`]: ['p1-3', 'p1-4'],
  [`${POLYMER}20`]: ['p1-5', 'p2-5'],
  [`${POLYMER}21`]: ['p2-5', 'p1-6'],
  [`${POLYMER}22`]: ['p2-2', 'p2-5'],
};

const BY_ID = new Map<string, SummaryPrintUnit>(UNIT_LIST.map(u => [u.id, u]));

/** 演習単元 id に対応する docx 単元（なければ空配列） */
export function getSummaryPrintUnits(chapterId: string): readonly SummaryPrintUnit[] {
  const ids = RAW[chapterId];
  if (!ids) return [];
  return ids.map(id => BY_ID.get(id)).filter((u): u is SummaryPrintUnit => Boolean(u));
}

export function hasSummaryPrint(chapterId: string): boolean {
  return getSummaryPrintUnits(chapterId).length > 0;
}

/** 文字起こしデータ（単元ごとに別ファイル・必要になった時に読み込む） */
const UNIT_LOADERS = import.meta.glob<{ default: SummaryUnitData }>('./summaryPrint/units/*.json');

export async function loadSummaryUnit(id: string): Promise<SummaryUnitData> {
  const loader = UNIT_LOADERS[`./summaryPrint/units/${id}.json`];
  if (!loader) throw new Error(`まとめプリントの単元データがありません: ${id}`);
  return (await loader()).default;
}

export function hasSummaryUnitData(id: string): boolean {
  return `./summaryPrint/units/${id}.json` in UNIT_LOADERS;
}

/** docx に埋め込まれていた図（実際に使うものだけ） */
const MEDIA_URLS = import.meta.glob<string>('./summaryPrint/media/*', { eager: true, query: '?url', import: 'default' });

export function summaryMediaUrl(src: string): string {
  return MEDIA_URLS[`./summaryPrint/media/${src}`] ?? '';
}

export function summaryMediaNames(): string[] {
  return Object.keys(MEDIA_URLS).map(k => k.split('/').pop() as string);
}

/** まとめプリントを出せる単元か（docx プリント対応 or 従来の1画面プリント） */
export function chapterHasSummary(chapter: { id: string; summarySheet?: unknown }): boolean {
  return Boolean(chapter.summarySheet) || hasSummaryPrint(chapter.id);
}
