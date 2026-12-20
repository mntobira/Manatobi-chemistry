/**
 * 共通テスト化学 2027 予想（資料: kyotsu_chem_2027_yoso.pdf「年別・大問別・細目別 分析と2027予想」）。
 *
 * 2017〜2026 の本試験・追試験の全小問を 54 細目 → 19 単元に分類して集計した「優先順位の目安」。
 * 公式の分類ではなく、検証でもランダムをわずかに上回る程度（資料の注意書きどおり、画面にも明記する）。
 * ここは「表示用データ」だけ。出題数や記号は資料の表をそのまま写している。
 *
 * 各細目には、アプリ内の単元（chapterId）への対応を付けた。`course` は chapterId から決まる。
 */
import type { ChemCourseId } from '../eiken/config';

export type Mark = '◎' | '○' | '△' | '－';

export interface YosoUnitRow {
  group: '理論' | '無機' | '有機' | '高分子・総合';
  name: string;
  honshi10: string; // 本試10年で何年出たか（例: 9/10）
  recent5: string;
  tsuishi9: string;
  in2026: boolean;
  honOnly: Mark;
  honTsuishi: Mark;
}

export const YOSO_UNITS: readonly YosoUnitRow[] = [
  { group: '理論', name: '結晶・結合・原子', honshi10: '9/10', recent5: '5/5', tsuishi9: '8/9', in2026: true, honOnly: '◎', honTsuishi: '○' },
  { group: '理論', name: '気体', honshi10: '10/10', recent5: '5/5', tsuishi9: '9/9', in2026: true, honOnly: '◎', honTsuishi: '◎' },
  { group: '理論', name: '溶液・コロイド', honshi10: '9/10', recent5: '5/5', tsuishi9: '8/9', in2026: true, honOnly: '◎', honTsuishi: '◎' },
  { group: '理論', name: '熱化学', honshi10: '10/10', recent5: '5/5', tsuishi9: '8/9', in2026: true, honOnly: '◎', honTsuishi: '◎' },
  { group: '理論', name: '反応速度', honshi10: '6/10', recent5: '3/5', tsuishi9: '6/9', in2026: true, honOnly: '△', honTsuishi: '△' },
  { group: '理論', name: '化学平衡', honshi10: '8/10', recent5: '5/5', tsuishi9: '8/9', in2026: true, honOnly: '◎', honTsuishi: '○' },
  { group: '理論', name: '酸塩基・電離・溶解平衡', honshi10: '8/10', recent5: '4/5', tsuishi9: '9/9', in2026: true, honOnly: '○', honTsuishi: '○' },
  { group: '理論', name: '電池・電気分解', honshi10: '10/10', recent5: '5/5', tsuishi9: '9/9', in2026: true, honOnly: '◎', honTsuishi: '◎' },
  { group: '理論', name: '酸化還元・量的関係', honshi10: '7/10', recent5: '5/5', tsuishi9: '2/9', in2026: true, honOnly: '○', honTsuishi: '△' },
  { group: '無機', name: '金属元素・イオン分離', honshi10: '8/10', recent5: '4/5', tsuishi9: '9/9', in2026: true, honOnly: '○', honTsuishi: '○' },
  { group: '無機', name: '非金属・ハロゲン・気体', honshi10: '7/10', recent5: '4/5', tsuishi9: '9/9', in2026: true, honOnly: '○', honTsuishi: '○' },
  { group: '無機', name: '工業・材料・無機計算', honshi10: '10/10', recent5: '5/5', tsuishi9: '8/9', in2026: true, honOnly: '◎', honTsuishi: '◎' },
  { group: '有機', name: '脂肪族（炭化水素・含酸素）', honshi10: '10/10', recent5: '5/5', tsuishi9: '7/9', in2026: true, honOnly: '◎', honTsuishi: '○' },
  { group: '有機', name: '異性体・構造決定・元素分析', honshi10: '8/10', recent5: '4/5', tsuishi9: '8/9', in2026: true, honOnly: '○', honTsuishi: '○' },
  { group: '有機', name: '芳香族', honshi10: '10/10', recent5: '5/5', tsuishi9: '8/9', in2026: true, honOnly: '◎', honTsuishi: '◎' },
  { group: '有機', name: '油脂・セッケン・有機実験', honshi10: '4/10', recent5: '1/5', tsuishi9: '7/9', in2026: false, honOnly: '△', honTsuishi: '△' },
  { group: '高分子・総合', name: '合成高分子', honshi10: '10/10', recent5: '5/5', tsuishi9: '9/9', in2026: true, honOnly: '◎', honTsuishi: '◎' },
  { group: '高分子・総合', name: '糖・アミノ酸・核酸', honshi10: '8/10', recent5: '3/5', tsuishi9: '6/9', in2026: true, honOnly: '△', honTsuishi: '△' },
  { group: '高分子・総合', name: '総合探究', honshi10: '2/10', recent5: '2/5', tsuishi9: '0/9', in2026: false, honOnly: '△', honTsuishi: '△' },
];

/** 注: 資料の表では 油脂・セッケン・有機実験 と 総合探究 は「▲（低）」。画面では △ に寄せず別表記にする。 */
export const LOW_UNITS = new Set(['油脂・セッケン・有機実験', '総合探究']);

export interface YosoChapterLink {
  chapterId: string;
  /** ボタンに出す短い名前（単元の中身が分かる程度） */
  label: string;
}

/** アプリ内の単元（chapterId）への対応。ラベルは各単元の内容を短く言い換えたもの。 */
const C = (chapterId: string, label: string): YosoChapterLink => ({ chapterId, label });

export const TOPIC_CHAPTERS: Record<string, readonly YosoChapterLink[]> = {
  '芳香族': [C('chem_organic_ch08', '芳香族炭化水素'), C('chem_organic_ch09', 'フェノール類'), C('chem_organic_ch10', '芳香族カルボン酸'), C('chem_organic_ch11', '芳香族アミン・アゾ')],
  '合成高分子': [C('chem_polymer_ch06', '合成繊維'), C('chem_polymer_ch07', '合成樹脂'), C('chem_polymer_ch08', 'ゴム'), C('chem_polymer_ch10', '合成高分子の総合')],
  '無機の定量計算': [C('chem_inorganic_ch24', '工業化学の反応式・量'), C('chem_inorganic_ch28', '無機工業の物質収支')],
  'ヘス・生成熱': [C('chem_theory_ch10', 'ヘスの法則・ΔH')],
  'アミノ酸・タンパク': [C('chem_polymer_ch03', 'アミノ酸'), C('chem_polymer_ch04', 'ペプチド・タンパク質'), C('chem_polymer_ch19', 'アミノ酸のpH溶出')],
  '電池': [C('chem_theory_ch15', '二次電池の定量'), C('chem_theory_ch27', '二次電池の質量変化'), C('chem_basic_change_ch14', '化学電池')],
  '異性体・構造決定': [C('chem_organic_ch01', '元素分析・分子式'), C('chem_organic_ch19', '芳香族異性体の総数'), C('chem_organic_ch23', '異性体・構造決定の総合')],
  '酸化還元': [C('chem_basic_change_ch11', '酸化数・定義'), C('chem_basic_change_ch12', '半反応式・酸化還元滴定'), C('chem_basic_change_ch23', '複合酸化還元')],
  '平衡定数・量計算': [C('chem_theory_ch12', '化学平衡 Kc・Kp')],
  '状態方程式・分圧': [C('chem_theory_ch01', 'ボイル・シャルル・状態方程式'), C('chem_theory_ch02', '分圧・モル分率')],
  '非金属単体・化合物': [C('chem_inorganic_ch01', 'H・貴ガス・ハロゲン'), C('chem_inorganic_ch02', 'O・S'), C('chem_inorganic_ch03', 'N・P'), C('chem_inorganic_ch04', 'C・Si')],
  'コロイド': [C('chem_theory_ch09', 'コロイド溶液')],
  '速度式・速度定数': [C('chem_theory_ch11', '反応速度式'), C('chem_theory_ch22', '半減期とアレニウス')],
  '炭化水素・付加': [C('chem_organic_ch02', 'アルカン'), C('chem_organic_ch03', 'アルケン・アルキン')],
  'ルシャトリエ': [C('chem_theory_ch12', '化学平衡とルシャトリエ')],
  '電気分解': [C('chem_theory_ch16', '電気分解・ファラデー'), C('chem_theory_ch23', '直列・並列電解槽')],
  'イオン分離': [C('chem_inorganic_ch12', '陽イオンの系統分離'), C('chem_inorganic_ch15', '第1属'), C('chem_inorganic_ch20', '金属硫化物')],
  '結合・電子式': [C('chem_basic_matter_ch09', '共有結合・電子式'), C('chem_basic_matter_ch10', '極性・分子間力')],
  '単位格子': [C('chem_theory_ch05', '金属結晶の単位格子'), C('chem_theory_ch06', 'イオン結晶格子')],
  '電離平衡・pH': [C('chem_theory_ch13', '電離平衡'), C('chem_theory_ch19', '多段階電離')],
  '遷移元素・錯イオン': [C('chem_inorganic_ch09', '鉄'), C('chem_inorganic_ch10', '銅・銀・金'), C('chem_inorganic_ch11', 'Cr・Mn'), C('chem_inorganic_ch18', '錯塩')],
  'ハロゲン': [C('chem_inorganic_ch01', 'ハロゲンとその化合物')],
  'エネルギー図': [C('chem_theory_ch10', 'エネルギー図・結合エネルギー')],
  'アルコール・カルボニル': [C('chem_organic_ch04', 'アルコール・エーテル'), C('chem_organic_ch05', 'アルデヒド・ケトン')],
  '結晶の分類': [C('chem_basic_matter_ch11', '結晶4種の総合'), C('chem_basic_matter_ch17', '結晶の沸点・融点')],
  '飽和蒸気圧': [C('chem_theory_ch03', '蒸気圧曲線・気液平衡')],
  '高分子の計算': [C('chem_polymer_ch22', 'ビニロン合成の計算'), C('chem_polymer_ch21', 'イオン交換樹脂の計算')],
  '糖類': [C('chem_polymer_ch01', '単糖類・二糖類'), C('chem_polymer_ch02', '多糖類'), C('chem_polymer_ch09', '糖のアノマー')],
  '溶解熱・熱量': [C('chem_theory_ch31', '熱量測定・冷却曲線')],
  '状態図・三態': [C('chem_theory_ch03', '状態図（三重点・臨界点）')],
  'カルボン酸・エステル': [C('chem_organic_ch06', 'カルボン酸'), C('chem_organic_ch07', 'エステル・油脂'), C('chem_organic_ch18', 'エステル化平衡')],
  '元素分析・量計算': [C('chem_organic_ch01', '元素分析・分子式決定')],
  '濃度・溶解度': [C('chem_theory_ch07', '溶解度・析出計算')],
  '身近な無機・材料': [C('chem_inorganic_ch16', 'セラミックス・ガラス'), C('chem_inorganic_ch19', '合金')],
  '典型金属': [C('chem_inorganic_ch06', 'アルカリ金属'), C('chem_inorganic_ch07', '2族元素'), C('chem_inorganic_ch08', '両性元素')],
  'ヘンリー則': [C('chem_theory_ch07', '気体の溶解度（ヘンリー）')],
  'イオン積・塩の液性': [C('chem_basic_change_ch06', 'Kw・pH'), C('chem_basic_change_ch07', '塩の液性')],
  '気体の発生・捕集': [C('chem_inorganic_ch05', '気体の製法・乾燥'), C('chem_inorganic_ch27', '気体の発生・洗気')],
  '原子・周期律': [C('chem_basic_matter_ch06', '電子配置・周期表'), C('chem_basic_matter_ch07', 'イオン化エネルギー')],
  '油脂・セッケン': [C('chem_organic_ch07', 'エステル・油脂・セッケン'), C('chem_organic_ch22', '油脂のけん化・付加'), C('chem_organic_ch26', 'けん化価・ヨウ素価')],
  '有機実験・抽出': [C('chem_organic_ch12', '分液ロートによる抽出分離')],
  '総合探究': [C('chem_theory_ch29', '理論の総合探究'), C('chem_inorganic_ch25', '無機の総合探究'), C('chem_organic_ch23', '有機の総合探究')],
};

export interface YosoTopicRow {
  rank: number;
  name: string;
  honshi10: number;
  recent5: number;
  tsuishi9: number;
  daimon: string;
  honOnly: Mark;
  honTsuishi: Mark;
  comment?: string;
}

/** 細目ランキング（上位38）。資料 13 ページの表。 */
export const YOSO_TOPICS: readonly YosoTopicRow[] = [
  { rank: 1, name: '芳香族', honshi10: 10, recent5: 5, tsuishi9: 8, daimon: '4・5', honOnly: '◎', honTsuishi: '◎', comment: '毎年級の定番、2年連続' },
  { rank: 2, name: '合成高分子', honshi10: 10, recent5: 5, tsuishi9: 9, daimon: '5・4', honOnly: '◎', honTsuishi: '◎', comment: '毎年級の定番、2年連続' },
  { rank: 3, name: '無機の定量計算', honshi10: 7, recent5: 4, tsuishi9: 8, daimon: '3・5', honOnly: '◎', honTsuishi: '◎', comment: '2年連続' },
  { rank: 4, name: 'ヘス・生成熱', honshi10: 6, recent5: 4, tsuishi9: 7, daimon: '2・5', honOnly: '◎', honTsuishi: '◎', comment: '2年連続' },
  { rank: 5, name: 'アミノ酸・タンパク', honshi10: 8, recent5: 3, tsuishi9: 5, daimon: '5・4', honOnly: '◎', honTsuishi: '◎', comment: '2年連続' },
  { rank: 6, name: '電池', honshi10: 7, recent5: 3, tsuishi9: 5, daimon: '2・3', honOnly: '○', honTsuishi: '◎', comment: '2026追試のみ出題' },
  { rank: 7, name: '異性体・構造決定', honshi10: 7, recent5: 3, tsuishi9: 8, daimon: '4・5', honOnly: '○', honTsuishi: '◎', comment: '2年連続' },
  { rank: 8, name: '酸化還元', honshi10: 6, recent5: 4, tsuishi9: 1, daimon: '3・2', honOnly: '◎', honTsuishi: '○', comment: '2年連続' },
  { rank: 9, name: '平衡定数・量計算', honshi10: 5, recent5: 4, tsuishi9: 5, daimon: '2・5', honOnly: '◎', honTsuishi: '○', comment: '2年連続' },
  { rank: 10, name: '状態方程式・分圧', honshi10: 6, recent5: 3, tsuishi9: 5, daimon: '1・2', honOnly: '○', honTsuishi: '○' },
  { rank: 11, name: '非金属単体・化合物', honshi10: 5, recent5: 3, tsuishi9: 8, daimon: '3・5', honOnly: '○', honTsuishi: '◎', comment: '2年連続' },
  { rank: 12, name: 'コロイド', honshi10: 5, recent5: 4, tsuishi9: 2, daimon: '1', honOnly: '◎', honTsuishi: '○', comment: '2年連続' },
  { rank: 13, name: '速度式・速度定数', honshi10: 6, recent5: 3, tsuishi9: 2, daimon: '2・5', honOnly: '○', honTsuishi: '○' },
  { rank: 14, name: '炭化水素・付加', honshi10: 5, recent5: 3, tsuishi9: 6, daimon: '4・5', honOnly: '○', honTsuishi: '○', comment: '2026追試のみ出題' },
  { rank: 15, name: 'ルシャトリエ', honshi10: 5, recent5: 3, tsuishi9: 4, daimon: '2・5', honOnly: '○', honTsuishi: '○', comment: '2026追試のみ出題' },
  { rank: 16, name: '電気分解', honshi10: 5, recent5: 3, tsuishi9: 7, daimon: '2・3', honOnly: '○', honTsuishi: '○' },
  { rank: 17, name: 'イオン分離', honshi10: 5, recent5: 3, tsuishi9: 4, daimon: '3・5', honOnly: '○', honTsuishi: '○' },
  { rank: 18, name: '結合・電子式', honshi10: 4, recent5: 3, tsuishi9: 2, daimon: '1', honOnly: '○', honTsuishi: '○' },
  { rank: 19, name: '単位格子', honshi10: 6, recent5: 2, tsuishi9: 3, daimon: '1', honOnly: '△', honTsuishi: '△' },
  { rank: 20, name: '電離平衡・pH', honshi10: 4, recent5: 3, tsuishi9: 3, daimon: '2', honOnly: '△', honTsuishi: '△' },
  { rank: 21, name: '遷移元素・錯イオン', honshi10: 5, recent5: 2, tsuishi9: 3, daimon: '3・5', honOnly: '△', honTsuishi: '△', comment: '2年連続' },
  { rank: 22, name: 'ハロゲン', honshi10: 5, recent5: 2, tsuishi9: 1, daimon: '3・1', honOnly: '△', honTsuishi: '△', comment: '久しぶり（最終本試2024）' },
  { rank: 23, name: 'エネルギー図', honshi10: 5, recent5: 2, tsuishi9: 2, daimon: '2', honOnly: '△', honTsuishi: '△' },
  { rank: 24, name: 'アルコール・カルボニル', honshi10: 5, recent5: 2, tsuishi9: 3, daimon: '4', honOnly: '△', honTsuishi: '△' },
  { rank: 25, name: '結晶の分類', honshi10: 4, recent5: 2, tsuishi9: 2, daimon: '1', honOnly: '△', honTsuishi: '△', comment: '2026追試のみ出題' },
  { rank: 26, name: '飽和蒸気圧', honshi10: 5, recent5: 1, tsuishi9: 5, daimon: '1', honOnly: '△', honTsuishi: '△', comment: '久しぶり（最終本試2023）' },
  { rank: 27, name: '高分子の計算', honshi10: 5, recent5: 1, tsuishi9: 7, daimon: '5・4', honOnly: '－', honTsuishi: '△', comment: '2026追試のみ出題' },
  { rank: 28, name: '糖類', honshi10: 6, recent5: 1, tsuishi9: 3, daimon: '5・4', honOnly: '△', honTsuishi: '△' },
  { rank: 29, name: '溶解熱・熱量', honshi10: 4, recent5: 2, tsuishi9: 1, daimon: '2・1', honOnly: '△', honTsuishi: '－', comment: '久しぶり（最終本試2024）' },
  { rank: 30, name: '状態図・三態', honshi10: 5, recent5: 1, tsuishi9: 1, daimon: '1・2', honOnly: '△', honTsuishi: '－', comment: '久しぶり（最終本試2024）' },
  { rank: 31, name: 'カルボン酸・エステル', honshi10: 3, recent5: 2, tsuishi9: 3, daimon: '4・5', honOnly: '－', honTsuishi: '△' },
  { rank: 32, name: '元素分析・量計算', honshi10: 4, recent5: 2, tsuishi9: 1, daimon: '4・3', honOnly: '△', honTsuishi: '－', comment: '久しぶり（最終本試2023）' },
  { rank: 33, name: '濃度・溶解度', honshi10: 3, recent5: 1, tsuishi9: 6, daimon: '1', honOnly: '－', honTsuishi: '△' },
  { rank: 34, name: '身近な無機・材料', honshi10: 5, recent5: 1, tsuishi9: 3, daimon: '3', honOnly: '－', honTsuishi: '－', comment: '久しぶり（最終本試2024）' },
  { rank: 35, name: '典型金属', honshi10: 4, recent5: 1, tsuishi9: 5, daimon: '3・1', honOnly: '－', honTsuishi: '－', comment: '久しぶり（最終本試2023）、2026追試のみ出題' },
  { rank: 36, name: 'ヘンリー則', honshi10: 3, recent5: 2, tsuishi9: 0, daimon: '1', honOnly: '－', honTsuishi: '－' },
  { rank: 37, name: 'イオン積・塩の液性', honshi10: 2, recent5: 2, tsuishi9: 2, daimon: '2・3', honOnly: '－', honTsuishi: '－' },
  { rank: 38, name: '気体の発生・捕集', honshi10: 3, recent5: 1, tsuishi9: 5, daimon: '3', honOnly: '－', honTsuishi: '－', comment: '2026追試のみ出題' },
];

export interface YosoDaimonRow {
  rank: number;
  honOnly: { name: string; mark: Mark };
  honTsuishi: { name: string; mark: Mark };
}
export interface YosoDaimon {
  no: number;
  title: string;
  rows: readonly YosoDaimonRow[];
}

const D = (rank: number, a: string, am: Mark, b: string, bm: Mark): YosoDaimonRow => ({
  rank, honOnly: { name: a, mark: am }, honTsuishi: { name: b, mark: bm },
});

/** 大問別の有力細目（資料 12 ページ）。◎＝上位3、○＝4〜6位、△＝7〜8位。 */
export const YOSO_DAIMON: readonly YosoDaimon[] = [
  { no: 1, title: '結晶・気体・溶液', rows: [
    D(1, '状態方程式・分圧', '◎', '状態方程式・分圧', '◎'),
    D(2, '単位格子', '◎', '飽和蒸気圧', '◎'),
    D(3, 'コロイド', '◎', '単位格子', '◎'),
    D(4, '結合・電子式', '○', '濃度・溶解度', '○'),
    D(5, '飽和蒸気圧', '○', 'コロイド', '○'),
    D(6, '結晶の分類', '○', '結合・電子式', '○'),
    D(7, '状態図・三態', '△', '結晶の分類', '△'),
    D(8, 'ヘンリー則', '△', '原子・周期律', '△'),
  ] },
  { no: 2, title: 'エネルギー・速度・平衡・電池', rows: [
    D(1, '電池', '◎', 'ヘス・生成熱', '◎'),
    D(2, '速度式・速度定数', '◎', '電池', '◎'),
    D(3, 'エネルギー図', '◎', '電気分解', '◎'),
    D(4, '電離平衡・pH', '○', '平衡定数・量計算', '○'),
    D(5, '平衡定数・量計算', '○', 'ルシャトリエ', '○'),
    D(6, '電気分解', '○', '速度式・速度定数', '○'),
    D(7, 'ルシャトリエ', '△', '電離平衡・pH', '△'),
    D(8, 'ヘス・生成熱', '△', 'エネルギー図', '△'),
  ] },
  { no: 3, title: '無機', rows: [
    D(1, '無機の定量計算', '◎', '無機の定量計算', '◎'),
    D(2, 'イオン分離', '◎', '非金属単体・化合物', '◎'),
    D(3, '遷移元素・錯イオン', '◎', 'イオン分離', '◎'),
    D(4, '身近な無機・材料', '○', '身近な無機・材料', '○'),
    D(5, '酸化還元', '○', '遷移元素・錯イオン', '○'),
    D(6, 'ハロゲン', '○', '気体の発生・捕集', '○'),
    D(7, '非金属単体・化合物', '△', '典型金属', '△'),
    D(8, '典型金属', '△', '酸化還元', '△'),
  ] },
  { no: 4, title: '有機', rows: [
    D(1, '芳香族', '◎', '芳香族', '◎'),
    D(2, '異性体・構造決定', '◎', '異性体・構造決定', '◎'),
    D(3, '合成高分子', '◎', '炭化水素・付加', '◎'),
    D(4, '炭化水素・付加', '○', '合成高分子', '○'),
    D(5, 'アルコール・カルボニル', '○', 'アルコール・カルボニル', '○'),
    D(6, 'アミノ酸・タンパク', '○', '油脂・セッケン', '○'),
    D(7, '元素分析・量計算', '△', '有機実験・抽出', '△'),
    D(8, '油脂・セッケン', '△', 'アミノ酸・タンパク', '△'),
  ] },
  { no: 5, title: '高分子・総合（新課程は混在）', rows: [
    D(1, '合成高分子', '◎', '合成高分子', '◎'),
    D(2, '糖類', '◎', '高分子の計算', '◎'),
    D(3, '高分子の計算', '◎', 'アミノ酸・タンパク', '◎'),
    D(4, 'アミノ酸・タンパク', '○', '糖類', '○'),
    D(5, '炭化水素・付加', '○', 'ヘス・生成熱', '○'),
    D(6, 'ヘス・生成熱', '○', '遷移元素・錯イオン', '○'),
    D(7, '総合探究', '△', '炭化水素・付加', '△'),
    D(8, '非金属単体・化合物', '△', '総合探究', '△'),
  ] },
];

export interface YosoPriorityBlock {
  id: 'A' | 'B' | 'C' | 'D';
  title: string;
  lead: string;
  topics: readonly string[];
}

/** 勉強の優先順位（資料 14 ページ）。 */
export const YOSO_PRIORITY: readonly YosoPriorityBlock[] = [
  {
    id: 'A', title: '本命：毎年か、ほぼ毎年出る（まず固める）',
    lead: '第1問は状態方程式・単位格子・コロイド・結合、第2問は電池・ヘス・平衡・速度、第3問は無機の定量計算＋イオン分離・遷移元素・非金属、第4問は芳香族・異性体・合成高分子、第5問は合成高分子・高分子計算・アミノ酸・糖。',
    topics: ['芳香族', '合成高分子', '無機の定量計算', 'ヘス・生成熱', 'アミノ酸・タンパク', '電池', '異性体・構造決定', '酸化還元', '平衡定数・量計算', 'コロイド'],
  },
  {
    id: 'B', title: '穴：過去3回以上出たのに、直近2年（2025・2026）の本試に出ていない',
    lead: '「空いたから出る」は検証では支持されていません。期待しすぎず、定番の後に回すのが安全です。',
    topics: ['飽和蒸気圧', '状態図・三態', 'ハロゲン', '身近な無機・材料', '溶解熱・熱量', '典型金属', '元素分析・量計算', '油脂・セッケン'],
  },
  {
    id: 'C', title: '追試先行：2026年は追試だけに出て、本試に出なかった',
    lead: '追試に出た細目の翌年本試での出題率は 0.50（出ていない細目は 0.35）で、わずかに高い程度です。',
    topics: ['結晶の分類', 'ルシャトリエ', '電池', '典型金属', '気体の発生・捕集', '炭化水素・付加', '高分子の計算'],
  },
  {
    id: 'D', title: '出にくい：本試で10年に0〜1回しか出ていない',
    lead: '核酸は本試に一度も出ていません（追試2019・2026のみ）。後回しでかまいません。',
    topics: ['有機実験・抽出'],
  },
];

export const YOSO_CAVEATS: readonly string[] = [
  '2017〜2026年の本試験と追試験の全小問を、資料の作成者が54細目→19単元に分類して集計した「優先順位の目安」です。公式の分類ではありません。',
  '「去年出たから今年は出ない」「空いたから今年は出る」は、データでは支持されませんでした（前年に出た細目の翌年出題率 0.42／出なかった細目 0.41）。',
  '過去の年を「その年より前のデータだけ」で予想し直す検証では、上位15細目の的中率は 0.43〜0.47（ランダムは 0.41）で、ランダムを少し上回る程度でした。',
  '細目レベルで「これが出る」と当てるのは難しいので、外れる前提で「毎年出る定番」をまず固めてください。',
  '2025年度以降は新課程で、第5問に無機・理論・有機が混ざる形になりました（新課程データは2年分のみ）。',
  '2021年第2日程は入手できず未集計、2021本試は小問27個しか分類できていません。',
];

/** chapterId（例: chem_theory_ch10）から科目ID（chem_theory）を取り出す。 */
export function courseOfChapter(chapterId: string): ChemCourseId {
  return chapterId.replace(/_ch\d+$/, '') as ChemCourseId;
}
