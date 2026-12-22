import { ALL_CHEM_CHAPTER_SPECS } from './curriculumAdapter';

/**
 * 共通テスト・センター試験「無機化学」過去問 99 問の論点台帳と、アプリ内の対応単元・演習問題の対応表。
 *
 * - 台帳は「どの年度の本試／追試で、どの論点が問われたか」を自作の短い論点名で記録したもの（問題文の転載ではない）。
 * - 各論点に、アプリ内で同じ論点を練習できる単元（chapterId）と、演習問題 ID（problemIds）を紐づける。
 * - 図やグラフを読み取る問題（kind: 'figure'）は、同じ読み取り方を練習する自作図の問題を収録している（過去問の図の転載ではない）。
 *   問題文・物質の組合せ・数値は過去問と同じではない。
 */
export type CenterCoverageKind = 'knowledge' | 'calc' | 'figure';

export interface CenterCoverageEntry {
  /** 台帳番号（1〜99） */
  no: number;
  year: number;
  exam: '本' | '追';
  /** 論点（自作の短い見出し） */
  topic: string;
  chapterId: string;
  problemIds: readonly string[];
  kind: CenterCoverageKind;
  figureNote?: string;
}

export const CENTER_COVERAGE: readonly CenterCoverageEntry[] = [
  { no: 1, year: 2020, exam: '本', topic: 'ハロゲン総合(価電子・半径・融沸点・酸化力・水反応性)', chapterId: 'chem_inorganic_ch01', problemIds: ['chem_inorganic_ch01_k2', 'chem_inorganic_ch01_k4', 'chem_inorganic_ch01_p1'], kind: 'knowledge' },
  { no: 2, year: 2020, exam: '本', topic: '合金・材料の性質と用途(ニクロム電気抵抗/Al被膜/CoCl₂/Sr炎色)', chapterId: 'chem_inorganic_ch16', problemIds: ['chem_inorganic_ch16_k1', 'chem_inorganic_ch19_k1'], kind: 'knowledge' },
  { no: 3, year: 2020, exam: '本', topic: '酸化物の生成(Ag₂O/CuO/MnO₂触媒/SiO₂とHF)', chapterId: 'chem_inorganic_ch13', problemIds: ['chem_inorganic_ch13_k4', 'chem_inorganic_ch13_p2'], kind: 'knowledge' },
  { no: 4, year: 2020, exam: '本', topic: '陽イオン分離フロー(Ag+,Al3+,Pb2+,Zn2+)', chapterId: 'chem_inorganic_ch12', problemIds: ['chem_inorganic_ch12_f1', 'chem_inorganic_ch12_k1', 'chem_inorganic_ch12_k2', 'chem_inorganic_ch08_k1'], kind: 'figure', figureNote: '分離フロー図' },
  { no: 5, year: 2020, exam: '本', topic: 'Ca化合物の相関図(Ca,Ca(OH)₂,CaCO₃,Ca(HCO₃)₂,CaO)', chapterId: 'chem_inorganic_ch07', problemIds: ['chem_inorganic_ch07_f1', 'chem_inorganic_ch07_k2', 'chem_inorganic_ch07_psup3'], kind: 'figure', figureNote: '物質相関図' },
  { no: 6, year: 2020, exam: '追', topic: '身近な無機(I₂殺菌/MgCl₂豆腐/Crめっき/Si結晶)', chapterId: 'chem_inorganic_ch16', problemIds: ['chem_inorganic_ch16_k1', 'chem_inorganic_ch07_k1'], kind: 'knowledge' },
  { no: 7, year: 2020, exam: '追', topic: 'AgX溶解度積の大小(AgCl/AgI/AgSCN×Fe3+)', chapterId: 'chem_inorganic_ch10', problemIds: ['chem_inorganic_ch10_k5', 'chem_inorganic_ch01_k5'], kind: 'knowledge' },
  { no: 8, year: 2019, exam: '本', topic: '身近な無機(Ar封入/…)', chapterId: 'chem_inorganic_ch16', problemIds: ['chem_inorganic_ch16_k1', 'chem_inorganic_ch01_k3'], kind: 'knowledge' },
  { no: 9, year: 2019, exam: '本', topic: 'アルカリ金属・アルカリ土類の共通性', chapterId: 'chem_inorganic_ch07', problemIds: ['chem_inorganic_ch07_k4', 'chem_inorganic_ch06_k1'], kind: 'knowledge' },
  { no: 10, year: 2019, exam: '本', topic: '錯イオン(Cu(OH)2+NH₃, [Zn(NH₃)₄]立体など)', chapterId: 'chem_inorganic_ch10', problemIds: ['chem_inorganic_ch10_k3', 'chem_inorganic_ch10_p1', 'chem_inorganic_ch10_m1'], kind: 'knowledge' },
  { no: 11, year: 2019, exam: '本', topic: 'オストワルト法の反応と量', chapterId: 'chem_inorganic_ch03', problemIds: ['chem_inorganic_ch03_k4', 'chem_inorganic_ch03_k5', 'chem_inorganic_ch03_p2'], kind: 'calc' },
  { no: 12, year: 2019, exam: '追', topic: 'ケイ素化合物(SiO₂→Na₂SiO₃→H₂SiO₃→シリカゲル)', chapterId: 'chem_inorganic_ch04', problemIds: ['chem_inorganic_ch04_k2', 'chem_inorganic_ch04_k3', 'chem_inorganic_ch04_p1'], kind: 'knowledge' },
  { no: 13, year: 2019, exam: '追', topic: '気体発生反応(S燃焼SO₂・…)', chapterId: 'chem_inorganic_ch05', problemIds: ['chem_inorganic_ch05_k1', 'chem_inorganic_ch05_k4'], kind: 'knowledge' },
  { no: 14, year: 2019, exam: '追', topic: '金属A〜E識別(Ag,Hg,Sn,Ti,W)・典型元素', chapterId: 'chem_inorganic_ch19', problemIds: ['chem_inorganic_ch19_k2'], kind: 'knowledge' },
  { no: 15, year: 2019, exam: '追', topic: '4水溶液識別(KBr,KOH,Na[Al(OH)₄],Na₂SO₄)', chapterId: 'chem_inorganic_ch08', problemIds: ['chem_inorganic_ch08_k3', 'chem_inorganic_ch08_p2'], kind: 'knowledge' },
  { no: 16, year: 2018, exam: '本', topic: '身近な無機物質(ルビー・サファイア等)', chapterId: 'chem_inorganic_ch16', problemIds: ['chem_inorganic_ch16_k1', 'chem_inorganic_ch16_p1'], kind: 'knowledge' },
  { no: 17, year: 2018, exam: '本', topic: 'ハロゲン単体・化合物(F₂反応性・HF弱酸・…)', chapterId: 'chem_inorganic_ch01', problemIds: ['chem_inorganic_ch01_k2', 'chem_inorganic_ch01_k4', 'chem_inorganic_ch01_p1'], kind: 'knowledge' },
  { no: 18, year: 2018, exam: '本', topic: 'HCl vs H₂S共通の性質(NaCl+濃H₂SO₄, FeS+希H₂SO₄)', chapterId: 'chem_inorganic_ch05', problemIds: ['chem_inorganic_ch05_p1', 'chem_inorganic_ch05_k4'], kind: 'knowledge' },
  { no: 19, year: 2018, exam: '本', topic: '元素当て(Ca,Cl,Mg,N,Na,O)', chapterId: 'chem_inorganic_ch01', problemIds: ['chem_inorganic_ch01_k6', 'chem_inorganic_ch04_k4', 'chem_inorganic_ch07_k1'], kind: 'knowledge' },
  { no: 20, year: 2018, exam: '追', topic: '肥料(N,P,K・硫安・過リン酸石灰)', chapterId: 'chem_inorganic_ch03', problemIds: ['chem_inorganic_ch03_k3', 'chem_inorganic_ch03_k5', 'chem_inorganic_ch17_p2'], kind: 'knowledge' },
  { no: 21, year: 2018, exam: '追', topic: '金属・化合物の誤り2つ選択(CuSO₄・Mg・…)', chapterId: 'chem_inorganic_ch10', problemIds: ['chem_inorganic_ch10_k5', 'chem_inorganic_ch06_k2', 'chem_inorganic_ch02_k4'], kind: 'knowledge' },
  { no: 22, year: 2018, exam: '追', topic: '2種金属イオンの順次沈殿分離(試薬2種)', chapterId: 'chem_inorganic_ch12', problemIds: ['chem_inorganic_ch12_k1', 'chem_inorganic_ch12_k2', 'chem_inorganic_ch12_k3'], kind: 'knowledge' },
  { no: 23, year: 2018, exam: '追', topic: '気体の下方置換装置(固体A+液体B)', chapterId: 'chem_inorganic_ch05', problemIds: ['chem_inorganic_ch05_f1', 'chem_inorganic_ch05_k2', 'chem_inorganic_ch05_k4', 'chem_inorganic_ch01_k3'], kind: 'figure', figureNote: '実験装置図' },
  { no: 24, year: 2017, exam: '本', topic: '身近な無機物質2つ選択(電池・…)', chapterId: 'chem_inorganic_ch16', problemIds: ['chem_inorganic_ch16_k1', 'chem_inorganic_ch11_k1'], kind: 'knowledge' },
  { no: 25, year: 2017, exam: '本', topic: '遷移元素触媒(Fe粉・MnO₂・V₂O₅・Pt・Ni)', chapterId: 'chem_inorganic_ch13', problemIds: ['chem_inorganic_ch13_k3', 'chem_inorganic_ch18_p2', 'chem_inorganic_ch02_p2'], kind: 'knowledge' },
  { no: 26, year: 2017, exam: '本', topic: '洗気(気体Bを除く液体C)', chapterId: 'chem_inorganic_ch05', problemIds: ['chem_inorganic_ch05_f2', 'chem_inorganic_ch05_k1', 'chem_inorganic_ch05_k2', 'chem_inorganic_ch27_p1'], kind: 'figure', figureNote: '実験装置図' },
  { no: 27, year: 2017, exam: '本', topic: 'MnO₂ 1.74g+濃HCl→Cl₂体積', chapterId: 'chem_inorganic_ch13', problemIds: ['chem_inorganic_ch13_k2', 'chem_inorganic_ch01_p2', 'chem_inorganic_ch26_p1'], kind: 'calc' },
  { no: 28, year: 2017, exam: '追', topic: '酸素を含む物質(CO・ZnO・…)', chapterId: 'chem_inorganic_ch05', problemIds: ['chem_inorganic_ch05_k3', 'chem_inorganic_ch04_k2'], kind: 'knowledge' },
  { no: 29, year: 2017, exam: '追', topic: '第3周期の単体・化合物(NaOH潮解・Al・Si・P・S・Cl)', chapterId: 'chem_inorganic_ch06', problemIds: ['chem_inorganic_ch06_k3', 'chem_inorganic_ch04_k4'], kind: 'knowledge' },
  { no: 30, year: 2017, exam: '追', topic: '鉱物と構成元素(セッコウCa・黄銅鉱Cu…)', chapterId: 'chem_inorganic_ch09', problemIds: ['chem_inorganic_ch09_k2', 'chem_inorganic_ch09_p1', 'chem_inorganic_ch07_k2'], kind: 'knowledge' },
  { no: 31, year: 2017, exam: '追', topic: 'CuSO4+H₂S 沈殿量のグラフ・濃度', chapterId: 'chem_inorganic_ch25', problemIds: ['chem_inorganic_ch25_f1', 'chem_inorganic_ch25_p1', 'chem_inorganic_ch02_k4'], kind: 'figure', figureNote: '沈殿量グラフ' },
  { no: 32, year: 2016, exam: '本', topic: '水素の性質(水に不溶・還元性・…)', chapterId: 'chem_inorganic_ch01', problemIds: ['chem_inorganic_ch01_k4', 'chem_inorganic_ch01_p2'], kind: 'knowledge' },
  { no: 33, year: 2016, exam: '本', topic: '金属単体・合金(K密度・ステンレス・…)', chapterId: 'chem_inorganic_ch19', problemIds: ['chem_inorganic_ch19_k1', 'chem_inorganic_ch10_k5', 'chem_inorganic_ch08_p2'], kind: 'knowledge' },
  { no: 34, year: 2016, exam: '本', topic: 'ソルベー法(NaCl→Na₂CO₃)の操作', chapterId: 'chem_inorganic_ch06', problemIds: ['chem_inorganic_ch06_k2', 'chem_inorganic_ch06_p2', 'chem_inorganic_ch24_k1'], kind: 'calc' },
  { no: 35, year: 2016, exam: '本', topic: '陽イオン分離(Al3+,Ba2+,Fe3+,Zn2+)', chapterId: 'chem_inorganic_ch12', problemIds: ['chem_inorganic_ch12_f2', 'chem_inorganic_ch12_k1', 'chem_inorganic_ch12_k2', 'chem_inorganic_ch08_k1'], kind: 'figure', figureNote: '分離フロー図' },
  { no: 36, year: 2016, exam: '追', topic: 'ケイ素とその化合物', chapterId: 'chem_inorganic_ch04', problemIds: ['chem_inorganic_ch04_k2', 'chem_inorganic_ch04_k3', 'chem_inorganic_ch04_psup3'], kind: 'knowledge' },
  { no: 37, year: 2016, exam: '追', topic: '身のまわりの単体と化合物(CaO発熱・…)', chapterId: 'chem_inorganic_ch07', problemIds: ['chem_inorganic_ch07_k2', 'chem_inorganic_ch13_k4', 'chem_inorganic_ch07_p1'], kind: 'knowledge' },
  { no: 38, year: 2016, exam: '追', topic: '金属元素(Al電解で単体不可・…)', chapterId: 'chem_inorganic_ch08', problemIds: ['chem_inorganic_ch08_k2', 'chem_inorganic_ch08_psup3', 'chem_inorganic_ch19_m1'], kind: 'knowledge' },
  { no: 39, year: 2016, exam: '追', topic: '3種イオンから下線イオンのみ沈殿(選択的沈殿)', chapterId: 'chem_inorganic_ch12', problemIds: ['chem_inorganic_ch12_k1', 'chem_inorganic_ch10_k5', 'chem_inorganic_ch09_p1'], kind: 'knowledge' },
  { no: 40, year: 2016, exam: '追', topic: 'Cu+濃硫酸(SO₂・着色・黒色粉末)', chapterId: 'chem_inorganic_ch02', problemIds: ['chem_inorganic_ch02_k2', 'chem_inorganic_ch02_k3', 'chem_inorganic_ch02_k4'], kind: 'knowledge' },
  { no: 41, year: 2015, exam: '本', topic: '14族(黒鉛・ダイヤ・Si・SiO₂・Sn・Pb)', chapterId: 'chem_inorganic_ch04', problemIds: ['chem_inorganic_ch04_k4', 'chem_inorganic_ch04_p1'], kind: 'knowledge' },
  { no: 42, year: 2015, exam: '本', topic: '硫黄の化合物(SO₂・H₂S・H₂SO₄)', chapterId: 'chem_inorganic_ch02', problemIds: ['chem_inorganic_ch02_k2', 'chem_inorganic_ch02_k3', 'chem_inorganic_ch02_k4'], kind: 'knowledge' },
  { no: 43, year: 2015, exam: '本', topic: '2元素の共通性(K,Sr炎色・Sn,Pb…)', chapterId: 'chem_inorganic_ch14', problemIds: ['chem_inorganic_ch14_k2', 'chem_inorganic_ch06_k1', 'chem_inorganic_ch04_k4'], kind: 'knowledge' },
  { no: 44, year: 2015, exam: '追', topic: '気体の性質(Cl₂水溶液・H₂S有毒・…)', chapterId: 'chem_inorganic_ch01', problemIds: ['chem_inorganic_ch01_k2', 'chem_inorganic_ch02_k4', 'chem_inorganic_ch02_p1'], kind: 'knowledge' },
  { no: 45, year: 2015, exam: '追', topic: '身のまわりの金属(Pt触媒・…)', chapterId: 'chem_inorganic_ch03', problemIds: ['chem_inorganic_ch03_k5', 'chem_inorganic_ch13_k3', 'chem_inorganic_ch18_p2'], kind: 'knowledge' },
  { no: 46, year: 2015, exam: '追', topic: '水上置換できない気体(表1: 薬品→気体)', chapterId: 'chem_inorganic_ch05', problemIds: ['chem_inorganic_ch05_k3', 'chem_inorganic_ch01_k3', 'chem_inorganic_ch05_k4'], kind: 'knowledge' },
  { no: 47, year: 2015, exam: '追', topic: 'NH₄Cl+Ca(OH)₂加熱・上方置換・試験管向き', chapterId: 'chem_inorganic_ch05', problemIds: ['chem_inorganic_ch05_f4', 'chem_inorganic_ch05_k1', 'chem_inorganic_ch05_k2', 'chem_inorganic_ch05_p2'], kind: 'figure', figureNote: '実験装置図' },
  { no: 48, year: 2014, exam: '本', topic: '身のまわりの金属(Al展性・Au単体・Cu導電性・Sn青銅・Li電池)', chapterId: 'chem_inorganic_ch19', problemIds: ['chem_inorganic_ch19_k1', 'chem_inorganic_ch19_k2'], kind: 'knowledge' },
  { no: 49, year: 2014, exam: '本', topic: '窒素(液体空気分留・NO→NO₂・NH₃製法・N≡N・アゾ)', chapterId: 'chem_inorganic_ch01', problemIds: ['chem_inorganic_ch01_k6', 'chem_inorganic_ch13_k3', 'chem_inorganic_ch03_p1'], kind: 'knowledge' },
  { no: 50, year: 2014, exam: '本', topic: 'Zn/Alの区別(NH₃水で溶解=Zn)', chapterId: 'chem_inorganic_ch08', problemIds: ['chem_inorganic_ch08_k2', 'chem_inorganic_ch08_k3', 'chem_inorganic_ch12_k1'], kind: 'knowledge' },
  { no: 51, year: 2014, exam: '本', topic: '濃硫酸の性質の組合せ(酸化作用・不揮発性・脱水)', chapterId: 'chem_inorganic_ch02', problemIds: ['chem_inorganic_ch02_k2', 'chem_inorganic_ch02_k3', 'chem_inorganic_ch02_p2'], kind: 'knowledge' },
  { no: 52, year: 2014, exam: '追', topic: '身近な酸化物(MnO₂電池は正極/ZnO白/不動態/生石灰/水晶)', chapterId: 'chem_inorganic_ch11', problemIds: ['chem_inorganic_ch11_k1', 'chem_inorganic_ch11_p1', 'chem_inorganic_ch13_k4'], kind: 'knowledge' },
  { no: 53, year: 2014, exam: '追', topic: 'ハロゲン(酸化力F>Cl>Br・沸点)', chapterId: 'chem_inorganic_ch01', problemIds: ['chem_inorganic_ch01_k2', 'chem_inorganic_ch01_k4', 'chem_inorganic_ch21_p2'], kind: 'knowledge' },
  { no: 54, year: 2014, exam: '追', topic: 'リン(赤リン/黄リン・P₄O₁₀・リン酸は3価)', chapterId: 'chem_inorganic_ch03', problemIds: ['chem_inorganic_ch03_k4', 'chem_inorganic_ch03_k6', 'chem_inorganic_ch17_p2'], kind: 'knowledge' },
  { no: 55, year: 2014, exam: '追', topic: '無機固体の色(Fe₂O₃赤褐・Ag₂S黒・K₂CrO₄黄)', chapterId: 'chem_inorganic_ch14', problemIds: ['chem_inorganic_ch14_k2', 'chem_inorganic_ch09_k3', 'chem_inorganic_ch08_k1'], kind: 'knowledge' },
  { no: 56, year: 2014, exam: '追', topic: '陰イオン分離(Cl-,SO₄ 2-,[Fe(CN)₆]4-)フロー', chapterId: 'chem_inorganic_ch15', problemIds: ['chem_inorganic_ch15_f1', 'chem_inorganic_ch15_p2', 'chem_inorganic_ch12_k3', 'chem_inorganic_ch12_p2'], kind: 'figure', figureNote: '分離フロー図' },
  { no: 57, year: 2014, exam: '追', topic: 'Zn+希硫酸→H₂→CuO還元(ふたまた試験管・U字管)', chapterId: 'chem_inorganic_ch05', problemIds: ['chem_inorganic_ch05_f5', 'chem_inorganic_ch05_k5'], kind: 'figure', figureNote: '実験装置図' },
  { no: 58, year: 2013, exam: '本', topic: '工業的製法(鋼・NH₃・HNO₃・HF=蛍石+濃硫酸・O₂)', chapterId: 'chem_inorganic_ch13', problemIds: ['chem_inorganic_ch13_k3', 'chem_inorganic_ch13_p1', 'chem_inorganic_ch05_p2'], kind: 'knowledge' },
  { no: 59, year: 2013, exam: '本', topic: '14族単体(C₆₀・Si・Sn・Pb 希HCl)', chapterId: 'chem_inorganic_ch04', problemIds: ['chem_inorganic_ch04_k4', 'chem_inorganic_ch12_k1'], kind: 'knowledge' },
  { no: 60, year: 2013, exam: '本', topic: '硫黄化合物(H₂S還元性・濃硫酸脱水)', chapterId: 'chem_inorganic_ch02', problemIds: ['chem_inorganic_ch02_k2', 'chem_inorganic_ch02_p2'], kind: 'knowledge' },
  { no: 61, year: 2013, exam: '本', topic: '実験室Cl₂製法(液体A/固体B・下方置換)', chapterId: 'chem_inorganic_ch05', problemIds: ['chem_inorganic_ch05_f3', 'chem_inorganic_ch05_k2', 'chem_inorganic_ch27_m1', 'chem_inorganic_ch27_p1'], kind: 'figure', figureNote: '実験装置図' },
  { no: 62, year: 2013, exam: '追', topic: '鉱物と主成分元素(大理石=Ca, Fe誤)', chapterId: 'chem_inorganic_ch07', problemIds: ['chem_inorganic_ch07_k2', 'chem_inorganic_ch07_p2', 'chem_inorganic_ch09_p1'], kind: 'knowledge' },
  { no: 63, year: 2013, exam: '追', topic: '希ガス(最多=Ar・He軽い・Ne IE>Ar)', chapterId: 'chem_inorganic_ch01', problemIds: ['chem_inorganic_ch01_k6', 'chem_inorganic_ch01_k3'], kind: 'knowledge' },
  { no: 64, year: 2013, exam: '追', topic: 'CO₂(鍾乳洞・NaHCO₃・ギ酸脱水=CO・CaCO3+HCl)', chapterId: 'chem_inorganic_ch04', problemIds: ['chem_inorganic_ch04_k2', 'chem_inorganic_ch04_p1', 'chem_inorganic_ch05_p2'], kind: 'knowledge' },
  { no: 65, year: 2013, exam: '追', topic: 'アルミニウム(氷晶石・密度・強塩基・不動態・ミョウバン)', chapterId: 'chem_inorganic_ch08', problemIds: ['chem_inorganic_ch08_k1', 'chem_inorganic_ch08_k2', 'chem_inorganic_ch08_psup3'], kind: 'knowledge' },
  { no: 66, year: 2012, exam: '本', topic: '薬品の保存(HF=PE容器・NaOH・Na=石油・黄リン水中・褐色瓶)', chapterId: 'chem_inorganic_ch05', problemIds: ['chem_inorganic_ch05_k3', 'chem_inorganic_ch06_k1', 'chem_inorganic_ch03_p1'], kind: 'knowledge' },
  { no: 67, year: 2012, exam: '本', topic: '酸化物の反応(PbO2+希H₂SO₄で誤り)', chapterId: 'chem_inorganic_ch13', problemIds: ['chem_inorganic_ch13_k4'], kind: 'knowledge' },
  { no: 68, year: 2012, exam: '本', topic: 'オストワルト(NO水に溶けにくい・2:1)', chapterId: 'chem_inorganic_ch03', problemIds: ['chem_inorganic_ch03_k5', 'chem_inorganic_ch03_k2'], kind: 'calc' },
  { no: 69, year: 2012, exam: '本', topic: 'Mg・Ca(MgSO₄可溶・Ca水反応・Mg炎色なし)', chapterId: 'chem_inorganic_ch07', problemIds: ['chem_inorganic_ch07_k1', 'chem_inorganic_ch07_k3'], kind: 'knowledge' },
  { no: 70, year: 2012, exam: '本', topic: 'アンモニアソーダ法のフロー図(A=NH₃,B=CO₂)', chapterId: 'chem_inorganic_ch06', problemIds: ['chem_inorganic_ch06_f1', 'chem_inorganic_ch06_k2', 'chem_inorganic_ch06_p2', 'chem_inorganic_ch06_m1'], kind: 'figure', figureNote: '製法フロー図' },
  { no: 71, year: 2012, exam: '追', topic: '空気中放置で質量減少(風解)', chapterId: 'chem_inorganic_ch06', problemIds: ['chem_inorganic_ch06_k2', 'chem_inorganic_ch06_k3', 'chem_inorganic_ch06_k1'], kind: 'knowledge' },
  { no: 72, year: 2012, exam: '追', topic: 'NH₃をAlCl₃水溶液へ(沈殿)→発生操作', chapterId: 'chem_inorganic_ch08', problemIds: ['chem_inorganic_ch08_k2', 'chem_inorganic_ch01_k5'], kind: 'knowledge' },
  { no: 73, year: 2012, exam: '追', topic: 'ハロゲン(HF弱酸・次亜塩素酸の酸化数+1)', chapterId: 'chem_inorganic_ch01', problemIds: ['chem_inorganic_ch01_k2', 'chem_inorganic_ch13_k1', 'chem_inorganic_ch13_k3'], kind: 'knowledge' },
  { no: 74, year: 2012, exam: '追', topic: 'SO₂の性質(弱酸性・H₂Sと反応で白濁)', chapterId: 'chem_inorganic_ch02', problemIds: ['chem_inorganic_ch02_k2', 'chem_inorganic_ch02_k3', 'chem_inorganic_ch02_p1'], kind: 'knowledge' },
  { no: 75, year: 2011, exam: '本', topic: '身のまわり(ヨウ素昇華・ジュラルミン・ソルベー)', chapterId: 'chem_inorganic_ch16', problemIds: ['chem_inorganic_ch16_p1', 'chem_inorganic_ch19_k1', 'chem_inorganic_ch06_k2'], kind: 'knowledge' },
  { no: 76, year: 2011, exam: '本', topic: 'He,Ne,Ar(空気より軽い=Ar誤)', chapterId: 'chem_inorganic_ch01', problemIds: ['chem_inorganic_ch01_k3', 'chem_inorganic_ch01_k6'], kind: 'knowledge' },
  { no: 77, year: 2011, exam: '本', topic: '加熱変化(Cu(OH)₂→CuO・水和物・NaHCO₃→Na₂CO₃,H₂O,CO₂)', chapterId: 'chem_inorganic_ch13', problemIds: ['chem_inorganic_ch13_p2', 'chem_inorganic_ch06_p1', 'chem_inorganic_ch06_k2'], kind: 'knowledge' },
  { no: 78, year: 2011, exam: '本', topic: '同素体(S₈・黒鉛・C₆₀・赤黄リン・O₃)', chapterId: 'chem_inorganic_ch02', problemIds: ['chem_inorganic_ch02_p1', 'chem_inorganic_ch03_k4', 'chem_inorganic_ch03_k6', 'chem_inorganic_ch04_k3'], kind: 'knowledge' },
  { no: 79, year: 2011, exam: '本', topic: '金属と酸(Al希硝酸・Fe濃硝酸不動態・Au王水)', chapterId: 'chem_inorganic_ch03', problemIds: ['chem_inorganic_ch03_k2', 'chem_inorganic_ch03_k3', 'chem_inorganic_ch03_p1'], kind: 'knowledge' },
  { no: 80, year: 2011, exam: '追', topic: 'KBr水溶液を赤褐色にする気体(Cl₂)の発生', chapterId: 'chem_inorganic_ch01', problemIds: ['chem_inorganic_ch01_k2', 'chem_inorganic_ch14_p2'], kind: 'knowledge' },
  { no: 81, year: 2011, exam: '追', topic: 'Cu2+,Fe3+,Ag+処理の沈殿色/イオンA同定', chapterId: 'chem_inorganic_ch12', problemIds: ['chem_inorganic_ch12_k2', 'chem_inorganic_ch10_k2'], kind: 'knowledge' },
  { no: 82, year: 2010, exam: '本', topic: '窒素の酸化物(NOは銅+希硝酸、濃は誤)', chapterId: 'chem_inorganic_ch03', problemIds: ['chem_inorganic_ch03_k2', 'chem_inorganic_ch03_p1'], kind: 'knowledge' },
  { no: 83, year: 2010, exam: '本', topic: '過剰試薬で沈殿が溶けない組(Al3+とNH₃)', chapterId: 'chem_inorganic_ch08', problemIds: ['chem_inorganic_ch08_k2', 'chem_inorganic_ch10_k3'], kind: 'knowledge' },
  { no: 84, year: 2010, exam: '本', topic: 'ハロゲン/金属(Br2+KCl→Cl₂は誤・金属)', chapterId: 'chem_inorganic_ch01', problemIds: ['chem_inorganic_ch01_k2', 'chem_inorganic_ch01_m1', 'chem_inorganic_ch01_p1'], kind: 'knowledge' },
  { no: 85, year: 2019, exam: '本', topic: 'K₂CrO4+AgNO₃沈殿質量グラフ(限定試薬)', chapterId: 'chem_inorganic_ch10', problemIds: ['chem_inorganic_ch10_f1', 'chem_inorganic_ch10_k4', 'chem_inorganic_ch26_p1', 'chem_inorganic_ch22_p3'], kind: 'figure', figureNote: '沈殿質量グラフ' },
  { no: 86, year: 2017, exam: '本', topic: '黄銅20.0g→H₂Sで19.2g沈殿→Cu含有率', chapterId: 'chem_inorganic_ch10', problemIds: ['chem_inorganic_ch10_k5'], kind: 'calc' },
  { no: 87, year: 2016, exam: '追', topic: '第4周期遷移元素(最外殻電子数は族番号と不一致)', chapterId: 'chem_inorganic_ch09', problemIds: ['chem_inorganic_ch09_k3'], kind: 'knowledge' },
  { no: 88, year: 2016, exam: '追', topic: 'Fe₂(SO₄)₃濃度(NH₃→Fe(OH)₃→Fe₂O₃質量)', chapterId: 'chem_inorganic_ch09', problemIds: ['chem_inorganic_ch09_k3', 'chem_inorganic_ch09_k2'], kind: 'calc' },
  { no: 89, year: 2015, exam: '本', topic: '銅(熱濃硫酸・緑青・青銅=Cu-Sn誤・黄銅・Cu(OH)₂加熱)', chapterId: 'chem_inorganic_ch10', problemIds: ['chem_inorganic_ch10_k5', 'chem_inorganic_ch10_k4', 'chem_inorganic_ch10_k2'], kind: 'knowledge' },
  { no: 90, year: 2014, exam: '本', topic: 'Ag+,Cu2+,Fe3+ 硝酸酸性フロー(HCl→H₂S→NH₃)', chapterId: 'chem_inorganic_ch12', problemIds: ['chem_inorganic_ch12_f3', 'chem_inorganic_ch12_p2', 'chem_inorganic_ch12_k2'], kind: 'figure', figureNote: '分離フロー図' },
  { no: 91, year: 2013, exam: '本', topic: '銅(酸性でH₂S沈殿しない誤・電解精錬)', chapterId: 'chem_inorganic_ch10', problemIds: ['chem_inorganic_ch10_k4', 'chem_inorganic_ch25_p1', 'chem_inorganic_ch28_k2'], kind: 'knowledge' },
  { no: 92, year: 2013, exam: '追', topic: 'Fe3+と濃青色沈殿(K₄[Fe(CN)₆])', chapterId: 'chem_inorganic_ch09', problemIds: ['chem_inorganic_ch09_k1', 'chem_inorganic_ch09_k2', 'chem_inorganic_ch09_m1'], kind: 'knowledge' },
  { no: 93, year: 2013, exam: '追', topic: 'Ba2+,Pb2+,Zn2+硝酸酸性フロー・各沈殿の確認', chapterId: 'chem_inorganic_ch12', problemIds: ['chem_inorganic_ch12_f4', 'chem_inorganic_ch12_k1', 'chem_inorganic_ch12_k3', 'chem_inorganic_ch08_k1'], kind: 'figure', figureNote: '分離フロー図' },
  { no: 94, year: 2012, exam: '本', topic: '褐色沈殿(AgNO3+NaOH→Ag₂O)', chapterId: 'chem_inorganic_ch10', problemIds: ['chem_inorganic_ch10_k2', 'chem_inorganic_ch08_k2', 'chem_inorganic_ch08_k3'], kind: 'knowledge' },
  { no: 95, year: 2012, exam: '追', topic: 'Cr・Mn(KMnO₄はH₂O₂で酸化は誤=還元される)', chapterId: 'chem_inorganic_ch11', problemIds: ['chem_inorganic_ch11_k1', 'chem_inorganic_ch11_k2', 'chem_inorganic_ch11_p1'], kind: 'knowledge' },
  { no: 96, year: 2011, exam: '本', topic: '2組の沈殿(いずれか一方のみ沈殿)', chapterId: 'chem_inorganic_ch07', problemIds: ['chem_inorganic_ch07_k2', 'chem_inorganic_ch07_k3'], kind: 'knowledge' },
  { no: 97, year: 2008, exam: '本', topic: '2種金属イオンの一方のみ沈殿(a,b,c操作)', chapterId: 'chem_inorganic_ch12', problemIds: ['chem_inorganic_ch12_k2', 'chem_inorganic_ch12_k3', 'chem_inorganic_ch10_k2'], kind: 'knowledge' },
  { no: 98, year: 2007, exam: '本', topic: '遷移元素水溶液(KMnO₄の赤紫はMnO4-でありMn2+誤)', chapterId: 'chem_inorganic_ch11', problemIds: ['chem_inorganic_ch11_k1', 'chem_inorganic_ch11_k2', 'chem_inorganic_ch09_k3'], kind: 'knowledge' },
  { no: 99, year: 2007, exam: '追', topic: '鉄(Alより密度大・ステンレス・Agより伝導性は誤・赤さび・KSCN)', chapterId: 'chem_inorganic_ch09', problemIds: ['chem_inorganic_ch09_k1', 'chem_inorganic_ch09_k2', 'chem_inorganic_ch09_m1'], kind: 'knowledge' },
];

export const COVERAGE_KIND_LABEL: Record<CenterCoverageKind, string> = {
  knowledge: '知識・判断',
  calc: '計算',
  figure: '図・グラフ・装置図',
};

export interface CoverageChapterGroup {
  chapterId: string;
  chapterTitle: string;
  entries: CenterCoverageEntry[];
  /** この単元の演習問題（共通テスト型を含む）の総数 */
  problemCount: number;
  /** 台帳に紐づく演習問題の重複なし総数 */
  linkedProblemCount: number;
}

/** 単元ごとに台帳をまとめる（単元番号順） */
export function groupCoverageByChapter(entries: readonly CenterCoverageEntry[] = CENTER_COVERAGE): CoverageChapterGroup[] {
  const map = new Map<string, CenterCoverageEntry[]>();
  for (const e of entries) {
    const list = map.get(e.chapterId) ?? [];
    list.push(e);
    map.set(e.chapterId, list);
  }
  return [...map.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([chapterId, list]) => {
      const spec = ALL_CHEM_CHAPTER_SPECS.find(c => c.id === chapterId);
      const linked = new Set(list.flatMap(e => e.problemIds));
      return {
        chapterId,
        chapterTitle: spec?.unitTitle ?? chapterId,
        entries: [...list].sort((x, y) => y.year - x.year || x.no - y.no),
        problemCount: spec?.problems.length ?? 0,
        linkedProblemCount: linked.size,
      };
    });
}

export function coverageSummary(entries: readonly CenterCoverageEntry[] = CENTER_COVERAGE) {
  const byKind = { knowledge: 0, calc: 0, figure: 0 } as Record<CenterCoverageKind, number>;
  for (const e of entries) byKind[e.kind] += 1;
  return {
    total: entries.length,
    byKind,
    chapterCount: new Set(entries.map(e => e.chapterId)).size,
    years: [Math.min(...entries.map(e => e.year)), Math.max(...entries.map(e => e.year))] as const,
  };
}
