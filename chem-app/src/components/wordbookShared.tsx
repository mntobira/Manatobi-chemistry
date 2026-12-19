import { USER_DATA_SYNCED_EVENT } from '../utils/userDataSyncEvent';
import { useEffect, useState } from 'react';
import { parseSupportProgress, supportStorageKey, type SupportProgress } from '../data/chemSupport';
import { safeLocalStorage } from '../utils/safeLocalStorage';

/** 「英文法・英単語を固める」ページ（WordbookPage）の共通部品。 */

/**
 * 覚えた印（単語・文法ポイント）。以前の ChemSupport と同じ保存形式・同じキーを使う
 * （＝これまで付けた印はそのまま引き継がれる）。
 */
export function useSupportProgress(uid: string) {
  const [saved, setSaved] = useState<{ progress: SupportProgress; error: string }>(() => {
    try {
      const store = safeLocalStorage();
      if (!store) throw new Error('この端末では保存できません。学習内容は閲覧できます。');
      return { progress: parseSupportProgress(store.getItem(supportStorageKey(uid))), error: '' };
    } catch (e) { return { progress: { version: 1, words: [], grammar: [] }, error: e instanceof Error ? e.message : '保存記録を読み込めません。' }; }
  });
  const [saveError, setSaveError] = useState('');
  useEffect(() => {
    const refresh = () => {
      try {
        const store = safeLocalStorage(); if (!store) return;
        setSaved({ progress: parseSupportProgress(store.getItem(supportStorageKey(uid))), error: '' });
      } catch (error) { setSaved(previous => ({ ...previous, error: error instanceof Error ? error.message : '保存記録を読み込めません。' })); }
    };
    refresh();
    window.addEventListener(USER_DATA_SYNCED_EVENT, refresh); window.addEventListener('storage', refresh);
    return () => { window.removeEventListener(USER_DATA_SYNCED_EVENT, refresh); window.removeEventListener('storage', refresh); };
  }, [uid]);
  const mark = (kind: 'words' | 'grammar', id: string, done: boolean) => {
    if (saved.error) return;
    try {
      const store = safeLocalStorage(); if (!store) throw new Error('この端末では保存できません。');
      // 別タブで付けた印を消さないよう、保存直前に最新を読み直す。
      const current = parseSupportProgress(store.getItem(supportStorageKey(uid)));
      const ids = new Set(current[kind]); const added = done && !ids.has(id); if (done) ids.add(id); else ids.delete(id);
      // 単語帳で新しく「覚えた」にした語はミッション（単語帳でN語）を進める。外して付け直しても1日の上限はミッション側で止まる
      if (added && kind === 'words') void import('../battle/data/growthStore').then(m => m.recordVocabActivity('vocab_learn', 1, id));
      const next = { ...current, [kind]: [...ids] };
      store.setItem(supportStorageKey(uid), JSON.stringify(next));
      setSaved({ progress: next, error: '' }); setSaveError('');
    } catch (e) { setSaveError(e instanceof Error ? e.message : '保存に失敗しました。'); }
  };
  return { progress: saved.progress, error: saved.error || saveError, locked: !!saved.error, mark };
}
