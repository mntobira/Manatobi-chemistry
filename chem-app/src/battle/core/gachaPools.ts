/**
 * 英検版のガチャ2種（保存済みプールID 'kyotsu' / 'niji' は互換性のため維持）：
 *   ・kyotsu（「英検 とびらコレクション」）… 5級・4級・3級・準2級の冊子＆学習プリント＋着せ替え装飾
 *   ・niji  （「英検 がんばる自習室」）    … 準2級プラス・2級・準1級の冊子＆学習プリント＋自習室の装飾・お供・ステージ
 *
 * このファイルは ITEMS を import しない（growthItems → ここ の循環を避けるため、ID だけ持つ）。
 */
import { ADVANCED_MOCK_PRINT_IDS } from '../../data/kyotsuMockPrints';
import { CHEM_MOCK_PDF_ROUNDS } from '../../chemistry/pdfCounts';
import { NIJI_MOCK_PRINTS } from '../../data/nijiMockPrints';
import { KOBE_MOCK_PRINTS } from '../../data/kobeMockPrints';
import { OSAKA_MOCK_PRINTS } from '../../data/osakaMockPrints';
import { RITSU_MOCK_PRINTS } from '../../data/ritsuMockPrints';
import { NAGOYA_MOCK_PRINTS } from '../../data/nagoyaMockPrints';
import { KYUSHU_MOCK_PRINTS } from '../../data/kyushuMockPrints';
import { HIROSHIMA_MOCK_PRINTS } from '../../data/hiroshimaMockPrints';
import { OKAYAMA_MOCK_PRINTS } from '../../data/okayamaMockPrints';
import { KANAZAWA_MOCK_PRINTS } from '../../data/kanazawaMockPrints';
import { OMU_MOCK_PRINTS } from '../../data/omuMockPrints';
import { SHIZUOKA_MOCK_PRINTS } from '../../data/shizuokaMockPrints';
import { KUMAMOTO_MOCK_PRINTS } from '../../data/kumamotoMockPrints';
import { YAMAGUCHI_MOCK_PRINTS } from '../../data/yamaguchiMockPrints';
import { TOYAMA_MOCK_PRINTS } from '../../data/toyamaMockPrints';
import { GIFU_MOCK_PRINTS } from '../../data/gifuMockPrints';
import { MIE_MOCK_PRINTS } from '../../data/mieMockPrints';
import { KAGOSHIMA_MOCK_PRINTS } from '../../data/kagoshimaMockPrints';
import { TOKUSHIMA_MOCK_PRINTS } from '../../data/tokushimaMockPrints';
import { IBARAKI_MOCK_PRINTS } from '../../data/ibarakiMockPrints';
import { EHIMEH_MOCK_PRINTS } from '../../data/ehimehMockPrints';
import { KAGAWA_MOCK_PRINTS } from '../../data/kagawaMockPrints';
import { WAKAYAMA_MOCK_PRINTS } from '../../data/wakayamaMockPrints';
import { TOKYO_MOCK_PRINTS } from '../../data/tokyoMockPrints';
import { KYOTO_MOCK_PRINTS } from '../../data/kyotoMockPrints';
import { ISCT_MOCK_PRINTS } from '../../data/isctMockPrints';
import { TSUKUBA_MOCK_PRINTS } from '../../data/tsukubaMockPrints';
import { CHIBA_MOCK_PRINTS } from '../../data/chibaMockPrints';
import { YNU_MOCK_PRINTS } from '../../data/ynuMockPrints';
import { NIIGATA_MOCK_PRINTS } from '../../data/niigataMockPrints';
import { SHINSHU_MOCK_PRINTS } from '../../data/shinshuMockPrints';
import { TOTTORI_MOCK_PRINTS } from '../../data/tottoriMockPrints';
import { SHIMANEH_MOCK_PRINTS } from '../../data/shimanehMockPrints';
import { KOCHI_MOCK_PRINTS } from '../../data/kochiMockPrints';
import { SAGA_MOCK_PRINTS } from '../../data/sagaMockPrints';
import { NAGASAKI_MOCK_PRINTS } from '../../data/nagasakiMockPrints';
import { OITA_MOCK_PRINTS } from '../../data/oitaMockPrints';
import { MIYAZAKI_MOCK_PRINTS } from '../../data/miyazakiMockPrints';
import { RYUKYU_MOCK_PRINTS } from '../../data/ryukyuMockPrints';
import { FUKUI_MOCK_PRINTS } from '../../data/fukuiMockPrints';
import { NCU_MOCK_PRINTS } from '../../data/ncuMockPrints';
import { NIT_MOCK_PRINTS } from '../../data/nitMockPrints';
import { WAKAYAMAMED_MOCK_PRINTS } from '../../data/wakayamamedMockPrints';
import { FWU_MOCK_PRINTS } from '../../data/fwuMockPrints';
import { UEC_MOCK_PRINTS } from '../../data/uecMockPrints';
import { OCHA_MOCK_PRINTS } from '../../data/ochaMockPrints';
import { YCU_MOCK_PRINTS } from '../../data/ycuMockPrints';
import { KYUTECH_MOCK_PRINTS } from '../../data/kyutechMockPrints';
import { TMU_MOCK_PRINTS } from '../../data/tmuMockPrints';
import { KAIYODAI_MOCK_PRINTS } from '../../data/kaiyodaiMockPrints';
import { GAKUGEI_MOCK_PRINTS } from '../../data/gakugeiMockPrints';
import { FPU_MOCK_PRINTS } from '../../data/fpuMockPrints';
import { KANKYO_MOCK_PRINTS } from '../../data/kankyoMockPrints';
import { AUE_MOCK_PRINTS } from '../../data/aueMockPrints';
import { TUAT_MOCK_PRINTS } from '../../data/tuatMockPrints';
import { SAITAMA_MOCK_PRINTS } from '../../data/saitamaMockPrints';
import { HOKUDAI_MOCK_PRINTS } from '../../data/hokudaiMockPrints';
import { TOHOKU_MOCK_PRINTS } from '../../data/tohokuMockPrints';
import { HIROSAKI_MOCK_PRINTS } from '../../data/hirosakiMockPrints';
import { IWATE_MOCK_PRINTS } from '../../data/iwateMockPrints';
import { AKITA_MOCK_PRINTS } from '../../data/akitaMockPrints';
import { YAMAGATA_MOCK_PRINTS } from '../../data/yamagataMockPrints';
import { FUKUSHIMA_MOCK_PRINTS } from '../../data/fukushimaMockPrints';
import { UTSUNOMIYA_MOCK_PRINTS } from '../../data/utsunomiyaMockPrints';
import { GUNMA_MOCK_PRINTS } from '../../data/gunmaMockPrints';

export type GachaPoolId = 'kyotsu' | 'niji';

export interface GachaPoolDef {
  id: GachaPoolId;
  /** バナーの見出し */
  title: string;
  /** 切替タブの短い名前 */
  short: string;
  /** 切替タブの1行目：どの科目のガチャか */
  subject: string;
  /** LR の中身（提供割合・ピックアップの説明に使う） */
  lrName: string;
  lrNote: string;
  /** UR の目玉に優先する科目 */
  preferSubjects: readonly string[];
}

/** 保存済みプールIDは維持し、化学基礎（物質の構成・変化）と化学4分野（理論・無機・有機・高分子）の2シリーズに整理する。 */
export const GACHA_POOLS: readonly GachaPoolDef[] = [
  {
    id: 'kyotsu',
    title: '化学基礎 とびらコレクション',
    short: 'とびらコレクション',
    subject: '化学基礎',
    lrName: `化学基礎の通し模試PDF（全${CHEM_MOCK_PDF_ROUNDS.basic}回）`,
    lrNote: `共通テスト『化学基礎』（物質の構成・化学結合・物質量・酸塩基・酸化還元・電池）の学習を彩る実験ゴーグル・白衣風フレーム・着せ替え装飾を収録。通し模試の問題冊子・マークシート・詳解PDF（全${CHEM_MOCK_PDF_ROUNDS.basic}回）はこのガチャの大当たりです。演習問題・模試のWeb受験・用語帳は学習画面から無料で利用できます。`,
    preferSubjects: ['chem_basic_matter', 'chem_basic_change'],
  },
  {
    id: 'niji',
    title: '化学 がんばる実験・自習室',
    short: 'がんばる実験室',
    subject: '化学',
    lrName: `化学の通し模試PDF（全${CHEM_MOCK_PDF_ROUNDS.advanced}回）・大学別2次予想PDF`,
    lrNote: `共通テスト〜国公立2次を見据えた『化学』（理論・無機・有機・高分子）向けの限定装備・お供・自習室ステージ背景を収録。通し模試の問題冊子・マークシート・詳解PDF（全${CHEM_MOCK_PDF_ROUNDS.advanced}回）と、大学別の2次試験 予想問題PDF（オリジナル。各大学の公式問題ではありません）はこのガチャの大当たりです。演習問題・模試のWeb受験・用語帳は学習画面から無料で利用できます。`,
    preferSubjects: ['chem_theory', 'chem_inorganic', 'chem_organic', 'chem_polymer'],
  },
];

export const DEFAULT_GACHA_POOL: GachaPoolId = 'kyotsu';

export function gachaPoolOf(id: GachaPoolId): GachaPoolDef {
  return GACHA_POOLS.find((p) => p.id === id) ?? GACHA_POOLS[0];
}

/** がんばる自習室ガチャ専用の限定装飾（とびらコレクションからは出ない） */
export const NIJI_NEW_ITEM_IDS: readonly string[] = [
  'hat_hachimaki_red', 'hat_hachimaki_navy', 'hat_hachimaki_gold',
  'aura_pencil', 'aura_pencil_gold',
  'wall_campus', 'wall_sheet', 'wall_nightdesk', 'wall_dawn',
  'frame_niji_ink', 'frame_niji_sakura', 'frame_niji_midnight',
  // 英検上位級・自習室向けの追加限定装飾
  'hat_eiken_scholar_beret', 'hat_eiken_pass_crown',
  'glasses_eiken_reader', 'glasses_eiken_gold',
  'cheek_eiken_focus',
  'aura_eiken_english', 'aura_eiken_pass_stars',
  'frame_eiken_navy', 'frame_eiken_royal',
  'comp_eiken_study_owl',
];

/** 大学別の予想問題（英検版では空配列） */
export const UNIV_MOCK_PRINT_IDS: readonly string[] = [
  ...NIJI_MOCK_PRINTS, ...KOBE_MOCK_PRINTS, ...OSAKA_MOCK_PRINTS, ...RITSU_MOCK_PRINTS, ...NAGOYA_MOCK_PRINTS, ...KYUSHU_MOCK_PRINTS, ...HIROSHIMA_MOCK_PRINTS, ...OKAYAMA_MOCK_PRINTS, ...KANAZAWA_MOCK_PRINTS, ...OMU_MOCK_PRINTS, ...SHIZUOKA_MOCK_PRINTS, ...KUMAMOTO_MOCK_PRINTS, ...YAMAGUCHI_MOCK_PRINTS, ...TOYAMA_MOCK_PRINTS, ...GIFU_MOCK_PRINTS, ...MIE_MOCK_PRINTS, ...KAGOSHIMA_MOCK_PRINTS, ...TOKUSHIMA_MOCK_PRINTS, ...IBARAKI_MOCK_PRINTS, ...EHIMEH_MOCK_PRINTS, ...KAGAWA_MOCK_PRINTS, ...WAKAYAMA_MOCK_PRINTS, ...TOKYO_MOCK_PRINTS, ...KYOTO_MOCK_PRINTS, ...ISCT_MOCK_PRINTS, ...TSUKUBA_MOCK_PRINTS, ...CHIBA_MOCK_PRINTS, ...YNU_MOCK_PRINTS, ...NIIGATA_MOCK_PRINTS, ...SHINSHU_MOCK_PRINTS, ...TOTTORI_MOCK_PRINTS, ...SHIMANEH_MOCK_PRINTS, ...KOCHI_MOCK_PRINTS, ...SAGA_MOCK_PRINTS, ...NAGASAKI_MOCK_PRINTS, ...OITA_MOCK_PRINTS, ...MIYAZAKI_MOCK_PRINTS, ...RYUKYU_MOCK_PRINTS, ...FUKUI_MOCK_PRINTS, ...NCU_MOCK_PRINTS, ...NIT_MOCK_PRINTS, ...WAKAYAMAMED_MOCK_PRINTS, ...FWU_MOCK_PRINTS, ...UEC_MOCK_PRINTS, ...OCHA_MOCK_PRINTS, ...YCU_MOCK_PRINTS, ...KYUTECH_MOCK_PRINTS, ...TMU_MOCK_PRINTS, ...KAIYODAI_MOCK_PRINTS, ...GAKUGEI_MOCK_PRINTS, ...FPU_MOCK_PRINTS, ...KANKYO_MOCK_PRINTS, ...AUE_MOCK_PRINTS, ...TUAT_MOCK_PRINTS, ...SAITAMA_MOCK_PRINTS,
  ...HOKUDAI_MOCK_PRINTS, ...TOHOKU_MOCK_PRINTS, ...HIROSAKI_MOCK_PRINTS, ...IWATE_MOCK_PRINTS,
  ...AKITA_MOCK_PRINTS, ...YAMAGATA_MOCK_PRINTS, ...FUKUSHIMA_MOCK_PRINTS, ...UTSUNOMIYA_MOCK_PRINTS,
  ...GUNMA_MOCK_PRINTS,
].map((p) => p.id);

/** がんばる自習室ガチャだけで出るもの */
export const NIJI_ONLY_IDS: ReadonlySet<string> = new Set([...NIJI_NEW_ITEM_IDS, ...UNIV_MOCK_PRINT_IDS, ...ADVANCED_MOCK_PRINT_IDS]);

/** がんばる自習室ガチャでも出る共通の装備（ポーズ・枠・帽子・メガネ・ほっぺ・オーラ・壁紙・ステージ・お供をバランスよく収録） */
export const NIJI_SHARED_IDS: readonly string[] = [
  // 37年過去問分析＆満点バイブル（PDF）
  'print_level_listening_howto',
  // ポーズ・フレーム
  'pose_studying', 'pose_thinking', 'pose_listening', 'pose_trophy', 'pose_good',
  'frame_prism', 'frame_galaxy', 'frame_midnight', 'frame_constellation', 'frame_graph', 'frame_n_slate', 'frame_n_moss',
  // 帽子・メガネ・ほっぺ・オーラ
  'hat_graduation', 'hat_beanie_navy', 'hat_wizard', 'hat_headphones', 'hat_beret', 'hat_cap_black',
  'glasses_round', 'glasses_square', 'glasses_monocle', 'glasses_star', 'glasses_square_brown',
  'cheek_blush', 'cheek_sticker', 'cheek_star', 'cheek_sparkle_blue',
  'aura_abc', 'aura_notes', 'aura_flame', 'aura_stars', 'aura_sparkle', 'aura_snow',
  // 壁紙・ホーム背景（ステージ）
  'wall_grid', 'wall_lined', 'wall_library', 'wall_english', 'wall_chalk', 'wall_night', 'wall_blueprint', 'wall_starlit', 'wall_gold',
  'stage_library', 'stage_aurora', 'stage_starlit', 'stage_forest', 'stage_ocean', 'stage_desert',
  // お供（カギノスケ）
  'comp_key_silver', 'comp_key_mint', 'comp_key_sky', 'comp_key_night', 'comp_key_aurora',
  'comp_key_cocoa', 'comp_key_forest', 'comp_key_teal', 'comp_key_emerald', 'comp_key_galaxy',
];

const UPPER_EIKEN_GRADES = ['pre2plus', '2', 'pre1', '1'] as const;
const BASIC_EIKEN_GRADES = ['5', '4', '3', 'pre2'] as const;

function eikenPrintGradeOf(id: string): string | null {
  if (!id.startsWith('print_eiken_')) return null;
  if (id.includes('_written_')) return id.slice('print_eiken_'.length).split('_written_')[0];
  for (const prefix of [
    'print_eiken_wordbook2_',
    'print_eiken_wordbook_',
    'print_eiken_drill_short_',
    'print_eiken_guide_',
    'print_eiken_writing_',
  ]) {
    if (id.startsWith(prefix)) return id.slice(prefix.length);
  }
  return null;
}

/** そのアイテムがガチャの種類 pool に入るか（ガチャで出る物かどうかの判定は呼び出し側） */
export function inGachaPool(id: string, pool: GachaPoolId): boolean {
  const eikenGrade = eikenPrintGradeOf(id);
  if (eikenGrade) {
    return pool === 'niji'
      ? (UPPER_EIKEN_GRADES as readonly string[]).includes(eikenGrade)
      : (BASIC_EIKEN_GRADES as readonly string[]).includes(eikenGrade);
  }
  if (pool === 'niji') return NIJI_ONLY_IDS.has(id) || NIJI_SHARED_IDS.includes(id);
  return !NIJI_ONLY_IDS.has(id);
}
