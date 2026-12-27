/**
 * docx では「画像」で貼られていた表・文章を、アプリ側で作り直した部品。
 *  - 周期表（image35）… SVG の表
 *  - 語呂合わせ（image6）… 文字のブロック（赤シート対応）
 *  - 解説動画 QR（image1）… リンクボタン
 */
import type { ReactNode } from 'react';
import { useEnv } from './summaryEnv';
import { Mask } from './summaryMask';

export const VIDEO_URL = 'https://youtu.be/_4vXvujy58I?si=gs7p2vPoVmcTEFiS';

export function VideoLink() {
  const { stage } = useEnv();
  if (stage) return null;
  return (
    <a
      href={VIDEO_URL}
      target="_blank"
      rel="noopener noreferrer"
      data-chem-summary-video
      className="my-1 inline-flex min-h-8 items-center gap-1.5 rounded-full border border-[#2C3E50]/30 bg-white px-3 py-1 text-[12px] font-extrabold text-[#2C3E50] no-underline shadow-xs"
    >
      <svg width="13" height="13" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
        <path d="M8 5v14l11-7z" />
      </svg>
      解説動画を見る（YouTube）
    </a>
  );
}

/* ---------- 周期表（原子番号 1〜56 と 72〜88。docx の図と同じ範囲） ---------- */
const SYMS =
  'H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba'.split(
    ' ',
  );
const SYM2 = 'Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra'.split(' ');

interface Cell {
  z: number;
  s: string;
  p: number;
  g: number;
}
function buildCells(): Cell[] {
  const out: Cell[] = [];
  const put = (z: number, s: string, p: number, g: number) => out.push({ z, s, p, g });
  const rows: [number, number[]][] = [
    [1, [1, 18]],
    [2, [1, 2, 13, 14, 15, 16, 17, 18]],
    [3, [1, 2, 13, 14, 15, 16, 17, 18]],
  ];
  let z = 1;
  for (const [p, gs] of rows) for (const g of gs) put(z, SYMS[z - 1], p, g), z++;
  for (const p of [4, 5]) for (let g = 1; g <= 18; g++) put(z, SYMS[z - 1], p, g), z++;
  put(55, 'Cs', 6, 1);
  put(56, 'Ba', 6, 2);
  for (let i = 0; i < 15; i++) put(72 + i, SYM2[i], 6, 4 + i);
  put(87, 'Fr', 7, 1);
  put(88, 'Ra', 7, 2);
  return out;
}
const CELLS = buildCells();

/** 600×259 の図と同じ寸法・位置で描く（吹き出しの位置がそのまま合う） */
export function PeriodicTableSvg({ width, height, fill, outlines }: {
  width: number | string;
  height: number | string;
  fill?: (group: number, z: number) => string;
  /** 太枠で囲む範囲。頂点は［左から何マス目, 上から何周期ぶん］ */
  outlines?: [number, number][][];
}) {
  const X0 = 30;
  const CW = (600 - X0 - 2) / 18;
  const HH = 20;
  const RH = (259 - HH - 2) / 7;
  const line = '#222';
  const els: ReactNode[] = [];
  for (let g = 1; g <= 18; g++) {
    const x = X0 + (g - 1) * CW;
    els.push(
      <g key={`h${g}`}>
        <rect x={x} y={0} width={CW} height={HH} fill="#fff" stroke={line} strokeWidth="0.8" />
        <text x={x + CW / 2} y={14} textAnchor="middle" fontSize="11" fill="#111">
          {g}
        </text>
      </g>,
    );
  }
  for (let p = 1; p <= 7; p++) {
    els.push(
      <g key={`p${p}`}>
        <rect x={0} y={HH + (p - 1) * RH} width={X0} height={RH} fill="#fff" stroke={line} strokeWidth="0.8" />
        <text x={X0 / 2} y={HH + (p - 1) * RH + RH / 2 + 4} textAnchor="middle" fontSize="11" fill="#111">
          {p}
        </text>
      </g>,
    );
  }
  for (const c of CELLS) {
    const x = X0 + (c.g - 1) * CW;
    const y = HH + (c.p - 1) * RH;
    els.push(
      <g key={`e${c.z}`}>
        <rect x={x} y={y} width={CW} height={RH} fill={fill ? fill(c.g, c.z) : '#fff'} stroke={line} strokeWidth="0.8" />
        <text x={x + 2} y={y + 11} fontSize="10.5" fill="#555">
          {c.z}
        </text>
        <text x={x + CW / 2} y={y + RH - 5} textAnchor="middle" fontSize="16" fontWeight="800" fill="#000">
          {c.s}
        </text>
      </g>,
    );
  }
  for (const p of [6, 7]) {
    const x = X0 + 2 * CW;
    const y = HH + (p - 1) * RH;
    els.push(
      <g key={`d${p}`}>
        <rect x={x} y={y} width={CW} height={RH} fill={fill ? fill(3, p === 6 ? 57 : 89) : '#fff'} stroke={line} strokeWidth="0.8" />
        <text x={x + CW / 2} y={y + RH / 2 + 2} textAnchor="middle" fontSize="12" fill="#444">
          …
        </text>
      </g>,
    );
  }
  return (
    <svg
      viewBox="0 0 600 259"
      width={width}
      height={height}
      preserveAspectRatio="none"
      role="img"
      aria-label="周期表（原子番号1〜56、72〜88）"
      style={{ position: 'absolute', left: 0, top: 0 }}
    >
      {els}
      {outlines?.map((pts, i) => (
        <polygon key={`o${i}`} points={pts.map(([g, p]) => `${X0 + g * CW},${HH + p * RH}`).join(' ')} fill="none" stroke="#000" strokeWidth="3.2" />
      ))}
    </svg>
  );
}

/* ---------- 語呂合わせ（炎色反応） ---------- */
function Hide({ children }: { children: ReactNode }) {
  return <Mask style={{ fontWeight: 800 }}>{children}</Mask>;
}

const GOROH_PAIRS: [string, string][] = [
  ['リ', 'Li'],
  ['アカー', '赤'],
  ['無', 'Na'],
  ['き', '黄'],
  ['K', 'K'],
  ['紫', '(赤)紫'],
  ['動', 'Cu'],
  ['力', '青緑'],
  ['借りるとう', 'Ca 橙'],
  ['するもくれない', 'Sr 紅'],
  ['馬', 'Ba'],
  ['力', '黄緑'],
];

const LINE = 'border-b-2 border-slate-800 pb-0.5';

export function GorohBox() {
  const { kf } = useEnv();
  const fs = 12 * kf;
  return (
    <section
      data-chem-summary-goroh
      className="my-2 rounded-sm border-2 border-slate-900 bg-white px-3 py-2.5 text-slate-900"
      style={{ fontSize: fs, lineHeight: 1.7 }}
      aria-label="語呂合わせ"
    >
      <p className="m-0">
        <span className="bg-cyan-300 px-0.5">＜語呂合わせ＞</span>
      </p>
      <p className="mt-2 mb-1">①全てを一気に覚える方法</p>
      <div className="flex flex-wrap items-end gap-x-2 gap-y-1">
        <span className="self-start font-extrabold">「</span>
        {GOROH_PAIRS.map(([a, b], i) => (
          <span key={i} className="inline-flex flex-col items-center">
            <span className={LINE}>
              <Hide>{a}</Hide>
            </span>
            <span className="text-[0.92em] whitespace-nowrap underline decoration-slate-800">{b}</span>
          </span>
        ))}
        <span className="self-start font-extrabold">」</span>
      </div>
      <p className="mt-3 mb-1">②上の文でどうしても覚えられない部分がある場合</p>
      <p className={`m-0 ${LINE}`}>
        り(Li)んごは(<Hide>赤</Hide>)　投石(<Hide>橙赤</Hide>)機はかる(Ca)い　ストロ(Sr)ベリーをくれない(<Hide>紅</Hide>)
      </p>
      <p className={`mt-1 mb-0 ${LINE}`}>
        木緑(<Hide>黄緑</Hide>)の場(Ba)所　信号あお、みどり(<Hide>青緑</Hide>)どう(Cu)違う？
      </p>
      <p className={`mt-1 mb-0 ${LINE}`}>
        き(<Hide>黄</Hide>)な(Na)粉食べよー　カ(K)メラのアカムラ(<Hide>赤紫</Hide>)
      </p>
    </section>
  );
}
