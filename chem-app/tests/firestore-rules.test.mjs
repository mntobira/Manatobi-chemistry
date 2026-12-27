import { readFileSync } from 'node:fs';
import { test, after } from 'node:test';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, setDoc, getDoc, getDocs, collection, deleteDoc, serverTimestamp, updateDoc, writeBatch, runTransaction, query, where, orderBy, limit, Timestamp } from 'firebase/firestore';

if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error('Emulator required; never run against production.');
const env = await initializeTestEnvironment({
  projectId: 'demo-manatobi-chemistry',
  firestore: { rules: readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8') },
});
after(() => env.cleanup());
// 前の実行で残ったデータがあると結果が変わるので、毎回まっさらにしてから始める
await env.clearFirestore();
const alice = env.authenticatedContext('alice').firestore();
const bob = env.authenticatedContext('bob').firestore();
const anon = env.unauthenticatedContext().firestore();
const progress = () => ({ uid: 'alice', solved: { chem_theory_q_01: 1 }, reviewItems: [], solvedTotal: 1, reviewTotal: 0, lastStudiedAt: 1, updatedAt: serverTimestamp() });

test('owner can create, read and update actual studySync payload', async () => {
  await assertSucceeds(setDoc(doc(alice, 'chem_study_progress/alice'), progress()));
  await assertSucceeds(getDoc(doc(alice, 'chem_study_progress/alice')));
  await assertSucceeds(setDoc(doc(alice, 'chem_study_progress/alice'), progress(), { merge: true }));
});
test('other users and anonymous visitors cannot read or write', async () => {
  for (const db of [bob, anon]) {
    await assertFails(getDoc(doc(db, 'chem_study_progress/alice')));
    await assertFails(setDoc(doc(db, 'chem_study_progress/alice'), progress()));
  }
});
test('owners cannot spoof uid, add fields, forge timestamp or mismatch counts', async () => {
  for (const extra of [{ uid: 'bob' }, { admin: true }, { updatedAt: 123 }, { solvedTotal: 99 }, { reviewTotal: 1 }, { lastStudiedAt: -1 }, { reviewItems: Array(601).fill({}) }]) {
    await assertFails(setDoc(doc(alice, 'chem_study_progress/alice'), { ...progress(), ...extra }));
  }
});
test('list, deletion, subcollections and university collections remain denied', async () => {
  await assertFails(getDocs(collection(alice, 'chem_study_progress')));
  await assertFails(deleteDoc(doc(alice, 'chem_study_progress/alice')));
  for (const path of ['chem_study_progress/alice/notes/test', 'questions/q1', 'questionSets/q1', 'users/alice', 'progress/alice', 'attempts/a1', 'audio/a1', 'chem_users/alice']) {
    await assertFails(setDoc(doc(alice, path), progress()));
    await assertFails(getDoc(doc(alice, path)));
  }
});

test('shared growth, gacha and settings backups retain owner-only access', async () => {
  const payload = { uid: 'alice', s_growth: '{"coins":10}', s_profile: '{"name":"Alice"}', updatedAt: serverTimestamp() };
  const path = 'chem_user_data/alice';
  await assertSucceeds(setDoc(doc(alice, path), payload));
  await assertSucceeds(getDoc(doc(alice, path)));
  for (const db of [bob, anon]) {
    await assertFails(getDoc(doc(db, path)));
    await assertFails(setDoc(doc(db, path), payload));
  }
  for (const extra of [{ uid: 'bob' }, { admin: true }, { updatedAt: 123 }, { s_growth: 1 }, { s_growth: 'x'.repeat(200001) }]) {
    await assertFails(setDoc(doc(alice, path), { ...payload, ...extra }));
  }
  await assertFails(getDocs(collection(alice, 'chem_user_data')));
  await assertFails(setDoc(doc(alice, 'user_data/alice'), payload));
});

test('shared friend profiles work without exposing another user or the university namespace', async () => {
  await assertSucceeds(setDoc(doc(alice, 'chem_friend_profiles/alice'), { uid: 'alice', nickname: 'Alice' }));
  await assertSucceeds(getDoc(doc(alice, 'chem_friend_profiles/alice')));
  await assertFails(getDoc(doc(bob, 'chem_friend_profiles/alice')));
  await assertFails(getDocs(collection(alice, 'chem_friend_profiles')));
  await assertFails(setDoc(doc(bob, 'chem_friend_profiles/alice'), { uid: 'bob', nickname: 'Bob' }));
  await assertFails(setDoc(doc(alice, 'friend_profiles/alice'), { uid: 'alice', nickname: 'Alice' }));
});

test('shared classroom accepts chemistry courses without letting teachers set paid privileges', async () => {
  const classroom = { teacherUid: 'alice', schoolName: 'School', className: 'Class', joinCode: 'ACDEFG', subject: 'chem_theory', joinOpen: true };
  await assertSucceeds(setDoc(doc(alice, 'chem_classrooms/test'), classroom));
  await assertFails(setDoc(doc(bob, 'chem_classrooms/test'), { ...classroom, teacherUid: 'bob' }));
  for (const extra of [{ plan: 'juku' }, { subject: 'english_listening' }, { subject: 'chem_unknown' }]) {
    await assertFails(setDoc(doc(alice, 'chem_classrooms/test2'), { ...classroom, ...extra }));
  }
  await assertFails(setDoc(doc(alice, 'classrooms/test'), classroom));
});

test('server-only clan, receipt and rating collections have no client-write bypass', async () => {
  for (const path of ['chem_mana_clans/test', 'chem_battle_ghost_receipts/test', 'chem_league_receipts/test', 'chem_battle_ranking/alice']) {
    for (const db of [alice, anon]) await assertFails(setDoc(doc(db, path), { uid: 'alice', rating: 99999 }));
  }
});

// ---------------------------------------------------------------
// 子どもの安全（2026-12-23）
// ---------------------------------------------------------------
const as = (uid) => env.authenticatedContext(uid).firestore();
const seed = (entries) => env.withSecurityRulesDisabled(async (ctx) => {
  for (const [path, data] of entries) await setDoc(doc(ctx.firestore(), path), data);
});
const PHOTO = 'https://lh3.googleusercontent.com/a/face';
const request = (from, to, extra = {}) => ({
  fromUid: from, toUid: to, fromNickname: from, fromPhotoURL: '', status: 'pending',
  createdAt: serverTimestamp(), updatedAt: serverTimestamp(), ...extra,
});
const friendItem = (uid) => ({ uid, nickname: uid, photoURL: '', addedAt: serverTimestamp() });
const codeDoc = (uid, extra = {}) => ({ uid, nickname: uid, photoURL: '', updatedAt: serverTimestamp(), ...extra });
const studyPost = (uid) => ({
  uid, nickname: uid, kind: 'manual', day: '2026-12-23', subject: 'chem', materialName: 'note', minutes: 10,
  createdAt: Timestamp.now(), updatedAt: Timestamp.now(),
});

test('a request needs the current random friend code, not just the uid', async () => {
  const kid = as('c_kid'), stranger = as('c_stranger');
  await assertSucceeds(setDoc(doc(kid, 'chem_friend_codes/MNTB-RAND-0001'), codeDoc('c_kid', { v: 2 })));
  await assertSucceeds(setDoc(doc(kid, 'chem_friend_codes/MNTB-OLD0-0001'), codeDoc('c_kid')));
  const ref = doc(stranger, 'chem_friend_requests/c_kid_c_stranger');
  await assertFails(setDoc(ref, request('c_stranger', 'c_kid')));
  await assertFails(setDoc(ref, request('c_stranger', 'c_kid', { viaCode: 'MNTB-NONE-0000' })));
  await assertFails(setDoc(ref, request('c_stranger', 'c_kid', { viaCode: 'MNTB-OLD0-0001' })));
  await assertFails(setDoc(ref, request('c_stranger', 'c_kid', { viaCode: 'MNTB-RAND-0001', fromPhotoURL: PHOTO })));
  await assertSucceeds(setDoc(ref, request('c_stranger', 'c_kid', { viaCode: 'MNTB-RAND-0001' })));
});

test('a retired code stays owned by the child and nobody can take it over', async () => {
  const kid = as('r_kid'), other = as('r_other');
  await assertSucceeds(setDoc(doc(kid, 'chem_friend_codes/MNTB-OLD0-0002'), codeDoc('r_kid', { v: 2 })));
  await assertSucceeds(setDoc(doc(kid, 'chem_friend_codes/MNTB-OLD0-0002'), codeDoc('r_kid', { nickname: '' })));
  await assertFails(setDoc(doc(other, 'chem_friend_codes/MNTB-OLD0-0002'), codeDoc('r_other', { v: 2 })));
  await assertFails(deleteDoc(doc(other, 'chem_friend_codes/MNTB-OLD0-0002')));
  await assertFails(setDoc(doc(other, 'chem_friend_requests/r_kid_r_other'), request('r_other', 'r_kid', { viaCode: 'MNTB-OLD0-0002' })));
});

test('approval: profile stays hidden until accepted, and a requester cannot accept itself', async () => {
  const kid = as('a_kid'), pal = as('a_pal');
  await seed([
    ['chem_friend_profiles/a_kid', { uid: 'a_kid', nickname: 'kid' }],
    ['chem_friend_profiles/a_pal', { uid: 'a_pal', nickname: 'pal' }],
    ['chem_friend_requests/a_kid_a_pal', request('a_pal', 'a_kid')],
  ]);
  await assertFails(getDoc(doc(pal, 'chem_friend_profiles/a_kid')));
  await assertSucceeds(getDoc(doc(kid, 'chem_friend_profiles/a_pal')));
  const selfAccept = writeBatch(pal);
  selfAccept.set(doc(pal, 'chem_friends/a_kid/items/a_pal'), friendItem('a_pal'));
  selfAccept.set(doc(pal, 'chem_friends/a_pal/items/a_kid'), friendItem('a_kid'));
  selfAccept.delete(doc(pal, 'chem_friend_requests/a_kid_a_pal'));
  await assertFails(selfAccept.commit());
  await assertSucceeds(runTransaction(kid, async (tx) => {
    const ref = doc(kid, 'chem_friend_requests/a_kid_a_pal');
    await tx.get(ref);
    tx.update(ref, { status: 'accepted', updatedAt: serverTimestamp() });
    tx.set(doc(kid, 'chem_friends/a_kid/items/a_pal'), friendItem('a_pal'));
    tx.set(doc(kid, 'chem_friends/a_pal/items/a_kid'), friendItem('a_kid'));
  }));
  await assertSucceeds(getDoc(doc(pal, 'chem_friend_profiles/a_kid')));
});

test('accepting by batch delete still works, and photos cannot be stored in a friend list', async () => {
  const kid = as('b_kid');
  await seed([['chem_friend_requests/b_kid_b_pal', request('b_pal', 'b_kid')]]);
  const withPhoto = writeBatch(kid);
  withPhoto.set(doc(kid, 'chem_friends/b_kid/items/b_pal'), { ...friendItem('b_pal'), photoURL: PHOTO });
  withPhoto.delete(doc(kid, 'chem_friend_requests/b_kid_b_pal'));
  await assertFails(withPhoto.commit());
  const accept = writeBatch(kid);
  accept.set(doc(kid, 'chem_friends/b_kid/items/b_pal'), friendItem('b_pal'));
  accept.set(doc(kid, 'chem_friends/b_pal/items/b_kid'), friendItem('b_kid'));
  accept.delete(doc(kid, 'chem_friend_requests/b_kid_b_pal'));
  await assertSucceeds(accept.commit());
});

test('a removed friend cannot come back with an old request or read study records', async () => {
  const kid = as('x_kid'), ex = as('x_ex');
  await seed([
    ['chem_friends/x_kid/items/x_ex', { uid: 'x_ex' }],
    ['chem_friends/x_ex/items/x_kid', { uid: 'x_kid' }],
    ['chem_study_posts/x_kid_1', studyPost('x_kid')],
    ['chem_friend_requests/x_ex_x_kid', request('x_kid', 'x_ex', { status: 'accepted' })],
    ['chem_friend_requests/x_kid_x_ex', request('x_ex', 'x_kid', { status: 'accepted' })],
  ]);
  await assertSucceeds(getDoc(doc(ex, 'chem_study_posts/x_kid_1')));
  await assertSucceeds(deleteDoc(doc(kid, 'chem_friends/x_kid/items/x_ex')));
  // 相手側の一覧に残っていても、持ち主が外していれば読めない
  await assertFails(getDoc(doc(ex, 'chem_study_posts/x_kid_1')));
  await assertFails(setDoc(doc(ex, 'chem_study_posts/x_kid_1/reactions/x_ex'), { uid: 'x_ex', type: 'nice', at: serverTimestamp() }));
  await assertFails(setDoc(doc(ex, 'chem_friends/x_kid/items/x_ex'), friendItem('x_ex')));
});

test('face photos never enter ranking, queue or legacy boards; renaming cannot move the rating', async () => {
  const kid = as('p_kid'), stranger = as('p_stranger');
  const row = (photoURL) => ({ uid: 'p_kid', nickname: 'kid', photoURL, rating: 1500, wins: 0, losses: 0, draws: 0, lastRoomId: '', updatedAt: serverTimestamp() });
  const ranking = doc(kid, 'chem_battle_ranking/p_kid');
  await assertFails(setDoc(ranking, row(PHOTO)));
  await assertSucceeds(setDoc(ranking, row('')));
  await assertSucceeds(setDoc(ranking, { nickname: 'new name', photoURL: '' }, { merge: true }));
  await assertFails(setDoc(ranking, { nickname: 'new name', rating: 4000 }, { merge: true }));
  await assertFails(setDoc(doc(stranger, 'chem_battle_ranking/p_kid'), { nickname: 'bad' }, { merge: true }));
  const ticket = (photoURL) => ({ uid: 'p_kid', subject: 'lobby:v1', profile: { uid: 'p_kid', nickname: 'kid', photoURL, rating: 1500 }, createdAt: serverTimestamp() });
  await assertFails(setDoc(doc(kid, 'chem_battle_queue/p_kid'), ticket(PHOTO)));
  await assertSucceeds(setDoc(doc(kid, 'chem_battle_queue/p_kid'), ticket('')));
  await seed([
    ['chem_leaderboard_total/p_kid', { uid: 'p_kid', nickname: 'kid', photoURL: PHOTO }],
    ['chem_leaderboard_chapter/c_p_kid', { uid: 'p_kid', nickname: 'kid', photoURL: PHOTO }],
  ]);
  for (const path of ['chem_leaderboard_total/p_kid', 'chem_leaderboard_chapter/c_p_kid']) {
    await assertFails(getDoc(doc(stranger, path)));
    await assertFails(getDoc(doc(anon, path)));
    await assertSucceeds(getDoc(doc(kid, path)));
  }
});

test('study feed: groups of 10 friends are readable, and one non-friend rejects the whole group', async () => {
  const ids = Array.from({ length: 10 }, (_, i) => `m_friend${i}`);
  await seed([
    ...ids.flatMap((id) => [
      [`chem_friends/${id}/items/m_kid`, { uid: 'm_kid' }],
      [`chem_study_posts/${id}_1`, studyPost(id)],
    ]),
    ['chem_study_posts/m_gone_1', studyPost('m_gone')],
  ]);
  const kid = as('m_kid');
  const feed = (group) => getDocs(query(collection(kid, 'chem_study_posts'), where('uid', 'in', group), orderBy('createdAt', 'desc'), limit(21)));
  await assertSucceeds(feed(ids));
  // このときアプリは1人ずつ読み直す（studyFeed.fetchFeed）
  await assertFails(feed([ids[0], 'm_gone']));
  await assertSucceeds(feed([ids[0]]));
});

test('a battle room cannot be opened or joined with a face photo', async () => {
  const host = as('h_kid'), pal = as('h_pal');
  const profile = (uid, photoURL) => ({ uid, nickname: uid, photoURL, rating: 1500 });
  const room = (id, photoURL) => ({
    id, status: 'waiting', mode: 'friend', subject: 'chem_theory', joinCode: 'ABCD', hostUid: 'h_kid',
    players: ['h_kid'], profiles: { h_kid: profile('h_kid', photoURL) }, questionIds: ['q1'],
    rules: { questionCount: 3, pointsCorrect: 100, pointsSpeedMax: 50, pointsStreak: 15 },
    currentIndex: 0, deadlineAt: null, answers: { h_kid: {} }, attest: {}, createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
  });
  await assertFails(setDoc(doc(host, 'chem_battle_rooms/photo'), room('photo', PHOTO)));
  await assertSucceeds(setDoc(doc(host, 'chem_battle_rooms/plain'), room('plain', '')));
  await seed([['chem_friends/h_kid/items/h_pal', { uid: 'h_pal' }], ['chem_friends/h_pal/items/h_kid', { uid: 'h_kid' }]]);
  const joined = (photoURL) => updateDoc(doc(pal, 'chem_battle_rooms/plain'), {
    players: ['h_kid', 'h_pal'], 'profiles.h_pal': profile('h_pal', photoURL), 'answers.h_pal': {}, updatedAt: serverTimestamp(),
  });
  await assertFails(joined(PHOTO));
  await assertSucceeds(joined(''));
});

// ---------------------------------------------------------------------------
// クラス（先生と生徒）。アプリ（src/utils/classroom.ts）と同じ順番で書き込む。
// ---------------------------------------------------------------------------
const teacher = env.authenticatedContext('teacher').firestore();
const pupil = env.authenticatedContext('pupil').firestore();
const stranger = env.authenticatedContext('stranger').firestore();
const room = (extra = {}) => ({ id: 'room1', teacherUid: 'teacher', schoolName: 'School', className: 'Class', joinCode: 'HJKMNP', subject: 'chem_theory', joinOpen: true, memberCount: 0, createdAt: serverTimestamp(), updatedAt: serverTimestamp(), ...extra });
const member = (uid, extra = {}) => ({ classId: 'room1', uid, displayName: 'name', joinedAt: serverTimestamp(), ...extra });
const access = (uid, teacherUid = 'teacher') => ({ studentUid: uid, teacherUid, classId: 'room1', grantedAt: serverTimestamp() });
const pupilProgress = () => ({ ...progress(), uid: 'pupil' });

test('class: a new student can join with the same reads and writes as the app', async () => {
  await assertSucceeds(setDoc(doc(teacher, 'chem_classrooms/room1'), room()));
  await assertSucceeds(setDoc(doc(teacher, 'chem_class_codes/HJKMNP'), { classId: 'room1', teacherUid: 'teacher', createdAt: serverTimestamp() }));
  await assertSucceeds(getDoc(doc(pupil, 'chem_class_codes/HJKMNP')));
  await assertSucceeds(getDoc(doc(pupil, 'chem_classrooms/room1')));
  await assertSucceeds(getDoc(doc(pupil, 'chem_class_members/room1_pupil')));
  await assertSucceeds(setDoc(doc(pupil, 'chem_class_members/room1_pupil'), member('pupil')));
  await assertSucceeds(setDoc(doc(pupil, 'chem_study_access/pupil_teacher'), access('pupil')));
  await assertSucceeds(setDoc(doc(pupil, 'chem_study_progress/pupil'), pupilProgress()));
  await assertSucceeds(getDoc(doc(teacher, 'chem_study_progress/pupil')));
  await assertFails(getDoc(doc(stranger, 'chem_class_members/room1_pupil')));
  await assertFails(getDoc(doc(stranger, 'chem_study_progress/pupil')));
});
test('class: students cannot edit the roster name the teacher set', async () => {
  await assertFails(setDoc(doc(stranger, 'chem_class_members/room1_stranger'), member('stranger', { rosterName: 'someone else' })));
  await assertSucceeds(updateDoc(doc(teacher, 'chem_class_members/room1_pupil'), { rosterName: '12', updatedAt: serverTimestamp() }));
  await assertSucceeds(updateDoc(doc(pupil, 'chem_class_members/room1_pupil'), { displayName: 'new name' }));
  await assertFails(updateDoc(doc(pupil, 'chem_class_members/room1_pupil'), { rosterName: '1' }));
});
test('class: a closed class rejects direct joins, and only the owner can issue its code', async () => {
  await assertSucceeds(updateDoc(doc(teacher, 'chem_classrooms/room1'), { joinOpen: false, updatedAt: serverTimestamp() }));
  await assertFails(setDoc(doc(stranger, 'chem_class_members/room1_stranger'), member('stranger')));
  await assertFails(setDoc(doc(stranger, 'chem_class_members/nothing_stranger'), member('stranger', { classId: 'nothing' })));
  await assertFails(setDoc(doc(stranger, 'chem_class_codes/QRSTWX'), { classId: 'room1', teacherUid: 'stranger', createdAt: serverTimestamp() }));
  await assertFails(setDoc(doc(stranger, 'chem_study_access/stranger_teacher'), access('stranger')));
  await assertFails(setDoc(doc(pupil, 'chem_study_access/pupil_stranger'), access('pupil', 'stranger')));
  await assertFails(setDoc(doc(pupil, 'chem_study_access/pupil_teacher'), { ...access('pupil'), note: 'x' }));
});
test('class: removing a student also ends the teacher\'s access to their progress', async () => {
  await assertSucceeds(deleteDoc(doc(teacher, 'chem_class_members/room1_pupil')));
  await assertFails(getDoc(doc(teacher, 'chem_study_progress/pupil')));
});
test('class: join codes cannot point at another class or be rewritten', async () => {
  await assertSucceeds(setDoc(doc(stranger, 'chem_classrooms/mine'), room({ id: 'mine', teacherUid: 'stranger', joinCode: 'WXYZ23' })));
  await assertFails(setDoc(doc(stranger, 'chem_class_codes/WXYZ23'), { classId: 'room1', teacherUid: 'stranger', createdAt: serverTimestamp() }));
  await assertSucceeds(setDoc(doc(stranger, 'chem_class_codes/WXYZ23'), { classId: 'mine', teacherUid: 'stranger', createdAt: serverTimestamp() }));
  await assertFails(updateDoc(doc(stranger, 'chem_class_codes/WXYZ23'), { classId: 'room1' }));
});
test('class: assignments and reasons stay between the teacher and enrolled students', async () => {
  await seed([['chem_classrooms/juku', { teacherUid: 'teacher', plan: 'juku', joinOpen: true }]]);
  await assertSucceeds(setDoc(doc(pupil, 'chem_class_members/juku_pupil'), member('pupil', { classId: 'juku' })));
  const task = { classId: 'juku', teacherUid: 'teacher', title: 'task', chapterIds: ['c1'], dueAt: 1, createdAt: serverTimestamp() };
  await assertSucceeds(setDoc(doc(teacher, 'chem_class_assignments/a1'), task));
  await assertSucceeds(getDoc(doc(pupil, 'chem_class_assignments/a1')));
  await assertFails(getDoc(doc(stranger, 'chem_class_assignments/a1')));
  await assertFails(setDoc(doc(stranger, 'chem_class_assignments/a2'), { ...task, teacherUid: 'stranger' }));

  const reason = { classId: 'juku', uid: 'pupil', teacherUid: 'teacher', chapterId: 'c1', questionId: 'q1', reason: 'r', updatedAt: serverTimestamp() };
  await assertSucceeds(getDoc(doc(pupil, 'chem_answer_reasons/juku_pupil_c1-q1')));
  await assertSucceeds(setDoc(doc(pupil, 'chem_answer_reasons/juku_pupil_c1-q1'), reason));
  await assertSucceeds(getDocs(query(collection(teacher, 'chem_answer_reasons'), where('classId', '==', 'juku'))));
  await assertFails(getDoc(doc(stranger, 'chem_answer_reasons/juku_pupil_c1-q1')));
  // 退会の削除で使う「自分の理由の一覧」
  await assertSucceeds(getDocs(query(collection(pupil, 'chem_answer_reasons'), where('uid', '==', 'pupil'))));
  await assertFails(getDocs(query(collection(stranger, 'chem_answer_reasons'), where('uid', '==', 'pupil'))));
  await assertFails(deleteDoc(doc(stranger, 'chem_answer_reasons/juku_pupil_c1-q1')));
  await assertSucceeds(deleteDoc(doc(pupil, 'chem_answer_reasons/juku_pupil_c1-q1')));
});
test('class: leaving works even when the access record was never written', async () => {
  await assertSucceeds(deleteDoc(doc(pupil, 'chem_study_access/pupil_nobody')));
  await assertFails(deleteDoc(doc(stranger, 'chem_study_access/pupil_nobody')));
});
test('feedback: the signed-in email field cannot name someone else', async () => {
  const note = (uid, authEmail) => ({ id: 'fb1', screen: 'other', category: 'problem', rating: 0, message: 'm', uid, authEmail, createdAt: serverTimestamp() });
  const signed = env.authenticatedContext('writer', { email: 'writer@example.com' }).firestore();
  await assertSucceeds(setDoc(doc(signed, 'chem_feedback/ok'), note('writer', 'writer@example.com')));
  await assertFails(setDoc(doc(signed, 'chem_feedback/ng'), note('writer', 'victim@example.com')));
  await assertFails(setDoc(doc(anon, 'chem_feedback/ng2'), note(null, 'victim@example.com')));
  await assertSucceeds(setDoc(doc(anon, 'chem_feedback/guest'), note(null, null)));
});
