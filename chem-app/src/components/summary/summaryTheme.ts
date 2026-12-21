import type { CSSProperties } from 'react';

/** アプリ共通の配色。文字は黒、飾りはクリーム＋ローズ＋ネイビー（紫の文字・紫の地は使わない） */
export const C = {
  ink: '#1F1B24',
  navy: '#2C3E50',
  rose: '#CE9191',
  line: '#E7E0D0',
  lineStrong: '#D2C9B4',
  tint: '#F4EFE4',
  dash: '#D8D0BE',
  muted: '#5F5966',
} as const;

/** 文節ごとに改行し、1語だけ次の行に残る折り返しを避ける（対応ブラウザのみ。非対応は従来どおり） */
export const JP_WRAP = { wordBreak: 'auto-phrase', lineBreak: 'strict', textWrap: 'pretty' } as unknown as CSSProperties;
