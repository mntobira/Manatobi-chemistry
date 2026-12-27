import { describe, expect, it } from 'vitest';
import { displaySafeNickname, sanitizeNickname } from '../src/features/safety/nicknameFilter';
import { maskNickname } from '../src/utils/nicknamePrivacy';
import { resolveRosterName } from '../src/utils/classroomCore';

const HIDDEN = '（表示できない名前）';

describe('他人の画面に出る名前', () => {
  it('「＊」を足してもフィルタを通り抜けられない', () => {
    for (const bad of ['死ね＊', 'fuck＊', 'line id: abc＊', '死ね＊＊＊']) expect(displaySafeNickname(bad)).toBe(HIDDEN);
  });
  it('伏せた名前とアプリが付ける名前はそのまま出る', () => {
    for (const ok of ['山＊＊＊', 'K＊', '対戦相手', '退会したユーザー', '名無しの化学者', 'マナボ（先生）']) expect(displaySafeNickname(ok)).toBe(ok);
    expect(displaySafeNickname(sanitizeNickname('死ね'))).toBe('マナトビユーザー');
  });
  it('定型の名前は伏せ字にしない', () => {
    for (const fixed of ['対戦相手', HIDDEN]) expect(maskNickname(fixed)).toBe(fixed);
    expect(maskNickname('山田太郎')).toBe('山＊＊＊');
  });
  it('先生の画面でも生徒の名前を検査する（先生が付けた名前は優先）', () => {
    expect(resolveRosterName({ displayName: '死ね' })).toBe(HIDDEN);
    expect(resolveRosterName({ displayName: '死ね', rosterName: '15番' })).toBe('15番');
  });
});
