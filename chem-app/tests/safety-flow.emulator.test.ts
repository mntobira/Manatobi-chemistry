/**
 * アプリの実コード（friends / ranking / studyFeed）を、本番用ルールを読み込んだエミュレータで通す。
 * ふだんの npm test では飛ばす。実行: auth と firestore のエミュレータ + VITE_CHEM_USE_EMULATORS=true
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';

const enabled = !!process.env.FIRESTORE_EMULATOR_HOST && !!process.env.FIREBASE_AUTH_EMULATOR_HOST
  && process.env.VITE_CHEM_USE_EMULATORS === 'true';

describe.skipIf(!enabled)('child safety: real client flows against the rules', () => {
  it('renews legacy codes, adds and removes friends, and keeps photos out', async () => {
    // 端末の保存領域の代わり（Node には無い）
    const memory = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      get length() { return memory.size; },
      key: (i: number) => [...memory.keys()][i] ?? null,
      getItem: (k: string) => memory.get(k) ?? null,
      setItem: (k: string, v: string) => { memory.set(k, String(v)); },
      removeItem: (k: string) => { memory.delete(k); },
    });
    const { initializeTestEnvironment } = await import('@firebase/rules-unit-testing');
    const { createUserWithEmailAndPassword, signInWithEmailAndPassword } = await import('firebase/auth');
    const { doc, getDoc, setDoc, waitForPendingWrites } = await import('firebase/firestore');
    const { auth, db } = await import('../src/firebase');
    const friends = await import('../src/utils/friends');
    const ranking = await import('../src/battle/data/battleRanking');
    const { syncRankingNickname } = await import('../src/utils/leaderboard');
    const feed = await import('../src/features/studylog/studyFeed');

    const env = await initializeTestEnvironment({
      projectId: 'demo-manatobi-chemistry',
      firestore: { rules: readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8') },
    });
    await env.clearFirestore();
    const admin = async <T>(work: (store: any) => Promise<T>) => {
      let out!: T;
      await env.withSecurityRulesDisabled(async (ctx) => { out = await work(ctx.firestore()); });
      return out;
    };
    const read = (path: string) => admin(async (store) => (await getDoc(doc(store, path))).data());

    const password = 'Emulator-only-12345';
    const account = async (name: string) => {
      const email = `${name}-${Date.now()}@example.test`;
      const { user } = await createUserWithEmailAndPassword(auth, email, password);
      return { uid: user.uid, use: () => signInWithEmailAndPassword(auth, email, password) };
    };
    const kid = await account('kid');
    const pal = await account('pal');

    // 旧版で作られた状態：割り出せるコードと顔写真
    const LEGACY = 'MNTB-LEGA-CY01';
    const PHOTO = 'https://lh3.googleusercontent.com/a/face';
    await admin(async (store) => {
      await setDoc(doc(store, `chem_friend_profiles/${kid.uid}`), { uid: kid.uid, nickname: 'kid', photoURL: PHOTO, friendCode: LEGACY });
      await setDoc(doc(store, `chem_friend_codes/${LEGACY}`), { uid: kid.uid, nickname: 'kid', photoURL: PHOTO });
      await setDoc(doc(store, `chem_battle_ranking/${kid.uid}`), {
        uid: kid.uid, nickname: 'kid', photoURL: PHOTO, rating: 1500, wins: 0, losses: 0, draws: 0, lastRoomId: '', updatedAt: new Date(),
      });
    });

    await kid.use();
    const mine = (await friends.ensureFriendProfile())!;
    await waitForPendingWrites(db);
    expect(mine.renewed).toBe(true);
    expect(mine.friendCode).not.toBe(LEGACY);
    expect((await read(`chem_friend_codes/${mine.friendCode}`))?.v).toBe(2);
    expect(await read(`chem_friend_codes/${LEGACY}`)).toMatchObject({ uid: kid.uid, nickname: '', photoURL: '' });
    const [again, twice] = await Promise.all([friends.ensureFriendProfile(), friends.ensureFriendProfile()]);
    expect([again!.friendCode, twice!.friendCode, again!.renewed]).toEqual([mine.friendCode, mine.friendCode, true]); // 本人がフレンド画面で見るまで知らせる
    friends.acknowledgeCodeRenewal();
    expect((await friends.ensureFriendProfile())!.renewed).toBeUndefined();

    await ranking.ensureBattleRankingEntry();
    expect((await read(`chem_battle_ranking/${kid.uid}`))?.photoURL).toBe('');
    await syncRankingNickname();

    await pal.use();
    await friends.ensureFriendProfile();
    await waitForPendingWrites(db);
    await expect(friends.sendFriendRequest(LEGACY)).rejects.toThrow('古い形式');
    await expect(friends.sendFriendRequest(mine.friendCode)).resolves.toContain('申請しました');

    await kid.use();
    const [incoming] = await friends.fetchFriendRequests();
    expect(incoming.fromUid).toBe(pal.uid);
    await friends.acceptFriendRequest(incoming);
    expect((await friends.fetchFriends()).map((f) => f.uid)).toEqual([pal.uid]);
    expect(await read(`chem_friend_requests/${kid.uid}_${pal.uid}`)).toBeUndefined();
    await feed.shareRecord({ id: 'r1', day: '2026-12-23', subject: 'chem', materialName: 'note', minutes: 10, createdAt: Date.now() } as any, 'kid');

    await pal.use();
    expect((await feed.fetchFeed(await friends.fetchFriendUids(true))).posts.map((p) => p.uid)).toEqual([kid.uid]);

    await kid.use();
    await friends.removeFriend(pal.uid);
    expect(await friends.fetchFriends()).toEqual([]);

    await pal.use();
    expect(await friends.fetchFriends()).toEqual([]);
    // 古い一覧を使って読もうとしても、読めるものだけになる
    expect((await feed.fetchFeed([pal.uid, kid.uid])).posts).toEqual([]);
    await expect(getDoc(doc(db, 'chem_friend_profiles', kid.uid))).rejects.toMatchObject({ code: 'permission-denied' });
    await friends.sendFriendRequest(mine.friendCode);

    // ブロック：届いた申請も残らない
    await kid.use();
    await friends.severConnection(pal.uid);
    expect(await friends.fetchFriendRequests()).toEqual([]);
    await env.cleanup();
  }, 60_000);
});
