/**
 * F10（2026-11-05）対戦の部屋で「えらんだ単元」を1行の名前にする。
 *   例）化学基礎・物質の構成 ／ 理論化学・全単元
 * 名前は部屋（battle_lobbies.picks）に保存して相手にも見せるので、80文字以内に収める（ルールの上限）。
 */
import { getChapterIndexOfSubject } from '../../data/chapterIndex.generated';
import { labelOfSubject } from '../../data/subjectLabels';

export function lobbyUnitTitle(subject: string, chapterId?: string | null): string {
  if (!chapterId) return '全単元';
  const entry = getChapterIndexOfSubject(subject).find((c) => c.id === chapterId);
  return entry?.abstractTitle || entry?.realTitle || entry?.title || chapterId;
}

export function lobbyPickTitle(subject: string, chapterId?: string | null): string {
  return `${labelOfSubject(subject)}・${lobbyUnitTitle(subject, chapterId)}`.slice(0, 80);
}
