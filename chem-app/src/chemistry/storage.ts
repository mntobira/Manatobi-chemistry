import { CHEM_STORAGE_PREFIX } from './config';

// 化学アプリ専用の保存領域。接頭辞 CHEM_STORAGE_PREFIX の付いたキーだけを読み書きする。
function backing(): Storage { return globalThis.localStorage; }
export const chemStorage: Storage = {
  get length() { return keys().length; },
  key(index) { return keys()[index] ?? null; },
  getItem(key) { return backing().getItem(CHEM_STORAGE_PREFIX + key); },
  setItem(key, value) { backing().setItem(CHEM_STORAGE_PREFIX + key, value); },
  removeItem(key) { backing().removeItem(CHEM_STORAGE_PREFIX + key); },
  clear() { for (const key of keys()) this.removeItem(key); },
};
function keys(): string[] {
  const store = backing();
  const result: string[] = [];
  for (let i = 0; i < store.length; i++) {
    const key = store.key(i);
    if (key?.startsWith(CHEM_STORAGE_PREFIX)) result.push(key.slice(CHEM_STORAGE_PREFIX.length));
  }
  return result;
}

/**
 * 旧キー名（eiken_ で始まる語彙クイズの記録）を chem_ へ1回だけ移す。
 * 新しいキーが既にあるときは上書きしない。旧キーは移したあと消す。
 */
const RENAMED_KEYS: readonly (readonly [string, string])[] = [
  ['eiken_vocab_quiz_prefs_v2_', 'chem_vocab_quiz_prefs_v2_'],
  ['eiken_vocab_quiz_v2_', 'chem_vocab_quiz_v2_'],
];
export function migrateRenamedKeys(): void {
  try {
    const store = backing();
    for (const [from, to] of RENAMED_KEYS) {
      for (const key of keys().filter(k => k.startsWith(from))) {
        const next = to + key.slice(from.length);
        const value = store.getItem(CHEM_STORAGE_PREFIX + key);
        if (value !== null && store.getItem(CHEM_STORAGE_PREFIX + next) === null) store.setItem(CHEM_STORAGE_PREFIX + next, value);
        store.removeItem(CHEM_STORAGE_PREFIX + key);
      }
    }
  } catch { /* 保存領域が使えないときは移行しない（アプリ自体は動く） */ }
}
migrateRenamedKeys();
