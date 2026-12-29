/**
 * 利用者への「お知らせ」と「確認」の唯一の窓口（監査 #28）。
 *
 * ★2026-12-28★ ブラウザ標準の alert / confirm は使わない（「〇〇.vercel.app の内容」の窓が出るため）。
 *   お知らせ … components/AppToast.tsx（画面下の帯）
 *   確認     … components/AppDialog.tsx（アプリ内の確認画面）
 * 確認は画面を止めないので、confirmAction は Promise を返す。必ず await してから進める。
 * テストでは setDialogHandlers で差し替えられる。
 */

export interface ConfirmOptions {
  /** 見出し */
  title?: string;
  /** 「はい」側のボタンの文字 */
  ok?: string;
  /** 「いいえ」側のボタンの文字 */
  cancel?: string;
  /** 消す・抜けるなど、取り消せない操作（はいボタンを赤くする） */
  danger?: boolean;
}

export interface DialogHandlers {
  /** お知らせを出す（閉じるまで待つ必要はない） */
  notify: (message: string) => void;
  /** はい／いいえを聞く。はい なら true */
  confirm: (message: string, options?: ConfirmOptions) => boolean | Promise<boolean>;
}

/** 画面の部品がまだ無いときは、何も実行しない側（いいえ）に倒す */
const fallbackHandlers: DialogHandlers = {
  notify: (message) => { console.warn('[notify]', message); },
  confirm: () => false,
};

let handlers: DialogHandlers = fallbackHandlers;

export function notify(message: string): void {
  handlers.notify(message);
}

export function confirmAction(message: string, options?: ConfirmOptions): Promise<boolean> {
  return Promise.resolve(handlers.confirm(message, options));
}

/** 差し替え（アプリ内UI・テスト用）。戻り値で、自分が差し替えた分だけ元に戻す */
export function setDialogHandlers(next: Partial<DialogHandlers>): () => void {
  const prev = handlers;
  handlers = { ...handlers, ...next };
  return () => {
    handlers = {
      notify: handlers.notify === next.notify ? prev.notify : handlers.notify,
      confirm: handlers.confirm === next.confirm ? prev.confirm : handlers.confirm,
    };
  };
}
