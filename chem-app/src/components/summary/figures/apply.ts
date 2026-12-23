/**
 * docx の作図・貼り付け画像を、アプリで描いた図に差し替える（本文の言葉は変えない）。
 * 画面ごとの分割（splitBoxes など）より前に適用する。
 */
import type { SummaryBlock, SummaryPara, SummaryTable } from '../../../chemistry/summaryPrint.types';

type Rule = (b: SummaryBlock) => SummaryBlock[];

const fig = (id: string): SummaryPara => ({ t: 'p', r: [], msz: 10.5, fig: id });

/** 段落から作図・画像を外す。文字がなければ消える */
const clean: Rule = b => {
  if (b.t !== 'p') return [b];
  const r = b.r.filter(x => !('img' in x));
  if (!r.some(x => ('t' in x ? x.t.trim() : 'm' in x))) return [];
  const { sh: _sh, fl: _fl, ...rest } = b;
  return [{ ...rest, r }];
};
const drop: Rule = () => [];
/** 細い列で2段落に割れていた用語を、1語に戻す（次の段落は drop で消す） */
const joinNext = (tail: string): Rule => b =>
  b.t === 'p' ? [{ ...b, r: b.r.map((r, i) => ('t' in r && i === b.r.length - 1 ? { ...r, t: r.t + tail } : r)) }] : [b];
/** 作図を外した本文 → 図 */
const then = (...ids: string[]): Rule => b => [...clean(b), ...ids.map(fig)];
const swap = (...ids: string[]): Rule => () => ids.map(fig);

/** 吹き出し・テキストボックスの中の文章を、そのまま囲み枠にする */
function captions(b: SummaryBlock, pick: (i: number) => boolean = () => true): SummaryBlock[] {
  if (b.t !== 'p') return [];
  const paras = (b.sh ?? [])
    .flatMap(a => (a.k === 'shape' && a.bl ? [a.bl] : []))
    .filter(bl => bl.some(p => clean(p).length > 0))
    .filter((_, i) => pick(i))
    .flatMap(bl => bl.flatMap(clean));
  return paras.length ? [{ t: 'tbl', cols: [523.3], bd: 'all', rows: [{ cells: [{ gi: 0, cs: 1, bl: paras }] }] }] : [];
}

function edit(list: readonly SummaryBlock[], rules: Record<number, Rule>): SummaryBlock[] {
  return list.flatMap((b, i) => (rules[i] ? rules[i](b) : [b]));
}
/** 表の1つのセルの中身を編集する */
const cell = (ri: number, ci: number, rules: Record<number, Rule>): Rule => b => {
  if (b.t !== 'tbl') return [b];
  const rows = b.rows.map((row, r) =>
    r !== ri ? row : { ...row, cells: row.cells.map((c, k) => (k !== ci ? c : { ...c, bl: edit(c.bl, rules) })) },
  );
  return [{ ...b, rows }];
};
const inBox = (rules: Record<number, Rule>) => cell(0, 0, rules);
const each = (...fs: Rule[]): Rule => b => fs.reduce<SummaryBlock[]>((acc, f) => acc.flatMap(f), [b]);
/** 作図のまとまり（cv）をほどいて、中の段落ごとに置き換える */
const canvas = (make: (flow: SummaryBlock[]) => SummaryBlock[]): Rule => b => (b.t === 'cv' ? make(b.flow) : [b]);
const range = (from: number, to: number, rule: Rule) =>
  Object.fromEntries(Array.from({ length: to - from + 1 }, (_, i) => [from + i, rule])) as Record<number, Rule>;

const fuelCells: Rule = b => {
  if (b.t !== 'tbl' || b.rows.length < 3) return [b];
  const t = b as SummaryTable;
  return [0, 1].flatMap((k): SummaryBlock[] => [
    ...t.rows[0].cells[k].bl.flatMap(clean),
    fig(k === 0 ? 'FuelPhosphoric' : 'FuelPolymer'),
    { ...t, cols: [523.3], rows: [{ cells: [{ ...t.rows[2].cells[k], gi: 0, cs: 1 }] }] },
  ]);
};

/** 図と説明の2列は、狭い画面では図が潰れるので、図 → 説明の順に全幅で並べる */
const unsideIonMembrane: Rule = b => {
  if (b.t !== 'tbl') return [b];
  const text = b.rows[0].cells[1];
  return [fig('ApparatusIonMembrane'), { ...b, cols: [523.3], rows: [{ cells: [{ ...text, gi: 0, cs: 1 }] }] }];
};

/** 図の行は残し、4列の比較表の部分だけ組み直す */
const stateTable: Rule = b => (b.t === 'tbl' ? [{ ...b, rows: b.rows.slice(0, 1) }, fig('StateTable')] : [b]);

const RULES: Record<string, Record<number, Rule>> = {
  'm1-3': { 11: stateTable },
  // 無機：貼り付け画像（スマホでは読めない大きさ）を、アプリで描いた図に差し替える
  'n1-3': { 2: then('MapSulfur', 'MapSulfur2') },
  'n2-1': { 3: then('MapNitrogen', 'MapNitrogen2') },
  'n2-2': { 5: then('MapSilicon') },
  'n3-1': { 8: cell(0, 0, { 1: swap('MapSodium', 'MapSodium2', 'MapSodium3') }) },
  'n3-2': { 7: swap('MetalReactions'), 22: cell(0, 0, { 1: swap('MapCalcium', 'MapCalcium2', 'MapCalcium3') }) },
  'n3-3': { 2: then('MapAluminium', 'MapAluminium2'), 5: then('MapZinc', 'MapZinc2', 'MapLead') },
  'n4-1': { 4: then('MapIron', 'MapIron2', 'MapIron3') },
  'n4-2': { 2: then('MapCopper', 'MapCopper2'), 6: then('MapSilver', 'MapSilver2') },
  'n4-3': { 2: then('MapChromium'), 6: then('MapManganese') },
  'n5-1': { 3: then('ApparatusChlorine'), 9: then('ApparatusAmmonia'), 12: then('ApparatusForkedTube'), 16: then('ApparatusKipp') },
  'n5-4': { 1: then('CationAnalysis', 'CationAnalysis2') },
  'n5-6': {
    2: unsideIonMembrane,
    4: then('ProcessSolvay'),
    12: then('ProcessBayerHall'),
    22: then('ProcessIron'),
    29: then('ProcessCopper'),
    32: then('ProcessHaber'),
    38: then('ProcessOstwald'),
    44: then('ProcessContact'),
  },
  'm1-2a': {
    4: each(
      cell(1, 1, { 0: then('Filtration') }),
      cell(2, 1, { 1: swap('Distillation') }),
      cell(6, 1, { 1: swap('SepFunnel') }),
      cell(7, 1, { 2: then('Chromatography') }),
      cell(7, 0, { 0: joinNext('ラフィー'), 1: drop }),
    ),
  },
  'm2-1a': {
    2: swap('AtomModel'),
    4: inBox({ 6: clean }),
    5: canvas(f => [...clean(f[0]), fig('IsotopeNotation'), ...f.slice(1).flatMap(clean)]),
  },
  'm2-1b': { 6: inBox({ 0: then('PeriodicGroups') }), 14: inBox({ 5: then('ElectronTable1', 'ElectronTable2') }) },
  'm2-2': { 7: swap('IonFormation') },
  'm2-3': {
    3: inBox({
      2: clean,
      3: clean,
      ...range(5, 7, drop),
      8: swap('TrendArrow'),
      21: clean,
      26: then('GraphValence'),
      28: clean,
      31: then('GraphIonization'),
      33: clean,
      36: then('GraphAffinity'),
    }),
  },
  'm2-4': { 1: then('RadiusTable'), 21: inBox({ 1: then('NeIons') }) },
  'm3-1': {
    8: canvas(f => [...clean(f[0]), fig('IonicBond')]),
    13: inBox({
      ...range(2, 5, drop),
      6: swap('CovalentHCl'),
      7: clean,
      8: clean,
      9: clean,
      10: then('DotNames'),
      11: inBox({ 0: clean, 1: then('DotRule'), 2: clean }),
      12: clean,
      13: then('NStep1'),
      14: drop,
      15: then('NStep2'),
      16: drop,
      17: clean,
      18: then('LewisCl2'),
      19: drop,
      20: clean,
      21: then('LewisH2O'),
      22: drop,
      23: clean,
      24: then('LewisCH4'),
      25: drop,
      28: clean,
      29: then('LewisHCl'),
      30: drop,
      31: then('StructHCl'),
      33: then('LewisCO2'),
      34: drop,
      35: then('StructCO2'),
      37: then('LewisN2'),
      38: drop,
      39: then('StructN2'),
    }),
    18: canvas(f => [...clean(f[1]), fig('CoordNH4'), ...clean(f[6]), fig('CoordH3O')]),
  },
  'm3-3': {
    // 結合の流れ図は、段落に分かれる前に1つの作図にまとめる（アプリの結合図として描かれる）
    1: b => {
      if (b.t !== 'tbl') return [b];
      const flow = b.rows[0].cells[0].bl.slice(2, 7);
      return inBox({ 2: () => [{ t: 'cv', fw: 523.3, flow }], ...range(3, 6, drop) })(b);
    },
    2: canvas(f => [...clean(f[0]), ...clean(f[1]), ...clean(f[2]), fig('EqCl2'), ...clean(f[4]), ...clean(f[5]), fig('EqHCl'), ...f.slice(7).flatMap(clean)]),
    9: canvas(f => [
      ...clean(f[0]), ...captions(f[0]), fig('PolarityDiatomic'),
      ...clean(f[6]),
      ...clean(f[7]), ...captions(f[7]), fig('PolarityCO2'),
      ...clean(f[10]), ...captions(f[10]), fig('PolarityH2O'),
      ...clean(f[14]), ...captions(f[14]), fig('PolarityNH3'),
      ...clean(f[19]), ...captions(f[21], i => i === 0), fig('PolarityCH4'),
    ]),
    25: then('GraphBoiling'),
  },
  'c1-2': { 30: inBox({ 3: swap('CoefTable') }), 41: canvas(f => [...f.slice(0, 3).flatMap(clean), fig('GraphCO2'), ...f.slice(6).flatMap(clean)]) },
  'c2-1': {
    7: inBox({ 0: then('Arrhenius'), 1: drop, 2: drop }),
    9: inBox({ 1: swap('Bronsted'), 2: drop, 3: drop, 4: drop }),
  },
  'c2-6': { 3: inBox({ 3: swap('TeamFormula'), 4: drop, 5: drop }) },
  'c2-7': {
    3: inBox({ 0: b => [...clean(b), ...captions(b), fig('FigVolFlask')], 4: clean }),
    5: canvas(f => [...f.flatMap(clean), fig('FigPipettor')]),
    6: inBox({ 0: then('FigHolePipette'), 2: clean, 3: clean }),
    8: inBox({ 0: then('FigConical') }),
    12: inBox({ 0: then('FigBurette'), 3: clean }),
    19: inBox({ 0: then('FigQuizGlass') }),
  },
  'c2-8': {
    4: canvas(f => [
      fig('Titration1'), ...captions(f[0], i => i === 1), ...captions(f[14], i => i === 1),
      fig('Titration2'), ...captions(f[0], i => i === 0), ...captions(f[14], i => i === 0),
      ...clean(f[18]), ...captions(f[20], i => i === 1), fig('Titration3'),
      ...clean(f[19]), ...captions(f[20], i => i === 0), fig('Titration4'),
    ]),
    5: inBox({ ...range(11, 15, drop), 16: then('TwoStage'), 17: drop }),
  },
  'c3-1': { 3: canvas(f => [fig('DownArrow'), ...f.flatMap(clean)]) },
  'c3-2': { 9: swap('OxidizerGoroh') },
  'c3-4': { 11: inBox({ 1: swap('IonSeries'), 2: drop }) },
  'c3-5': { 4: then('VoltaCell'), 16: then('DaniellCell'), 24: fuelCells },
  'c3-6': { 1: swap('MetalReactions') },
};

/** 図と一緒に読むブロックを隣に戻す（docx では図の横に並んでいたもの）。文言は変えない */
function reorder(unitId: string, blocks: SummaryBlock[]): SummaryBlock[] {
  if (unitId !== 'c2-8') return blocks;
  // 滴定条件❶❷は、❸❹と同じく「条件 → グラフ」の順にする
  const out = [...blocks];
  for (const [fig, mark] of [['Titration1', '条件❶'], ['Titration2', '条件❷']]) {
    const at = out.findIndex(b => b.t === 'p' && b.fig === fig);
    const cond = out.findIndex(b => JSON.stringify(b).includes(mark));
    if (at >= 0 && cond > at) out.splice(at, 0, ...out.splice(cond, 1));
  }
  return out;
}

export function applyFigures(unitId: string, blocks: readonly SummaryBlock[]): SummaryBlock[] {
  const rules = RULES[unitId];
  if (!rules) return [...blocks];
  return reorder(unitId, edit(blocks, rules));
}
