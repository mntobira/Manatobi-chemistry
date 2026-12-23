import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { useEnv } from './summaryEnv';

/** 赤シートで隠す語。赤シート ON のときだけ赤く塗り、タップで 1 語ずつ開閉する。 */
export function Mask({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  const { redSheet, revealAll = false } = useEnv();
  const [open, setOpen] = useState(revealAll);
  useEffect(() => setOpen(revealAll), [redSheet, revealAll]);
  if (!redSheet) return <span style={style}>{children}</span>;
  const toggle = () => setOpen(v => !v);
  return (
    <span
      role="button"
      tabIndex={0}
      data-chem-redsheet-mask
      data-open={open || undefined}
      aria-label={open ? '赤シートでもう一度隠す' : '赤シートで隠れている語（タップで表示）'}
      onClick={toggle}
      onKeyDown={e => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), toggle())}
      style={{
        ...style,
        cursor: 'pointer',
        borderRadius: 3,
        ...(open
          ? { background: '#FFE4E6', outline: '1px dashed #FB7185', outlineOffset: -1 }
          : { background: '#F43F5E', color: 'transparent', textDecorationColor: 'transparent', boxShadow: '0 0 0 0.5px #BE123C' }),
      }}
    >
      {children}
    </span>
  );
}
