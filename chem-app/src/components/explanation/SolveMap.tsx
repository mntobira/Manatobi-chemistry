/*
 * 「解き方」を図で見せる（2026-12-27）
 *   急所マップ → 思考の流れ → あなたの分かれ道 → 答え
 * 「隠して思い出す」で要の語を赤シートにして、分かったつもりを防ぐ。
 * 入りきらないときは字を小さくせず、実測してページに分ける。
 */
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Atom, BookOpen, Calculator, ChevronLeft, ChevronRight, Eye, EyeOff, FileText, Flag, Flame, FlaskConical,
  Hexagon, Link2, Maximize2, Scale, Search, Split, Timer, Waypoints, Wind, Zap,
} from 'lucide-react';
import { formatText } from '../../utils/textFormatter';
import { emphasize } from './chemExplain';
import { parseRule, parseStep, rowsOf, topicOf, type Role, type Row } from './solveMap';
import { Figure } from '../summary/figures/registry';
import { DEFAULT_ENV, EnvContext } from '../summary/summaryEnv';
import './solve-map.css';

const ROLE: Record<Role, { label: string; Icon: typeof Search }> = {
  read: { label: '読む', Icon: Search },
  know: { label: '知識', Icon: BookOpen },
  react: { label: '反応', Icon: FlaskConical },
  calc: { label: '計算', Icon: Calculator },
  judge: { label: '判定', Icon: Scale },
};
const TOPIC: Record<string, typeof Search> = {
  polymer: Waypoints, organic: Hexagon, electric: Zap, heat: Flame, gas: Wind, rate: Timer, solution: FlaskConical, mole: Scale, bond: Link2, atom: Atom,
};

const show = (t: string) => formatText(emphasize(t, true, false));

function Veil({ on, children, block }: { on: boolean; children: React.ReactNode; block?: boolean }) {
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

function RowView({ row, hide }: { row: Row; hide: boolean }) {
  if (row.kind === 'pair') {
    return (
      <li className="sm-pair" data-long={row.head.length > 9 || undefined}>
        <span className="sm-key">{formatText(row.head)}</span>
        <span className="sm-val"><Veil on={hide}>{show(row.body)}</Veil></span>
      </li>
    );
  }
  if (row.kind === 'text') {
    return <li className="sm-text" data-chip={row.body.length <= 14 || undefined}><Veil on={hide}>{show(row.body)}</Veil></li>;
  }
  const long = row.nodes.some((n) => n.length > (row.kind === 'rank' ? 14 : 16));
  return (
    <li className={row.kind === 'rank' ? 'sm-rank' : 'sm-chain'} data-long={long || undefined}>
      {row.head && <span className="sm-key">{formatText(row.head)}</span>}
      <span className="sm-nodes">
        {row.nodes.map((n, i) => (
          <React.Fragment key={i}>
            {i > 0 && <i className="sm-arrow" aria-label={row.kind === 'rank' ? 'より大きい' : 'すると'}>{row.kind === 'rank' ? '＞' : long ? '↓' : '→'}</i>}
            <span className="sm-chip">{i > 0 ? <Veil on={hide}>{formatText(n)}</Veil> : formatText(n)}</span>
          </React.Fragment>
        ))}
      </span>
    </li>
  );
}

export type Miss = { mark: string; rows: { label?: string; mine?: string; right?: string; reason?: string }[] };
type Props = {
  theme: string;
  rules: string[];
  steps: string[];
  miss: Miss | null;
  answer: React.ReactNode;
  /** 正解の決め手（急所と別の文があるときだけ） */
  why: string[];
  wide: boolean;
  onPrint?: () => void;
  /** まとめプリントの図の名前 */
  figure?: string;
  extra?: React.ReactNode;
};

const GAP = 10;
const PAGER = 54;
const SLACK = 6;

export function SolveMap({ theme, rules, steps, miss, answer, why, wide, onPrint, figure, extra }: Props) {
  const [hide, setHide] = useState(false);
  const [pages, setPages] = useState<number[] | null>(null);
  const [page, setPage] = useState(0);
  // 1画面より高いカードは行の切れ目で分ける。分けられないもの（大きい図）は拡大表示にする
  const [cuts, setCuts] = useState<Record<string, number[]>>({});
  const [crop, setCrop] = useState<Record<string, number>>({});
  const [zoom, setZoom] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const Topic = TOPIC[topicOf(`${theme} ${rules.join(' ')}`)]!;

  /** 行 0〜n を、分ける位置で区切った範囲にする */
  const ranges = (key: string, n: number) => {
    const at = [0, ...(cuts[key] ?? []), n];
    return at.slice(0, -1).map((from, j) => ({ from, to: at[j + 1]!, j, last: j === at.length - 2 }));
  };
  const more = (j: number) => (j > 0 ? '（つづき）' : '');

  const parsed = rules.map((text) => ({ text, rule: parseRule(text) }));
  let total = 0;
  const offsets = parsed.map(({ rule }) => { const from = total; total += rule.rows.length; return from; });
  const core = ranges('core', total).map(({ from, to, j, last }) => (
    <section className="sm-core" data-node="core" key={`core.${j}`}>
      {j === 0 ? (
        <header>
          <span className="sm-art"><Topic size={26} strokeWidth={1.8} aria-hidden="true" /></span>
          <div>
            <span className="sm-tag">この問題の急所</span>
            {theme && <p>{formatText(theme)}</p>}
          </div>
        </header>
      ) : <span className="sm-tag">この問題の急所（つづき）</span>}
      {parsed.map(({ text, rule }, k) => {
        const a = Math.max(0, from - offsets[k]!);
        const rows = rule.rows.slice(a, Math.max(a, to - offsets[k]!));
        if (!rows.length && !(rule.rows.length === 0 && j === 0)) return null;
        return (
          <div className="sm-rule" key={text}>
            {rule.title && a === 0 && <p className="sm-title">{formatText(rule.title)}</p>}
            <ul>{rows.map((r, i) => <RowView key={i} row={r} hide={hide} />)}</ul>
          </div>
        );
      })}
      {last && (
        <div className="sm-tools">
          <button type="button" data-sm-recall aria-pressed={hide} onClick={() => setHide((v) => !v)}>
            {hide ? <Eye size={16} aria-hidden="true" /> : <EyeOff size={16} aria-hidden="true" />}
            {hide ? 'すべて表示' : '隠して思い出す'}
          </button>
          {onPrint && <button type="button" data-sm-print onClick={onPrint}><FileText size={16} aria-hidden="true" />プリントの図・表</button>}
        </div>
      )}
    </section>
  ));

  // まとめプリントの図。「隠して思い出す」中は図の中の語も赤で隠れる
  const fig = figure ? (
    <section className="sm-fig" key="fig">
      <p className="sm-figtag"><FileText size={14} aria-hidden="true" />図で確認（まとめプリント）</p>
      <EnvContext.Provider value={{ ...DEFAULT_ENV, kf: 1.25, redSheet: hide }}>
        <Figure id={figure} />
      </EnvContext.Provider>
    </section>
  ) : null;

  const whyRows = why.flatMap(rowsOf);
  const flow = [
    ...steps.flatMap((text, i) => {
      const step = parseStep(text);
      const { label, Icon } = ROLE[step.role];
      return ranges(`s${i}`, step.rows.length).map(({ from, to, j }) => (
        <section className="sm-node" data-role={step.role} data-node={`s${i}`} key={`s${i}.${j}`}>
          <span className="sm-badge"><Icon size={18} aria-hidden="true" /><small>{label}</small></span>
          <div>
            {step.head ? <p className="sm-head">{formatText(step.head)}{more(j)}</p> : null}
            <ul>{step.rows.slice(from, to).map((r, k) => <RowView key={k} row={r} hide={hide} />)}</ul>
          </div>
        </section>
      ));
    }),
    ...(miss ? ranges('miss', miss.rows.length).map(({ from, to, j }) => (
      <section className="sm-node" data-role="miss" data-node="miss" key={`miss.${j}`}>
        <span className="sm-badge"><Split size={18} aria-hidden="true" /><small>分岐</small></span>
        <div>
          <p className="sm-head">あなたの {miss.mark} はここで分かれた{more(j)}</p>
          <ul>
            {miss.rows.slice(from, to).map((r, i) => (
              <li className="sm-miss" key={i}>
                {r.label && <span className="sm-key">{formatText(r.label)}</span>}
                {r.mine && <span><em>誤</em><s>{formatText(r.mine)}</s></span>}
                {r.right && <span><em data-right>正</em><strong><Veil on={hide}>{formatText(r.right)}</Veil></strong></span>}
                {r.reason && <span><Veil on={hide}>{show(r.reason)}</Veil></span>}
              </li>
            ))}
          </ul>
        </div>
      </section>
    )) : []),
    ...(answer ? ranges('goal', whyRows.length).map(({ from, to, j }) => (
      <section className="sm-node" data-role="goal" data-node="goal" key={`goal.${j}`}>
        <span className="sm-badge"><Flag size={18} aria-hidden="true" /><small>答え</small></span>
        <div>
          {j === 0 && <Veil on={hide} block>{answer}</Veil>}
          {whyRows.length > 0 && <p className="sm-head">決め手{more(j)}</p>}
          {whyRows.length > 0 && <ul>{whyRows.slice(from, to).map((r, i) => <RowView key={i} row={r} hide={hide} />)}</ul>}
        </div>
      </section>
    )) : []),
    ...(extra ? [<div className="sm-extra" key="extra">{extra}</div>] : []),
  ];

  // 実測して、入る分ずつページに分ける（PC は左右の列ごと）
  useLayoutEffect(() => {
    const root = ref.current;
    const body = root?.closest<HTMLElement>('.cex-sheet-body');
    if (pages || !root || !body) return;
    const style = getComputedStyle(body);
    const room = body.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
    const pack = (height: number) => Array.from(root.querySelectorAll<HTMLElement>(':scope > .sm-col')).flatMap((col) => {
      let y = 0;
      let p = 0;
      return Array.from(col.children as HTMLCollectionOf<HTMLElement>).map((el) => {
        const h = el.offsetHeight;
        if (!h) return p;
        if (y && y + GAP + h > height) { p++; y = 0; }
        y += (y ? GAP : 0) + h;
        return p;
      });
    });
    const limit = Math.floor(room - PAGER - SLACK);
    const next: Record<string, number[]> = {};
    root.querySelectorAll<HTMLElement>('[data-node]').forEach((el) => {
      const key = el.dataset.node!;
      if (cuts[key] || next[key] || el.offsetHeight <= limit) return;
      const rows = Array.from(el.querySelectorAll<HTMLElement>(':scope > div > ul > li'));
      if (rows.length < 2) return;
      const base = el.offsetHeight - rows.reduce((sum, r) => sum + r.offsetHeight + 5, 0);
      const at: number[] = [];
      let y = base;
      rows.forEach((r, i) => {
        if (y > base && y + r.offsetHeight + 5 > limit) { at.push(i); y = base; }
        y += r.offsetHeight + 5;
      });
      if (at.length) next[key] = at;
    });
    if (Object.keys(next).length) { setCuts((c) => ({ ...c, ...next })); return; }
    const high = Array.from(root.querySelectorAll<HTMLElement>('[data-u]')).filter((el) => !crop[el.dataset.u!] && el.offsetHeight > limit);
    if (high.length) { setCrop((c) => ({ ...c, ...Object.fromEntries(high.map((el) => [el.dataset.u!, limit])) })); return; }
    // 端数の切り上げ分の余裕を持たせる
    const all = pack(room - SLACK);
    setPages(all.some(Boolean) ? pack(room - PAGER - SLACK) : all);
  }, [pages, cuts, crop]);

  useEffect(() => {
    let alive = true;
    const measure = () => { setCuts({}); setCrop({}); setPages(null); };
    const again = () => alive && (measure(), setPage(0));
    window.addEventListener('resize', again);
    if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(() => alive && measure());
    return () => { alive = false; window.removeEventListener('resize', again); };
  }, []);

  const count = pages?.length ? Math.max(...pages) + 1 : 1;
  const at = Math.min(page, count - 1);
  const top = fig ? [...core, fig] : core;
  const columns = wide ? [top, flow] : [[...top, ...flow]];
  const zoomed = zoom ? columns.flat().find((u) => u.key === zoom) : null;
  let n = 0;
  return (
    <div className="sm" data-wide={wide || undefined} ref={ref}>
      {columns.map((units, c) => (
        <div className="sm-col" key={c}>
          {units.map((unit) => {
            const i = n++;
            const key = String(unit.key);
            const cut = crop[key];
            return (
              <div className="sm-unit" key={key} data-u={key} data-crop={cut ? true : undefined} style={cut ? { height: cut } : undefined} hidden={Boolean(pages && pages[i] !== at)}>
                {cut ? (
                  <>
                    <div className="sm-cropbody">{unit}</div>
                    <button type="button" className="sm-figopen" data-sm-zoom onClick={() => setZoom(key)}>
                      <Maximize2 size={16} aria-hidden="true" />全体を大きく見る
                    </button>
                  </>
                ) : unit}
              </div>
            );
          })}
        </div>
      ))}
      {zoomed && createPortal(
        <div className="sm-zoom" role="dialog" aria-modal="true" aria-label="全体表示">
          <button type="button" data-sm-zoomclose onClick={() => setZoom(null)}>閉じる</button>
          <div><div className="sm">{zoomed}</div></div>
        </div>,
        document.body,
      )}
      {count > 1 && (
        <nav className="sm-pager" aria-label="解き方のページ">
          <button type="button" data-sm-prev disabled={at === 0} onClick={() => setPage(at - 1)}><ChevronLeft size={18} aria-hidden="true" />前</button>
          <span>{at + 1} / {count}</span>
          <button type="button" data-sm-next disabled={at === count - 1} onClick={() => setPage(at + 1)}>次の手順<ChevronRight size={18} aria-hidden="true" /></button>
        </nav>
      )}
    </div>
  );
}
