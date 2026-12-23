/** 原料 → 生成物を縦に並べ、新しくできる結合（⟨ ⟩ の中）を色で示す */
import { C, JP_WRAP } from '../summaryTheme';
import { Card, Note, Rich, useTextPx } from './kit';
import { F } from './chemtext';

export interface Mono { name: string; f: string }

const Formula = ({ s }: { s: string }) => (
  <>
    {F(s).split(/[⟨⟩]/).map((part, i) =>
      i % 2 ? (
        <span key={i} style={{ background: '#FDE7C2', borderRadius: 4, padding: '0 2px', fontWeight: 800 }}><Rich s={part} /></span>
      ) : (
        <Rich key={i} s={part} />
      ),
    )}
  </>
);

export function LinkCard({ title, from, how, to, notes }: { title: string; from: Mono[]; how: string; to: Mono; notes?: string[] }) {
  const px = useTextPx();
  const box = (m: Mono, end?: boolean) => (
    <div style={{ ...JP_WRAP, border: `${end ? 2.4 : 1.2}px solid ${C.navy}`, background: end ? C.tint : '#fff', borderRadius: 10, padding: '3px 6px', textAlign: 'center', lineHeight: 1.6 }}>
      <div style={{ fontSize: px * 0.82, color: C.muted }}><Rich s={F(m.name)} /></div>
      <div style={{ fontSize: px * 0.95, fontWeight: 700 }}><Formula s={m.f} /></div>
    </div>
  );
  return (
    <Card label={title}>
      <div style={{ color: C.ink, display: 'flex', flexDirection: 'column', gap: 2 }}>
        {from.map((m, i) => (
          <div key={i}>
            {i > 0 && <div style={{ textAlign: 'center', fontWeight: 700, lineHeight: 1.2 }}>＋</div>}
            {box(m)}
          </div>
        ))}
        <div style={{ textAlign: 'center', fontSize: px * 0.9, fontWeight: 700, color: C.navy, lineHeight: 1.5 }}>
          ↓ <Rich s={F(how)} />
        </div>
        {box(to, true)}
      </div>
      {notes && <Note lines={notes.map(F)} />}
    </Card>
  );
}
