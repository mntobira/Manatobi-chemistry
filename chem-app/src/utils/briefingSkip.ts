/**
 * まとめプリント一覧で読んだ直後に演習へ進むときは、同じプリントをもう一度出さない。
 * 演習を始めるたびに useQuizLaunch が消し、一覧から始めたときだけ付け直す。
 */
let skipFor: string | null = null;

export function setBriefingSkip(chapterId: string | null): void {
  skipFor = chapterId;
}

export function shouldSkipBriefing(chapterId: string): boolean {
  return skipFor === chapterId;
}
