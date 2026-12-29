/*
 * 図の部品（explainDiagram.ts）を画面に描く。「解説」の図解と「解き方」で共通。
 */
import React, { useEffect, useState } from 'react';
import { formatText } from '../../utils/textFormatter';
import type { Block } from './explainDiagram';
import './diagram.css';

export function Veil({ on, children, block }: { on: boolean; children: React.ReactNode; block?: boolean }) {
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [on]);
  if (!on) return <>{children}</>;
  const Tag = block ? 'div' : 'span';
  return (
    <Tag role="button" tabIndex={0} className="sm-veil" data-open={open || undefined}
      aria-label={open ? 'もう一度隠す' : '隠れている語（タップで表示）'}
      onClick={() => setOpen((v) => !v)}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), setOpen((v) => !v))}>
      {children}
    </Tag>
  );
}

/** 「」の中の語は太字にする（文は変えない） */
const mark = (t: string) => (/\*\*/.test(t) ? t : t.replace(/「([^「」$*]{1,24})」/g, '「**$1**」'));
const T = ({ t, hide }: { t: string; hide?: boolean }) => <Veil on={Boolean(hide)}>{formatText(mark(t))}</Veil>;
const Head = ({ t }: { t?: string }) => (t ? <span className="dg-head">{formatText(t)}</span> : null);

export function DBlock({ b, hide = false }: { b: Block; hide?: boolean }) {
  switch (b.kind) {
    case 'label':
      return <p className="dg-label" data-tone={b.tone}>{formatText(b.text)}</p>;
    case 'flow': {
      const row = b.nodes.length > 1 && b.nodes.length <= 3 && b.nodes.every((n) => n.text.length <= 8 && !n.link);
      return (
        <div className="dg-flow" data-row={row || undefined} data-single={(b.nodes.length === 1 && !b.part) || undefined}>
          <Head t={b.head} />
          <ol>
            {b.nodes.map((n, i) => (
              <li key={i}>
                <span className="dg-box"><T t={n.text} hide={hide && (i > 0 || b.nodes.length === 1)} /></span>
                {(i < b.nodes.length - 1 || (b.part && n.link !== undefined)) && (
                  <span className="dg-arrow"><i aria-hidden="true">{row ? '→' : '↓'}</i>{n.link && <small>{n.link}</small>}</span>
                )}
              </li>
            ))}
          </ol>
        </div>
      );
    }
    case 'compare':
      return <div className="dg-compare">{b.cols.map((c, i) => <DBlock key={i} b={c} hide={hide} />)}</div>;
    case 'list':
      return <div className="dg-list"><Head t={b.head} />{b.items.map((c, i) => <DBlock key={i} b={c} hide={hide} />)}</div>;
    case 'table':
      return (
        <div className="dg-table">
          <Head t={b.head} />
          <dl>{b.rows.map(([k, v], i) => <React.Fragment key={i}><dt>{formatText(k)}</dt><dd><T t={v} hide={hide} /></dd></React.Fragment>)}</dl>
        </div>
      );
    case 'rank':
      return (
        <div className="dg-rank">
          <Head t={b.head} />
          <ol>{b.nodes.map((n, i) => <li key={i}><i>{i + 1}</i><span><T t={n} hide={hide && i > 0} /></span></li>)}</ol>
        </div>
      );
    case 'formula':
      return (
        <div className="dg-formula">
          <Head t={b.head} />
          {b.lines.map((l, i) => (
            <React.Fragment key={i}>
              {i > 0 && <i aria-hidden="true">↓</i>}
              <div><T t={l} hide={hide} /></div>
            </React.Fragment>
          ))}
        </div>
      );
    case 'judge':
      return (
        <div className="dg-judge" data-ok={b.ok}>
          <span className="dg-mark"><b aria-label={b.ok ? '正しい' : '誤り'}>{b.ok ? '〇' : '×'}</b>{b.mark}</span>
          <div>{b.body.map((c, i) => <DBlock key={i} b={c} hide={hide} />)}</div>
        </div>
      );
  }
}

/** 解説タブ：PC は図と文章を左右に並べ、スマホは切り替えて1つずつ見る */
export function ExplainPane({ wide, figure, text }: { wide: boolean; figure: React.ReactNode; text: React.ReactNode }) {
  const [view, setView] = useState<'fig' | 'text'>('fig');
  const both = wide || !figure;
  return (
    <div className="dg-tab" data-wide={(wide && Boolean(figure)) || undefined}>
      {!both && (
        <div className="dg-seg" role="group" aria-label="解説の見かた">
          <button type="button" data-dg-view="fig" aria-pressed={view === 'fig'} onClick={() => setView('fig')}>図で見る</button>
          <button type="button" data-dg-view="text" aria-pressed={view === 'text'} onClick={() => setView('text')}>文章で読む</button>
        </div>
      )}
      {figure && (both || view === 'fig') && (
        <section data-dg-diagram>{both && <h4>図で見る</h4>}{figure}</section>
      )}
      {(both || view === 'text') && (
        <section className="cex-solve" data-dg-text>{both && <h4>文章で読む</h4>}{text}</section>
      )}
    </div>
  );
}

/** 解説1本分の図解。順番の番号を振り、文に「よって」などがある所だけ矢印でつなぐ */
export function DiagramView({ blocks }: { blocks: Block[] }) {
  let n = 0;
  return (
    <ol className="dg">
      {blocks.map((b, i) => {
        const num = b.kind === 'label' || b.kind === 'judge' ? 0 : ++n;
        return (
          <li key={i}>
            {b.join && <p className="dg-join"><i aria-hidden="true">↓</i>{b.join}</p>}
            <div className="dg-row">{num > 0 && <i className="dg-num" aria-hidden="true">{num}</i>}<DBlock b={b} /></div>
          </li>
        );
      })}
    </ol>
  );
}
