import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';

/* スマホ模試の設問。1画面に入らない長い設問だけ、スクロールではなく「問題文｜選択肢」に分ける。
   呼び出し側で key={設問id} を付けて、設問ごとに状態を作り直す。 */
export function MockMobileFit({ stem, choices }: { stem: ReactNode; choices: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [split, setSplit] = useState(false);
  const [part, setPart] = useState<'stem' | 'choices'>('stem');

  useLayoutEffect(() => {
    const pane = ref.current?.parentElement;
    if (!split && pane && pane.clientHeight > 0 && pane.scrollHeight - pane.clientHeight > 2) {
      setSplit(true);
    }
  });

  return (
    <div ref={ref}>
      {split && (
        <div className="em-part-seg" role="group" aria-label="問題文と選択肢の切替">
          <button type="button" aria-pressed={part === 'stem'} onClick={() => setPart('stem')} data-mock-part="stem">
            問題文
          </button>
          <button type="button" aria-pressed={part === 'choices'} onClick={() => setPart('choices')} data-mock-part="choices">
            選択肢を選ぶ →
          </button>
        </div>
      )}
      {(!split || part === 'stem') && stem}
      {(!split || part === 'choices') && choices}
    </div>
  );
}
