/*
 * 「解き方」を図で見せる（2026-12-27）
 *   道すじ → 何が分かれば解けるか（鍵）→ 解くまでの流れ → あなたの分かれ道 → 答え
 * 「隠して思い出す」で要の語を赤シートにして、分かったつもりを防ぐ。
 * 入りきらないときは字を小さくせず、実測してページに分ける。
 */
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Atom, BookOpen, Calculator, ChevronLeft, ChevronRight, Eye, EyeOff, FileText, Flag, Flame, FlaskConical,
  Hexagon, HelpCircle, KeyRound, Link2, Maximize2, Scale, Search, Split, Timer, Waypoints, Wind, Zap,
} from 'lucide-react';
import { formatText } from '../../utils/textFormatter';
import { guardDivision, isRatio, restoreDivision, roleOf, splitTop, topicOf, type Role } from './solveMap';
import { diagramOf, type Block } from './explainDiagram';
import { DBlock, Veil } from './DiagramView';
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

/** 長い流れは1段ずつに分け、ページの切れ目にできるようにする（矢印は前の段に残す） */
const steppable = (b: Block): Block[] => {
  // 並列の図（順位2本など）は1本ずつに分ける
  if (b.kind === 'list' && b.items.length > 1) {
    // 全体の見出しは、1本目の図の見出しにする
    const items = b.items.map((c, i) => (i === 0 && b.head && c.kind !== 'compare' && c.kind !== 'judge' && c.kind !== 'label' && !c.head ? { ...c, head: b.head } : c));
    return items.flatMap(steppable);
  }
  return b.kind === 'flow' && b.nodes.length > 1 && b.nodes.some((n) => n.text.length > 8)
    ? b.nodes.map((n, i) => ({
      kind: 'flow', part: true, head: i === 0 ? b.head : undefined,
      nodes: [{ text: n.text, link: i < b.nodes.length - 1 ? n.link ?? '' : undefined }],
    }))
    : [b];
};

const norm = (s: string) => s.replace(/[\s　。、！!「」（）()【】・：:]/g, '');
const CIRCLED = '①②③④⑤⑥⑦⑧⑨⑩';

type Step = { title: string; role: Role; blocks: Block[]; keys: number[] };

/** 手順の文を「見出し」と中身の図にする。鍵（急所）と同じ文は、鍵の番号で指す */
function toStep(text: string, rules: string[]): Step {
  let body = guardDivision(text.trim().replace(/^(?:[①-⑳]|[(（][0-9]+[)）])\s*/, ''));
  const role = roleOf(body);
  let title = '';
  const at = splitTop(body, '：', true);
  if (at.length > 1 && !isRatio(body, at[0]!.length - 1)) {
    const head = at[0]!.slice(0, -1).trim();
    const rest = at.slice(1).join('').trim();
    if (head && rest && head.length <= 18 && !/[。！→]/.test(head)) { title = head; body = rest; }
  }
  body = restoreDivision(body);
  const known = rules.map((r) => norm(r));
  const point = /（要点：(.*)）\s*$/u.exec(body);
  const keys: number[] = [];
  if (point && known.includes(norm(point[1]!))) {
    keys.push(known.indexOf(norm(point[1]!)));
    body = body.slice(0, point.index).trim();
  }
  const same = known.indexOf(norm(body));
  if (same >= 0) return { title, role, blocks: [], keys: [same] };
  return { title, role, blocks: diagramOf(body.replace(/^「([^「」]*)」([！!。]?)$/u, '$1$2')).flatMap(steppable), keys };
}

export type Miss = { mark: string; rows: { label?: string; mine?: string; right?: string; reason?: string }[] };
type Props = {
  theme: string;
  /** 問われていること */
  ask: string;
  /** 「誤っているもの」を選ぶ問い */
  negative: boolean;
  options: { mark: string; right: boolean; mine: boolean }[];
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

export function SolveMap({ theme, ask, negative, options, rules, steps, miss, answer, why, wide, onPrint, figure, extra }: Props) {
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

  const keys = rules.map((text) => ({ text, blocks: diagramOf(text) })).filter((k) => k.blocks.length);
  const flowSteps = steps.map((t) => toStep(t, keys.map((k) => k.text)));
  const keyRows = keys.flatMap((k, n) => k.blocks.flatMap(steppable).map((b, i) => ({ b, n, first: i === 0 })));
  const num = (i: number) => CIRCLED[i] ?? String(i + 1);
  const rightMarks = options.filter((o) => o.right).map((o) => o.mark).join('・');

  // 道すじ：問い → 鍵 → 手順 → 答え を1枚で
  const route = (
    <nav className="sm-route" aria-label="解くまでの道すじ" key="route">
      <span data-k="q"><HelpCircle size={15} aria-hidden="true" />問い</span>
      {keys.length > 0 && <><i aria-hidden="true">→</i><span data-k="key"><KeyRound size={15} aria-hidden="true" />鍵{keys.length}つ</span></>}
      {flowSteps.map((t, i) => (
        <React.Fragment key={i}><i aria-hidden="true">→</i><span>{num(i)}{formatText(t.title || ROLE[t.role].label)}</span></React.Fragment>
      ))}
      <i aria-hidden="true">→</i><span data-k="goal"><Flag size={15} aria-hidden="true" />答え{rightMarks && <Veil on={hide}>{rightMarks}</Veil>}</span>
    </nav>
  );

  const core = ranges('core', keyRows.length).map(({ from, to, j, last }) => (
    <section className="sm-core" data-node="core" key={`core.${j}`}>
      {j === 0 ? (
        <header>
          <span className="sm-art"><Topic size={26} strokeWidth={1.8} aria-hidden="true" /></span>
          <div>
            <span className="sm-tag">何が分かれば解ける？</span>
            {theme && <p>{formatText(theme)}</p>}
          </div>
        </header>
      ) : <span className="sm-tag">何が分かれば解ける？（つづき）</span>}
      <div>
        <ul>
          {keyRows.slice(from, to).map(({ b, n, first }, i) => (
            <li key={i} data-key={n % 3}>
              {first && <span className="sm-keyno"><KeyRound size={13} aria-hidden="true" />鍵{num(n)}</span>}
              <DBlock b={b} hide={hide} />
            </li>
          ))}
        </ul>
      </div>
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

  const said = norm(steps.join(''));
  const whyBlocks = why.flatMap(diagramOf).filter((b) => !(b.kind === 'flow' && said.includes(norm(b.nodes.map((n) => n.text).join('')))));
  const flow = [
    <section className="sm-node" data-role="start" key="start">
      <span className="sm-badge"><HelpCircle size={18} aria-hidden="true" /><small>問い</small></span>
      <div>
        <span className="sm-tag">解くまでの流れ</span>
        <p className="sm-head">{formatText(ask || theme || '正しい答えを選ぶ')}</p>
        {negative && <p className="sm-neg">「誤っている（当てはまらない）もの」を選ぶ</p>}
      </div>
    </section>,
    ...flowSteps.flatMap((step, i) => {
      const { label, Icon } = ROLE[step.role];
      return ranges(`s${i}`, step.blocks.length).map(({ from, to, j, last }) => (
        <section className="sm-node" data-role={step.role} data-node={`s${i}`} key={`s${i}.${j}`}>
          <span className="sm-badge"><Icon size={18} aria-hidden="true" /><small>{label}</small></span>
          <div>
            <p className="sm-head"><em>手順{num(i)}</em>{formatText(step.title || `${label}段階`)}{more(j)}</p>
            <ul>{step.blocks.slice(from, to).map((b, k) => <li key={k}><DBlock b={b} hide={hide} /></li>)}</ul>
            {last && step.keys.length > 0 && <p className="sm-use">{step.keys.map((k) => <span key={k}><KeyRound size={13} aria-hidden="true" />鍵{num(k)}を使う</span>)}</p>}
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
                {r.reason && diagramOf(r.reason).map((b, k) => <DBlock key={k} b={b} hide={hide} />)}
              </li>
            ))}
          </ul>
        </div>
      </section>
    )) : []),
    ...(answer ? ranges('goal', whyBlocks.length).map(({ from, to, j }) => (
      <section className="sm-node" data-role="goal" data-node="goal" key={`goal.${j}`}>
        <span className="sm-badge"><Flag size={18} aria-hidden="true" /><small>答え</small></span>
        <div>
          {j === 0 && options.length > 0 && (
            <ol className="sm-opts" aria-label="選択肢のうち正解">
              {options.map((o, i) => (
                <li key={i} data-right={(o.right && !hide) || undefined} data-mine={(o.mine && !o.right) || undefined}>
                  <b>{o.mark}</b>{o.right && !hide && <small>正解</small>}{o.mine && !o.right && <small>あなた</small>}
                </li>
              ))}
            </ol>
          )}
          {j === 0 && <Veil on={hide} block>{answer}</Veil>}
          {whyBlocks.length > 0 && <p className="sm-head">決め手{more(j)}</p>}
          {whyBlocks.length > 0 && <ul>{whyBlocks.slice(from, to).map((b, i) => <li key={i}><DBlock b={b} hide={hide} /></li>)}</ul>}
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
    // 列の順に詰める（PC は 左の列 → 右の列 → 次のページ）。片側だけ空くページを作らない
    const per = wide ? 2 : 1;
    const pack = (height: number) => {
      let y = 0;
      let slot = 0;
      return Array.from(root.querySelectorAll<HTMLElement>(':scope > .sm-col > .sm-unit')).map((el) => {
        const h = el.offsetHeight;
        if (!h) return slot;
        if (y && y + GAP + h > height) { slot++; y = 0; }
        y += (y ? GAP : 0) + h;
        return slot;
      });
    };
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
    setPages(all.every((slot) => slot < per) ? all : pack(room - PAGER - SLACK));
  }, [pages, cuts, crop]);

  useEffect(() => {
    let alive = true;
    const measure = () => { setCuts({}); setCrop({}); setPages(null); };
    const again = () => alive && (measure(), setPage(0));
    window.addEventListener('resize', again);
    if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(() => alive && measure());
    return () => { alive = false; window.removeEventListener('resize', again); };
  }, []);

  const per = wide ? 2 : 1;
  const count = pages?.length ? Math.floor(Math.max(...pages) / per) + 1 : 1;
  const at = Math.min(page, count - 1);
  const all = [route, ...core, ...(fig ? [fig] : []), ...flow];
  const slotOf = new Map(all.map((u, i) => [String(u.key), pages?.[i] ?? 0]));
  // 測るときは全部を左の列に置き（幅をそろえる）、測れたら左右に振り分ける
  const columns = !wide ? [all] : [0, 1].map((c) => all.filter((u) => (pages ? slotOf.get(String(u.key))! % 2 === c : c === 0)));
  const zoomed = zoom ? all.find((u) => u.key === zoom) : null;
  return (
    <div className="sm" data-wide={wide || undefined} ref={ref}>
      {columns.map((units, c) => (
        <div className="sm-col" key={c}>
          {units.map((unit) => {
            const key = String(unit.key);
            const cut = crop[key];
            return (
              <div className="sm-unit" key={key} data-u={key} data-crop={cut ? true : undefined} style={cut ? { height: cut } : undefined} hidden={Boolean(pages) && Math.floor(slotOf.get(key)! / per) !== at}>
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
