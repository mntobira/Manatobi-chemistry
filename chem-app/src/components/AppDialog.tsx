import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { setDialogHandlers, type ConfirmOptions } from '../utils/dialog';
import './app-dialog.css';

/**
 * アプリ内の確認画面（2026-12-28）。
 * utils/dialog.ts の confirmAction を、ブラウザ標準の confirm の代わりにここで表示する。
 *   ・開いている間は背面を押せない。キー操作（←→で問題移動など）も背面に渡さない
 *   ・Esc・背景を押すと「いいえ」。最初の位置は安全な「いいえ」側
 */
type Request = { message: string; options: ConfirmOptions };

export function AppDialog() {
  const [request, setRequest] = useState<Request | null>(null);
  const pending = useRef<((value: boolean) => void) | null>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const okRef = useRef<HTMLButtonElement>(null);
  const openedAt = useRef(0);

  const close = (value: boolean) => {
    const resolve = pending.current;
    pending.current = null;
    setRequest(null);
    resolve?.(value);
  };

  useEffect(() => {
    const restore = setDialogHandlers({
      confirm: (message, options = {}) => new Promise<boolean>((resolve) => {
        if (pending.current) { resolve(false); return; } // 二重に開かない
        pending.current = resolve;
        openedAt.current = performance.now();
        setRequest({ message, options });
      }),
    });
    return () => { restore(); pending.current?.(false); pending.current = null; };
  }, []);

  useEffect(() => {
    if (!request) return;
    const before = document.activeElement as HTMLElement | null;
    cancelRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      event.stopPropagation();
      if (event.key === 'Escape') { event.preventDefault(); close(false); }
      else if (event.key === 'Tab' || event.key.startsWith('Arrow')) {
        event.preventDefault();
        (document.activeElement === cancelRef.current ? okRef : cancelRef).current?.focus();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => { window.removeEventListener('keydown', onKey, true); before?.focus?.(); };
  }, [request]);

  if (!request) return null;
  const { message, options } = request;
  // 開いた直後の2度目のタップ（ダブルタップ）で、読まないうちに閉じたり決定したりしない
  const tap = (value: boolean) => { if (performance.now() - openedAt.current > 300) close(value); };
  return createPortal(
    <div className="app-dialog-back" data-app-dialog onClick={(event) => { if (event.target === event.currentTarget) tap(false); }}>
      <div className="app-dialog" role="alertdialog" aria-modal="true" aria-labelledby="app-dialog-title" aria-describedby="app-dialog-message">
        <h2 id="app-dialog-title">{options.title ?? '確認'}</h2>
        <p id="app-dialog-message">{message}</p>
        <div className="app-dialog-actions">
          <button ref={cancelRef} type="button" data-dialog-cancel onClick={() => tap(false)}>{options.cancel ?? 'キャンセル'}</button>
          <button ref={okRef} type="button" data-dialog-ok data-danger={options.danger || undefined} onClick={() => tap(true)}>{options.ok ?? 'OK'}</button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
