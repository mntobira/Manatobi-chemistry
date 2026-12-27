/*
 * 問題画面を1画面に収める（2026-12-26 ご指摘「小さすぎる・詰まりすぎは見にくい」）
 * 文字は読める大きさ（スマホ15px・PC16px）より小さくしない。入らない分はタブで切り替える（問題文は残し、選択肢だけを切り替える）。
 *  - data-unit="text|table|opt" … 切り替えの単位（文・表・選択肢の文）。表は行ごとに送り、見出し行は毎ページ残す
 *  - data-unit-group            … 中身が全部隠れたら一緒に隠す段落
 */
type Box = HTMLElement & { crqPages?: HTMLElement[][]; crqPinned?: HTMLElement[]; crqPage?: number };

export const overflows = (el: HTMLElement) => el.scrollHeight > el.clientHeight + 1;

/** 横に長い式・表は、切れたり横スクロールしたりしないよう、その要素だけ縮める */
export function fitWide(root: HTMLElement) {
  root.querySelectorAll<HTMLElement>('.mtb-math, .overflow-x-auto').forEach(box => {
    const inner = box.querySelector<HTMLElement>(':scope > table, :scope > .katex, :scope > .katex-display');
    if (!inner) return;
    inner.style.removeProperty('zoom');
    // scrollWidth は添字の余白でも超えるので、見た目の右端で判定する
    const drawn = inner.tagName === 'TABLE' ? inner : (inner.querySelector<HTMLElement>('.katex-html') ?? inner);
    const cut = () => drawn.getBoundingClientRect().right > box.getBoundingClientRect().right + 2;
    // 表は文字を縮める前に、マスの中の折り返しと左右の余白で詰める
    if (inner.tagName === 'TABLE') {
      box.removeAttribute('data-tight');
      for (let step = 1; step <= 2 && cut(); step++) box.setAttribute('data-tight', String(step));
    }
    for (let z = 0.96; z > 0.5 && cut(); z -= 0.04) inner.style.setProperty('zoom', z.toFixed(2));
  });
}

const ROWS = '[data-unit="table"] tbody tr';
/** 行のある表は、表まるごとではなく1行ずつを送りの単位にする */
const unitsOf = (box: HTMLElement) =>
  Array.from(box.querySelectorAll<HTMLElement>(`[data-unit], ${ROWS}`))
    .filter(u => !(u.dataset.unit === 'table' && u.querySelector('tbody tr')));
const pagerOf = (box: HTMLElement) => box.querySelector<HTMLElement>('[data-crq-pager]');

/** visible の単位だけを出す（null なら全部出す） */
function show(box: HTMLElement, visible: ReadonlySet<HTMLElement> | null) {
  unitsOf(box).forEach(u => { u.hidden = visible !== null && !visible.has(u); });
  Array.from(box.querySelectorAll<HTMLElement>('[data-unit-group], [data-unit="table"]')).reverse().forEach(g => {
    if (g.dataset.unit === 'table' && !g.querySelector('tbody tr')) return;
    g.hidden = visible !== null && !g.querySelector('[data-unit]:not([hidden]), tbody tr:not([hidden])');
  });
}

export function resetFit(box: Box) {
  box.removeAttribute('data-fit');
  box.removeAttribute('data-zoomed');
  box.removeAttribute('data-paging');
  box.removeAttribute('data-dense');
  box.style.removeProperty('--z');
  box.crqPages = undefined;
  const pager = pagerOf(box);
  if (pager) pager.hidden = true;
  show(box, null);
}

/** 読める大きさの範囲（data-fit 0〜maxLevel）で収める。収まれば true */
export function shrinkToFit(box: HTMLElement, maxLevel: number): boolean {
  resetFit(box);
  fitWide(box);
  for (let lv = 1; lv <= maxLevel && overflows(box); lv++) {
    box.setAttribute('data-fit', String(lv));
    fitWide(box);
  }
  return !overflows(box);
}

/** items を順に詰めてページに分ける。1つも入らないものがあれば null */
function pack(box: HTMLElement, pinned: HTMLElement[], items: HTMLElement[]): HTMLElement[][] | null {
  const fits = (list: HTMLElement[]) => {
    show(box, new Set([...pinned, ...list]));
    return !overflows(box);
  };
  const pages: HTMLElement[][] = [];
  for (let i = 0; i < items.length;) {
    const page = [items[i]!];
    if (!fits(page)) return null;
    for (i++; i < items.length && fits([...page, items[i]!]); i++) page.push(items[i]!);
    pages.push(page);
  }
  return pages;
}

/** 5個＋1個のような偏りを避けて、同じページ数で均等に分けられれば均等にする */
function even(box: HTMLElement, pinned: HTMLElement[], items: HTMLElement[], pages: HTMLElement[][]) {
  const per = Math.ceil(items.length / pages.length);
  const chunks = pages.map((_, k) => items.slice(k * per, (k + 1) * per)).filter(c => c.length);
  const ok = chunks.every(c => {
    show(box, new Set([...pinned, ...c]));
    return !overflows(box);
  });
  return ok ? chunks : pages;
}

/** 切り替えのタブ。選択肢は「①②」「③④」、本文や表は「1ページ」「2ページ」 */
function tab(label: string, index: number) {
  const button = document.createElement('button');
  button.type = 'button';
  button.setAttribute('role', 'tab');
  button.dataset.crqGo = String(index);
  button.textContent = label;
  return button;
}

const pageLabel = (page: HTMLElement[], k: number) => {
  const marks = page.filter(u => u.dataset.unit === 'opt').map(u => u.dataset.mark);
  if (!marks.length) {
    if (!page[0]?.closest('.crq-q')) return `${k + 1}ページ`;
    const items = page.map(u => u.querySelector(':scope > b')?.textContent);
    return items.every(Boolean) ? items.join(' ') : `条件 ${k + 1}`;
  }
  return marks.length > 2 ? `${marks[0]}〜${marks[marks.length - 1]}` : marks.join(' ');
};

function applyPage(box: Box) {
  const pages = box.crqPages;
  const pager = pagerOf(box);
  if (!pages || !pager) return;
  const k = Math.max(0, Math.min(pages.length - 1, box.crqPage ?? 0));
  box.crqPage = k;
  show(box, new Set([...(box.crqPinned ?? []), ...pages[k]!]));
  pager.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-selected', String(i === k)));
}

/** タブが押されたとき */
export function goPage(button: HTMLElement, index: number) {
  const box = button.closest<HTMLElement>('.crq-q, .crq-card') as Box | null;
  if (!box) return;
  box.crqPage = index;
  applyPage(box);
}

/** 設問の条件の行。問いかけの文（「選べ」など）は、いつも残す。all でなければ最初の文も残す */
const detailsOf = (box: HTMLElement, all = false) => {
  const units = Array.from(box.querySelectorAll<HTMLElement>('.crq-prompt [data-unit="text"]'));
  const asks = units.map(u => /選べ|どれ|答えよ|①〜/.test(u.textContent ?? ''));
  const keepFirst = !all || !asks.some(Boolean);
  return units.filter((_, i) => !asks[i] && !(keepFirst && i === 0));
};

type Mode = 'opt' | 'detail' | 'both' | 'bothAll';

/**
 * 選択肢の分け方（各タブの個数）。2つのタブ（①②｜③④、①②③｜④⑤⑥）までにして、1個だけのタブは作らない。
 * maxOpt=3 は、6個がどうしても2タブに入らないときの「2個ずつ」
 */
export function optionSplits(n: number, maxOpt = 2): number[][] {
  const mid = Math.ceil(n / 2);
  const two = [mid, mid - 1, mid + 1].filter(k => k >= 2 && n - k >= 2).map(k => [k, n - k]);
  return [[n], ...two, ...(maxOpt >= 3 && n >= 6 ? [[2, 2, n - 4]] : [])];
}

function packOptions(box: HTMLElement, pinned: HTMLElement[], options: HTMLElement[], maxOpt: number): HTMLElement[][] | null {
  for (const sizes of optionSplits(options.length, maxOpt)) {
    let from = 0;
    const pages = sizes.map(k => options.slice(from, (from += k)));
    const ok = pages.every(page => {
      show(box, new Set([...pinned, ...page]));
      return !overflows(box);
    });
    if (ok) return pages;
  }
  return null;
}

/**
 * 分けて表示する。設問欄では問題文を残して、選択肢を2つのタブで切り替える。
 * それで入らないときは、問いは残して条件の行を「条件」タブへ移し、選択肢の場所を空ける。
 */
export function paginate(box: Box, level: number, tight = level, maxOpt = 2): boolean {
  const levels = tight > level ? [level, tight] : [level];
  const modes: Mode[] = box.classList.contains('crq-q') ? ['opt', 'detail', 'both', 'bothAll'] : ['opt'];
  return (
    modes.some(mode => levels.some(lv => paginateAt(box, lv, mode, maxOpt))) ||
    // 最後に、文字の大きさはそのままで行間と余白だけを詰める
    modes.some(mode => paginateAt(box, tight, mode, maxOpt, true))
  );
}

function paginateAt(box: Box, level: number, mode: Mode, maxOpt: number, dense = false): boolean {
  resetFit(box);
  if (dense) box.setAttribute('data-dense', '');
  box.setAttribute('data-fit', String(level));
  fitWide(box);
  const pager = pagerOf(box);
  const all = unitsOf(box);
  const question = box.classList.contains('crq-q');
  const options = all.filter(u => u.dataset.unit === 'opt');
  const details = question ? detailsOf(box, mode === 'bothAll') : [];
  const items = !question ? all : mode === 'opt' ? options : mode === 'detail' ? details : [...details, ...options];
  const pinned = question ? all.filter(u => !items.includes(u)) : [];
  if (!pager || items.length < 2 || (mode.startsWith('both') && (!details.length || !options.length))) return false;
  pager.replaceChildren(tab('1', 0));
  pager.hidden = false;
  box.setAttribute('data-paging', '');
  // 左右に並べた解答表は、片側（①〜③／④〜⑥）ずつ切り替える
  const halves = Array.from(box.querySelectorAll<HTMLElement>('.crq-combo'))
    .map(t => Array.from(t.querySelectorAll<HTMLElement>('tbody tr')));
  const byHalf = question && mode === 'opt' && halves.length === 2 && halves.every(h => {
    show(box, new Set([...pinned, ...h]));
    return !overflows(box);
  });
  // 条件の行と選択肢は、同じページに混ぜない
  const pages: HTMLElement[][] = byHalf ? halves : [];
  const fail = () => {
    resetFit(box);
    return false;
  };
  if (!byHalf) {
    const text = !question ? items : mode === 'opt' ? [] : details;
    if (text.length) {
      const packed = pack(box, pinned, text);
      if (!packed) return fail();
      pages.push(...even(box, pinned, text, packed));
    }
    if (question && mode !== 'detail' && options.length) {
      const packed = packOptions(box, pinned, options, maxOpt);
      if (!packed) return fail();
      pages.push(...packed);
    }
  }
  if (question && pages.length > 3) return fail();
  const labels = pages.map(pageLabel);
  const single = labels.filter(l => l.startsWith('条件 ')).length === 1;
  pager.replaceChildren(...labels.map((l, k) => tab(single && l.startsWith('条件 ') ? '条件' : l, k)));
  box.crqPages = pages;
  box.crqPinned = pinned;
  applyPage(box);
  return true;
}

export const pageCount = (box: Box) => box.crqPages?.length ?? 1;

/** 最後の手段（分けられない1かたまりが画面より大きいとき）だけ全体を縮める */
export function zoomToFit(box: HTMLElement) {
  resetFit(box);
  fitWide(box);
  for (let z = 0.96; z > 0.4 && overflows(box); z -= 0.03) {
    box.setAttribute('data-zoomed', '');
    box.style.setProperty('--z', z.toFixed(2));
  }
}

type Table = { headers: readonly string[]; rows: readonly (readonly string[])[] };

/** 列が多く行が少ない表は、縦横を入れ替えるとスマホでも読める大きさで入る（中身は同じ） */
export function transposeWide<T extends Table>(table: T): T {
  const { headers, rows } = table;
  if (headers.length < 6 || rows.length > 3) return table;
  return {
    ...table,
    headers: [headers[0] ?? '', ...rows.map(r => r[0] ?? '')],
    rows: headers.slice(1).map((h, i) => [h, ...rows.map(r => r[i + 1] ?? '')]),
  };
}

const OPEN = '「『（(【［｛';
const CLOSE = '」』）)】］｝';

/** 行 → 文 に区切る。数式・タグ・太字・かっこの途中では切らない */
export function splitUnits(text: string): string[][] {
  const lines: string[][] = [];
  let line: string[] = [];
  let cur = '';
  let depth = 0;
  let math = false;
  let bold = false;
  let tags = 0;
  const endLine = () => {
    if (cur.trim()) line.push(cur);
    if (line.length) lines.push(line);
    line = [];
    cur = '';
    depth = 0;
  };
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!;
    if (c === '<') {
      const tag = /^<(\/?)([a-zA-Z][\w-]*)([^<>]*)>/.exec(text.slice(i));
      if (tag) {
        if (tag[1]) tags = Math.max(0, tags - 1);
        else if (!/^(br|hr|img)$/i.test(tag[2]!) && !tag[3]!.endsWith('/')) tags++;
        cur += tag[0];
        i += tag[0].length - 1;
        continue;
      }
    }
    if (c === '$' || (c === '*' && text[i + 1] === '*')) {
      const pair = text[i + 1] === c;
      if (c === '$') math = !math;
      else bold = !bold;
      cur += pair ? c + c : c;
      if (pair) i++;
      continue;
    }
    const free = !math && !bold && tags === 0;
    if (c === '\n' && free) {
      endLine();
      continue;
    }
    cur += c;
    if (math) continue;
    if (OPEN.includes(c)) depth++;
    else if (CLOSE.includes(c)) depth = Math.max(0, depth - 1);
    else if (c === '。' && depth === 0 && free) {
      line.push(cur);
      cur = '';
    }
  }
  endLine();
  return lines;
}
