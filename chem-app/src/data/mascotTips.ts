/**
 * ===================================================================
 * とびら君の「ミニ豆知識」データ
 * ===================================================================
 *
 * ■ なぜコンポーネントから切り出したのか
 * 以前は DoorMascot.tsx の中に文字列配列が直接書かれていて、
 *   ・毎回ランダムに1つ出すだけ（同じものが何度も続く／一生出ないものがある）
 *   ・分野が分からないので「今の自分に関係あるか」が判断できない
 *   ・何種類あるのか、どれを見たのかが分からない
 * という状態だった。
 *
 * 豆知識は「タイトル画面で受け取る、いちばん軽い復習教材」である。
 * そこで単なる文字列ではなく **分野（category）を持つデータ** にして、
 *   ① カテゴリを表示して「何の話か」を一目で分かるようにする
 *   ② 一度見たものを覚えておき、**未読を優先**して出す（＝全部に必ず出会える）
 *   ③ 「何個中いくつ見たか」を出して、集めていく手応えを作る
 * という3つの付加価値を成立させる。
 *
 * ■ 口調のルール（既存のセリフと揃えること）
 *   ・基本は「です・ます」。行動をうながす時だけ「〜しよう」。
 *   ・1文が長くなりすぎないよう、句点で区切って2文までにする。
 *   ・記号や添字は Unicode で完成させて書く（textFormatter を通さない素の <p> に出すため）。
 *
 * ■ 科目（subject）を持たせた理由
 * ある科目の豆知識を別の科目の画面で出しても学習の役に立たない。
 * そこで各豆知識に **どの科目の画面で出してよいか** を持たせ、
 * 画面側が subject を渡してその科目のものだけを出すようにしている。
 *   ・'common' … どの科目でも役に立つ（学習法・試験の作法）
 *   ・教科ID（'chem_organic' など） … その科目専用
 * 科目を足すときは、分野（TipCategory）と CATEGORY_SUBJECT に1行ずつ足し、豆知識を並べる。
 */

/** 豆知識の分野。表示用のラベルと絵文字をここで一元管理する。 */
export type TipCategory =
  // ── 科目を問わない試験の作法 ──
  | 'exam'
  // ── 化学で扱う分野 ──
  | 'chemCalc'
  | 'chemTheory'
  | 'chemInorganic'
  | 'chemOrganic'
  | 'chemTraining';

// 教科IDの型は data/subjects.ts の SubjectKey が唯一の定義
import type { SubjectKey } from './subjects';

/**
 * 画面側が渡してくる「いま開いている科目」。
 * 実体は SubjectKey（アプリ全体で唯一の教科ID定義）。
 */
export type TipSubject = SubjectKey;

/**
 * 豆知識を出してよい範囲。
 *   'common' … どの科目でも出す（マークの読み方など科目に依らない作法）
 *   他       … その科目専用
 */
export type TipSubjectScope = 'common' | TipSubject;

export interface TipCategoryMeta {
  /** 吹き出しに出す短いラベル */
  label: string;
  /** ラベルの先頭につける絵文字 */
  emoji: string;
}

export const TIP_CATEGORIES: Record<TipCategory, TipCategoryMeta> = {
  exam: { label: '共通テスト対策', emoji: '🎯' },
  chemCalc: { label: 'mol・計算のコツ', emoji: '🧮' },
  chemTheory: { label: '理論化学の要点', emoji: '⚗️' },
  chemInorganic: { label: '無機物質の暗記', emoji: '🧪' },
  chemOrganic: { label: '有機・高分子', emoji: '🔬' },
  chemTraining: { label: '毎日の学び方', emoji: '🏃' },
};

/**
 * 分野がどの科目に属するかの対応。
 * 豆知識1件ごとに subject を書き忘れても、分野から自動で決まるようにしておく
 * （＝データ追加時の事故を構造的に防ぐ）。
 */
export const CATEGORY_SUBJECT: Record<TipCategory, TipSubjectScope> = {
  exam: 'common',
  chemCalc: 'common',
  chemTheory: 'common',
  chemInorganic: 'common',
  chemOrganic: 'common',
  chemTraining: 'common',
};

export interface MascotTip {
  /**
   * 既読管理に使う安定した ID。
   * ★並べ替えても既読が壊れないよう、配列の添字ではなく固定の文字列にする★
   * 文言を直しても既読を保ちたいので、ID は内容とは独立に振る。
   */
  id: string;
  category: TipCategory;
  text: string;
  /**
   * どの科目の画面で出すか。
   * 省略時は CATEGORY_SUBJECT から分野に応じて決まる（書き忘れ防止）。
   */
  subject?: TipSubjectScope;
}

export const mascotTips: MascotTip[] = [
  { id: 't08', category: 'exam', subject: 'common', text: '選択肢問題は「明らかに違う選択肢」から消去。極端な値や単位ミスの選択肢は外しやすい。' },
  { id: 't14', category: 'exam', subject: 'common', text: '「正しいものを選べ」か「誤っているものを選べ」か、設問の指示に必ず印をつけてから解こう。' },
  { id: 't15', category: 'exam', subject: 'common', text: '分からない問題は印をつけて次へ進みます。1問に引きずられず、最後に戻って解く時間を残そう。' },

  // ── 🧮 mol・計算のコツ ──
  { id: 'ch_ca01', category: 'chemCalc', text: '物質量 [mol] は 質量 [g] ÷ モル質量 [g/mol]。単位をつけて式を書くと、かけ忘れ・割り忘れが減ります。' },
  { id: 'ch_ca02', category: 'chemCalc', text: '標準状態（0℃・1.013×10⁵ Pa）の気体は 1 mol で 22.4 L。標準状態かどうかを必ず確認しよう。' },
  { id: 'ch_ca03', category: 'chemCalc', text: 'モル濃度 [mol/L] は 溶質の物質量 ÷ 溶液の体積。「溶媒」ではなく「溶液」の体積で割ります。' },
  { id: 'ch_ca04', category: 'chemCalc', text: '中和の量的関係は 酸の価数×物質量＝塩基の価数×物質量。価数のかけ忘れに注意しよう。' },
  { id: 'ch_ca05', category: 'chemCalc', text: '有効数字は、問題文の数値のうち最も桁数の少ないものに合わせます。途中計算は1桁多めに持つと安全です。' },
  { id: 'ch_ca06', category: 'chemCalc', text: '状態方程式 PV＝nRT は、圧力・体積・温度の単位をそろえてから代入します。温度は必ず絶対温度（K）で。' },
  { id: 'ch_ca07', category: 'chemCalc', text: '反応式の係数比は物質量の比です。質量の比ではないので、まず mol に直してから比べよう。' },

  // ── ⚗️ 理論化学の要点 ──
  { id: 'ch_th01', category: 'chemTheory', text: 'ルシャトリエの原理：平衡は条件の変化をやわらげる向きに移動します。触媒は平衡の位置を変えません。' },
  { id: 'ch_th02', category: 'chemTheory', text: '酸化数は単体で0。化合物中の H は +1、O は −2 が基本です（過酸化物などは例外）。' },
  { id: 'ch_th03', category: 'chemTheory', text: '酸化剤は電子を受け取り（自身は還元され）、還元剤は電子を失います（自身は酸化されます）。' },
  { id: 'ch_th04', category: 'chemTheory', text: '沸点上昇・凝固点降下は溶質粒子の総数で決まります。電解質は電離後の粒子数で数えよう。' },
  { id: 'ch_th05', category: 'chemTheory', text: '電池の負極では酸化、正極では還元が起こり、電子は導線を負極から正極へ流れます。' },
  { id: 'ch_th06', category: 'chemTheory', text: '電気分解では 電気量＝電流×時間。ファラデー定数 9.65×10⁴ C/mol で電子の物質量に直します。' },
  { id: 'ch_th07', category: 'chemTheory', text: '強酸と強塩基の中和滴定は指示薬を選びません。弱酸と強塩基ならフェノールフタレインが目安です。' },

  // ── 🧪 無機物質の暗記 ──
  { id: 'ch_in01', category: 'chemInorganic', text: '気体の捕集は、水に溶けにくいなら水上置換。水に溶けて空気より軽ければ上方置換、重ければ下方置換です。' },
  { id: 'ch_in02', category: 'chemInorganic', text: '塩素を乾燥させるときは、先に水で塩化水素を除き、次に濃硫酸で水を除きます。順番が大切です。' },
  { id: 'ch_in03', category: 'chemInorganic', text: '炎色反応：Li 赤、Na 黄、K 赤紫、Ca 橙赤、Sr 紅、Ba 黄緑、Cu 青緑。語呂で一気に覚えよう。' },
  { id: 'ch_in04', category: 'chemInorganic', text: '沈殿の色：AgCl は白、AgBr は淡黄、AgI は黄。Cu(OH)₂ は青白、Fe(OH)₃ は赤褐色です。' },
  { id: 'ch_in05', category: 'chemInorganic', text: 'アンモニア水を過剰に加えると、Cu²⁺ や Zn²⁺ の沈殿は錯イオンをつくって溶けます。Al³⁺ や Fe³⁺ は溶けません。' },
  { id: 'ch_in06', category: 'chemInorganic', text: '濃硫酸には脱水作用・酸化作用・不揮発性などの性質があります。何を利用しているかで使い分けよう。' },

  // ── 🔬 有機・高分子 ──
  { id: 'ch_or01', category: 'chemOrganic', text: '構造決定は 元素分析→分子式→官能基の反応→構造式 の順に絞り込みます。条件を表にして整理しよう。' },
  { id: 'ch_or02', category: 'chemOrganic', text: 'ヨードホルム反応は CH₃CO– または CH₃CH(OH)– をもつ化合物で起こり、黄色沈殿が生じます。' },
  { id: 'ch_or03', category: 'chemOrganic', text: '銀鏡反応やフェーリング反応が陽性なら、還元性をもつアルデヒド基（ホルミル基）があります。' },
  { id: 'ch_or04', category: 'chemOrganic', text: 'アルコールの酸化：第一級はアルデヒドを経てカルボン酸、第二級はケトン、第三級は酸化されにくいです。' },
  { id: 'ch_or05', category: 'chemOrganic', text: '芳香族化合物の分離は酸性の強さ（カルボン酸＞炭酸＞フェノール）の順に塩基で抽出します。' },
  { id: 'ch_or06', category: 'chemOrganic', text: 'アミノ酸は等電点で正味の電荷が0です。pH が等電点より低いと陽イオン、高いと陰イオンとして動きます。' },
  { id: 'ch_or07', category: 'chemOrganic', text: 'ビウレット反応はペプチド結合（トリペプチド以上）、キサントプロテイン反応はベンゼン環をもつアミノ酸で呈色します。' },

  // ── 🏃 毎日の学び方 ──
  { id: 'ch_tr01', category: 'chemTraining', text: '化学式や反応式は「見る」より「白紙に書いて再現する」ほうが記憶に残ります。' },
  { id: 'ch_tr02', category: 'chemTraining', text: '間違えた問題は、正解の理由に加えて「ほかの選択肢がなぜ違うか」まで読むと、同じ型に強くなります。' },
  { id: 'ch_tr03', category: 'chemTraining', text: '計算問題は毎日1問でも解く習慣が得点力になります。週末にまとめてやるより、短くても毎日が効きます。' },
  { id: 'ch_tr04', category: 'chemTraining', text: 'グラフ問題は、軸・単位・折れ曲がる点が何を表すかを先に言葉にしてから選択肢を見よう。' },
];

/** 総数（吹き出しの「◯／◯個」表示に使う） */
export const TIP_TOTAL = mascotTips.length;

/**
 * 豆知識が実際にどの範囲に属するかを返す。
 * subject が書かれていなければ分野から補う（データ追加時の書き忘れを吸収する）。
 */
export function tipScopeOf(tip: MascotTip): TipSubjectScope {
  return tip.subject ?? CATEGORY_SUBJECT[tip.category];
}

/**
 * 指定した科目の画面で出してよい豆知識だけを返す。
 *
 *   ・'common'       … 常に含める
 *   ・科目専用        … 一致したときだけ含める
 *
 * 科目を渡さない場合は全件返す（既存の呼び出しを壊さないため）。
 */
export function tipsForSubject(subject?: TipSubject): MascotTip[] {
  if (!subject) return mascotTips;
  return mascotTips.filter((tip) => {
    const scope = tipScopeOf(tip);
    return scope === 'common' || scope === subject;
  });
}

