/**
 * LR：和歌山県立医科大学 化学（2次・前期日程）予想問題。化学ガチャの大当たり。
 *   問題・解答用紙・解答解説・出題分析を1冊にまとめた白黒・B5判の書き下ろし。大学の過去問・公式問題ではない。
 * このファイルは scripts/niji-chem/build.py が作る（手で直さない）。原稿は scripts/niji-chem/wakayamamed.tex。
 */
import type { GachaPrintDef } from './gachaPrints.generated';

export const WAKAYAMAMED_MOCK_PRINTS: readonly GachaPrintDef[] = [
  {
    id: 'print_lr_wakayamamed_1',
    label: '和歌山県立医科大学 化学2次 予想問題 第1回',
    subject: 'chem_theory',
    category: '演習プリント',
    file: '/prints/print_lr_wakayamamed_1.pdf',
    thumb: '/prints/thumbs/print_lr_wakayamamed_1.webp',
    pages: 14,
    kb: 193,
    description: '本番と同じ白黒の冊子形式。問題・解答用紙・解答解説・出題分析つきのオリジナル予想問題です。和歌山県立医科大学の公式問題ではありません。',
  },
];
