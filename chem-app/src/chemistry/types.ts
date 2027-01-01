import type { ChemCourseId } from './config';

export type ChemDifficultyLevel =
  | 'foundation'        // ★☆☆ 共通テスト基礎固め（確実に満点を取る土台）
  | 'kyotsu_standard'   // ★★☆ 共通テスト本番レベル（85%突破の主戦場）
  | 'kyotsu_2ji';       // ★★★ 共通テスト満点・国公立2次余裕レベル（差がつく探究・複合計算）

export type ChemQuestionFormat =
  | 'statement_judge'      // 正誤判定（適当／誤りを含むものを選べ）
  | 'calculation'          // 量的関係・数値計算（mol・濃度・pH・滴定・平衡・熱・電池）
  | 'experiment_inquiry'   // 実験操作・器具・グラフ・表の考察
  | 'dialogue_inquiry'     // 生徒と先生の探究会話・仮説検証
  | 'structure_synthesis'; // 構造決定・系統分離・反応経路

export interface ChemFigureSlide {
  url: string;
  label: string;
  caption?: string;
}

export interface ChemSubItem {
  id: string;
  /** 例: "問1", "問2(a)", "問2(b)" */
  label: string;
  /** 小問の問いかけ（単独大問では省略可） */
  prompt?: string;
  /** 対戦モード用。前の問いを見なくても解ける問題文 */
  battlePrompt?: string;
  /** 共通テスト本番形式のマーク番号ラベル（例: "ア", "イ", "1", "2"）。省略時は通し番号から自動付与 */
  markSlot?: string;
  /** 4択の選択肢（①〜④） */
  choices: readonly string[];
  /** 正解の 0-based index (0..3)。multiAnswer を使う設問では「正解のうち最小の index」を入れる */
  answer: number;
  /**
   * 「正しいものをすべて選べ」形式の正解（0-based index・昇順・2個以上）。
   * 指定すると解答UIはチェックボックス式の複数選択になり、完答（全一致）のときだけ正解になる。
   * 例: ①と③が正解 → [0, 2]（answer は 0 にしておく）
   */
  multiAnswer?: readonly number[];
  /**
   * 共通テスト形式への変換で選択肢を 4 → 5〜6 個に増やした設問の「元の選択肢数」（=4）。
   * 対戦モードなど 4 択固定の画面では、先頭 baseChoiceCount 個だけを使う。
   */
  baseChoiceCount?: number;
  /** 分野・スキルタグ（弱点分析に表示） */
  skill: string;
  /** 対策プリント流の鉄則・解法フレーム（例: "酸チーム H⁺ mol ＝ 塩基チーム OH⁻ mol"） */
  printRule?: string;
  /** 解法の根拠・計算過程 */
  explanation: string;
  /** ①〜④ それぞれの正誤理由 */
  reasons: readonly string[];
  /** 解き方のステップ（解説画面のステップ表示用） */
  steps?: readonly string[];
  /** 配点（共通テスト換算の目安） */
  points?: number;
  /** 難易度レベル（基礎／共テ本番／共テ満点・2次余裕） */
  difficulty?: ChemDifficultyLevel;
}

export interface ChemProblemSpec {
  id: string;
  title: string;
  format: ChemQuestionFormat;
  /** 問題文（実験リード文・表・条件・原子量などを含む） */
  stem: string;
  /** SVG Data URI などの図版（滴定曲線・電池・結晶格子・分離フロー等） */
  imageUrl?: string;
  imageCaption?: string;
  /** 複数図版・グラフ切り替え用（マナトビリスニング第6問B式のカルーセル表示） */
  figures?: readonly ChemFigureSlide[];
  /** 実験条件・測定結果の構造化テーブル（セルタップで ○ / × 書き込み可能） */
  dataTable?: ChemSummaryTable;
  subItems: readonly ChemSubItem[];
  /** 周辺知識・語呂合わせ・共通テストの引っかかりポイント */
  surroundingKnowledge: readonly string[];
}

export interface ChemSummaryFormula {
  label: string;
  expr: string;
  note?: string;
}

export interface ChemSummaryTable {
  caption?: string;
  headers: readonly string[];
  rows: readonly (readonly string[])[];
}

/** 1画面に収まる単元別「まとめプリント」データ */
export interface ChemSummarySheet {
  /** 単元の核心キャッチコピー（1行） */
  subtitle: string;
  /** 最重要公式・反応式・定義（2〜3項目） */
  formulas: readonly ChemSummaryFormula[];
  /** 1画面で比較できる整理表（3〜5行） */
  table: ChemSummaryTable;
  /** 共通テストの急所・ひっかけ対策（2項目） */
  traps: readonly string[];
}

export interface ChemChapterSpec {
  /** 必ず `${course}_...` で始まる一意ID */
  id: string;
  course: ChemCourseId;
  /** ChapterSelection の上部タブ名（例: "第1章 物質の構成と分離"） */
  tabTitle: string;
  /** 単元カードの見出し（例: "第1回 純物質と混合物・分離と精製"） */
  unitTitle: string;
  /** 学習テーマ一覧 */
  topics: readonly string[];
  /** 演習の前に1画面で提示する「まとめプリント」（問題中・解説中も再表示可能） */
  summarySheet?: ChemSummarySheet;
  /** 単元の標準ターゲット難易度（省略時は自動判定） */
  targetLevel?: ChemDifficultyLevel;
  problems: readonly ChemProblemSpec[];
}

export interface ChemMockItem extends ChemSubItem {
  stem: string;
  points: number;
  imageUrl?: string;
  imageCaption?: string;
  /** 目標解答時間の目安（分） */
  targetMinutes?: number;
}

export interface ChemMockDialogueLine {
  speaker: string;
  text: string;
}

export interface ChemMockSection {
  id: string;
  daimonLabel: string;
  title: string;
  /** 大問ごとの目安解答時間（分） */
  recommendedMinutes?: number;
  leadText?: string;
  /** 共通テスト本番形式の実験測定データ表・比較条件表 */
  dataTable?: ChemSummaryTable;
  /** 共通テスト本番形式の生徒・先生の探究会話ボックス */
  dialogue?: readonly ChemMockDialogueLine[];
  imageUrl?: string;
  imageCaption?: string;
  /** 複数図版・グラフ切り替え用（マナトビリスニング第6問B式のカルーセル表示） */
  figures?: readonly ChemFigureSlide[];
  items: readonly ChemMockItem[];
}

export interface ChemMockExamSpec {
  id: string;
  course: ChemCourseId;
  /** 'basic' = 共通テスト『化学基礎』（30分・50点換算）, 'advanced' = 共通テスト『化学』（60分・100点換算） */
  examCategory: 'basic' | 'advanced';
  round: number;
  title: string;
  subtitle: string;
  /** 模試全体の難易度・対象レベル表示 */
  levelBadge?: string;
  /** 問題冊子冒頭の「必要があれば次の値を用いよ」共通定数・原子量一覧 */
  constantsNote?: string;
  timeLimitMinutes: number;
  totalPoints: number;
  sections: readonly ChemMockSection[];
}

export interface ChemLabTaskSpec {
  id: string;
  key: string;
  course: ChemCourseId;
  categoryLabel: '実験考察' | '計算立式' | '無機系統分離' | '有機構造決定';
  round?: number;
  title: string;
  instruction: string;
  /** 実験データ・元素分析値・反応条件などの資料文 */
  source?: string;
  /** 記述の目安（例: "目安：80〜140字（反応式＋理由）"） */
  target: string;
  /** 模範解答 */
  model: string;
  /** 採点ポイント・解説 */
  commentary: string;
  /** 自己点検チェックリスト */
  checklist: readonly string[];
}
