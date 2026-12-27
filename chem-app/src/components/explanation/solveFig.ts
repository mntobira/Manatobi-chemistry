/*
 * 解き方に添える図（まとめプリントの図をそのまま使う）2026-12-27
 * 小問の論点・設問文（次に大問の題）に、その図の言葉が出てくるときだけ1枚出す。上にあるものほど優先。
 */
const TABLE: [RegExp, string, string?][] = [
  // 理論化学の図（理論の章だけ。狭い言葉を先に）
  [/連結(した)?(容器|球)|コックを開/, 'ThLinked', '_theory'], [/水上置換/, 'ThWaterDisp', '_theory'], [/状態図|三重点|超臨界/, 'ThPhase', '_theory'],
  [/^(?![\s\S]*(2溶液|水蒸気移動))[\s\S]*(気液平衡|液体が(存在|残)|すべて気体|全部気体|凝縮)/, 'ThVapor', '_theory'], [/実在気体|理想気体からのずれ|PV ?[\/／] ?nRT|ファンデルワールス/, 'ThZ', '_theory'], [/ボイル|シャルル/, 'ThGasGraphs', '_theory'],
  [/限界半径比|(NaCl|CsCl|ZnS)型|イオン半径比/, 'ThIonic', '_theory'], [/^(?![\s\S]*(六角柱|層間距離))[\s\S]*(充填率|原子(の)?半径)/, 'ThContact', '_theory'], [/^(?![\s\S]*(六角柱|層間距離))[\s\S]*(体心立方|面心立方)/, 'ThCells', '_theory'],
  [/^(?![\s\S]*(水和物をつくらない|無水塩の冷却再結晶))[\s\S]*(水和(物|水)[\s\S]{0,40}(析出|溶解度)|(析出|溶解度)[\s\S]{0,40}水和(物|水))/, 'ThHydrate', '_theory'], [/ヘンリー/, 'ThHenry', '_theory'], [/冷却曲線|過冷却/, 'ThCooling', '_theory'],
  [/浸透圧|逆浸透/, 'ThOsmosis', '_theory'], [/沸点上昇|蒸気圧降下/, 'ThVaporCurve', '_theory'], [/^(?![\s\S]*(親水基|ミセル[\s\S]{0,20}向き))[\s\S]*(コロイド|チンダル|凝析|塩析)/, 'ThColloid', '_theory'],
  [/^(?![\s\S]*(価数の積|クーロン))[\s\S]*(ボルン|格子(エネルギー|エンタルピー))/, 'ThBornHaber', '_theory'], [/結合(エネルギー|エンタルピー)/, 'ThBond', '_theory'], [/ヘスの法則|生成エンタルピー/, 'ThHess', '_theory'],
  [/半減期|一次反応/, 'ThHalfLife', '_theory'],
  [/マクスウェル|ボルツマン|(温度|触媒).{0,30}反応(の)?速(度|さ)(?!定数)/, 'ThBoltzmann', '_theory'], [/活性化エネルギー/, 'ThEnergy', '_theory'],
  [/(生成|収)率.{0,30}(温度|圧力|グラフ)|(温度|圧力).{0,30}(生成|収)率/, 'ThYield', '_theory'],
  [/溶解度積|K_?sp|Kₛₚ/, 'ThKsp', '_theory'], [/緩衝|滴定曲線|弱酸.{0,20}滴定|中和点[\s\S]{0,60}加水分解/, 'ThTitration', '_theory'], [/(薄め|希釈).{0,30}pH|pH.{0,30}(薄め|希釈)/, 'ThDilution', '_theory'],
  [/鉛蓄電池/, 'ThLead', '_theory'], [/直列/, 'ThSeries', '_theory'], [/イオン交換膜法/, 'ThMembrane', '_theory'], [/電解精錬|陽極泥/, 'ThRefine', '_theory'],
  [/電気泳動/, 'Electrophoresis', '_polymer'], [/グリシン.{0,20}滴定|滴定.{0,20}グリシン/, 'GlycineCurve'], [/双性イオン|等電点/, 'AminoIons'],
  [/阻害/, 'Inhibition'], [/酵素/, 'EnzymeCurves'], [/(一|二|三|四|高)次構造|タンパク質の変性/, 'ProteinLevels'], [/ペプチド結合/, 'PeptideBond'],
  [/塩基対|二重らせん|相補的/, 'DNAPairs'], [/ヌクレオチド|核酸/, 'Nucleotide'],
  [/スクロース|転化糖/, 'Sucrose', '_polymer'], [/二糖/, 'Disaccharides'], [/[αβ][ -‐]?グルコース|グルコースの(構造|環状|鎖状)/, 'GlucoseForms'],
  [/デンプン(?!紙)|アミロース|アミロペクチン|グリコーゲン/, 'Polysaccharides', '_polymer'], [/セルロース|レーヨン/, 'CelluloseUses', '_polymer'],
  [/イオン交換樹脂/, 'IonColumns'], [/高吸水性/, 'Superabsorbent'], [/加硫/, 'Vulcanize'], [/SBR|NBR|合成ゴム/, 'DieneAddition'], [/天然ゴム|ポリイソプレン/, 'RubberShape'],
  [/フェノール樹脂|ノボラック|レゾール/, 'PhenolResin'], [/熱硬化性|熱可塑性/, 'ResinShapes'], [/ビニロン/, 'VinylonSteps'], [/アラミド/, 'Aramid'],
  [/ポリエチレンテレフタラート|PET(?![A-Za-z])/, 'PETLink'], [/ナイロン ?(6,6|66)|6,6[-‐]ナイロン/, 'Nylon66'], [/ナイロン ?6|カプロラクタム/, 'Nylon6'], [/付加重合/, 'AdditionPoly'],
  [/クメン/, 'CumeneProcess'], [/コルベ/, 'KolbeSchmitt'], [/サリチル酸/, 'SalicylicMap'], [/ジアゾ|アゾ(化合物|染料|カップリング)/, 'AzoCoupling'],
  [/アニリン塩酸塩|ニトロベンゼン.{0,12}還元|アニリンの(合成|製法)/, 'AnilineSynthesis'], [/(エーテル層|水層).{0,40}(分離|抽出)|芳香族.{0,12}(分離|抽出)/, 'Extraction', '_organic'],
  [/キシレン/, 'XyleneOxidation'], [/オゾン分解/, 'Ozonolysis'], [/ヨードホルム/, 'IodoformParts'], [/銀鏡|フェーリング/, 'AldehydeTests'],
  [/マレイン酸|フマル酸/, 'MaleicFumaric'], [/第[一二三1-3]級アルコール/, 'AlcoholClasses'], [/アルコールの酸化/, 'AlcoholOxidation'],
  [/セッケン|ミセル|界面活性/, 'Micelle'], [/油脂/, 'FatStructure'], [/エステル化|けん化/, 'EsterCycle'],
  [/元素分析/, 'ElementalAnalysis'], [/シス[-‐・]?トランス|幾何異性/, 'CisTrans'], [/鏡像異性|不斉炭素|光学異性/, 'Enantiomers'],
  [/アセチレン/, 'AcetyleneMap', '_organic'], [/エチレン(?!グリコール)/, 'EthyleneMap', '_organic'], [/石油の分留|ナフサ/, 'OilTower'],
  [/ソルベー|アンモニアソーダ/, 'ProcessSolvay'], [/バイヤー法|ホール[・‐-]?エルー|アルミニウムの(製錬|溶融塩電解)/, 'ProcessBayerHall'], [/溶鉱炉|銑鉄/, 'ProcessIron'],
  [/銅の(電解精錬|製錬)/, 'ProcessCopper'], [/(?<!ボルン[・‐=＝-]?)ハーバー/, 'ProcessHaber'], [/オストワルト/, 'ProcessOstwald'], [/接触法/, 'ProcessContact'],
  [/陽イオンの(系統)?分離|金属イオンの(系統)?分離/, 'CationAnalysis'], [/イオン交換膜法/, 'ApparatusIonMembrane'], [/キップの装置/, 'ApparatusKipp'], [/ふたまた試験管/, 'ApparatusForkedTube'],
  [/塩素の(実験室的)?(製法|発生)/, 'ApparatusChlorine'], [/アンモニアの(実験室的)?(製法|発生)/, 'ApparatusAmmonia'],
  [/燃料電池/, 'FuelPhosphoric'], [/ダニエル電池/, 'DaniellCell'], [/ボルタの?電池/, 'VoltaCell'], [/イオン化傾向/, 'MetalReactions'],
  [/二段階(中和)?滴定|ワルダー/, 'TwoStage'], [/ビュレット/, 'FigBurette'], [/ホールピペット/, 'FigHolePipette'], [/メスフラスコ/, 'FigVolFlask'],
  [/ブレンステッド/, 'Bronsted'], [/アレニウス.{0,8}(定義|酸|塩基)/, 'Arrhenius'],
  [/クロマトグラフィ/, 'Chromatography', '_basic_matter'], [/分液ろうと|抽出/, 'SepFunnel', '_basic_matter'], [/蒸留|分留/, 'Distillation', '_basic_matter'], [/ろ過/, 'Filtration', '_basic_matter'],
  [/三態|状態変化/, 'StateTable', '_basic_matter'], [/配位結合/, 'CoordNH4'], [/電子式/, 'DotRule', '_basic_matter'], [/同位体|質量数/, 'IsotopeNotation', '_basic_matter'],
  [/(電子配置|等電子).{0,30}(半径|大きさ)|イオン半径/, 'NeIons', '_basic_matter'], [/電子配置/, 'ElectronTable1', '_basic_matter'], [/電子親和力/, 'GraphAffinity'], [/イオン化エネルギー/, 'GraphIonization'], [/水素化合物.{0,12}沸点/, 'GraphBoiling'],
];

/* 大問の題だけが合うときは、小問の論点・設問文にも同じ話題がある場合に限る（総合問題に無関係な図を出さない） */
const SUPPORT: Record<string, RegExp> = {
  AdditionPoly: /重合/,
  AlcoholClasses: /アルコール|OH/,
  AldehydeTests: /銀鏡|フェーリング|還元性/,
  ApparatusChlorine: /塩素(の精製|発生)|MnO|洗気/,
  ApparatusIonMembrane: /交換膜|電解/,
  ApparatusKipp: /キップ/,
  AzoCoupling: /ジアゾ|アゾ|カップリング/,
  Bronsted: /ブレンステッド|H⁺を(与|受け)/,
  CationAnalysis: /沈殿|系統分離|陽イオン|NH₃|塩基性/,
  Chromatography: /クロマト|Rf|分離法/,
  CoordNH4: /配位結合|共有結合/,
  CumeneProcess: /クメン/,
  Disaccharides: /二糖|還元性|グリコシド/,
  Distillation: /蒸留|分留/,
  DNAPairs: /塩基|DNA|二重らせん/,
  DotRule: /電子対|電子式|価標|原子価/,
  ElectronTable1: /電子(配置|殻)|価電子|周期/,
  Electrophoresis: /泳動|アミノ酸/,
  Enantiomers: /不斉|鏡像/,
  EnzymeCurves: /酵素/,
  EsterCycle: /エステル|けん化/,
  Extraction: /抽出|分液/,
  FigVolFlask: /メスフラスコ|標準溶液|モル濃度/,
  Filtration: /ろ過/,
  FuelPhosphoric: /燃料電池/,
  GraphBoiling: /沸点/,
  Inhibition: /阻害|酵素/,
  IodoformParts: /ヨードホルム/,
  IsotopeNotation: /同位体|質量数|中性子|陽子/,
  MaleicFumaric: /マレイン|フマル/,
  MetalReactions: /イオン化傾向|不動態|王水/,
  Micelle: /ミセル|セッケン|親水|疎水|油滴/,
  NeIons: /半径/,
  Nucleotide: /ヌクレオチド|塩基|リン酸/,
  OilTower: /分留|ナフサ|原油|石油/,
  Ozonolysis: /オゾン/,
  ProcessBayerHall: /バイヤー|ホール|Al₂O₃/,
  ProcessContact: /接触法/,
  ProcessCopper: /電解精錬|陽極泥/,
  ProcessHaber: /ハーバー|ルシャトリエ/,
  ProcessIron: /溶鉱炉|銑鉄|製鉄|スラグ|転炉/,
  ProcessOstwald: /オストワルト|NO₂|硝酸/,
  ProcessSolvay: /ソーダ|ソルベー|NaHCO₃|NH₃|Na₂CO₃/,
  StateTable: /状態変化|三態|昇華|凝|融解|蒸発|熱運動|絶対温度/,
  TwoStage: /二段階|第[1１2２]段階|Na₂CO₃|ワルダー/,
  Vulcanize: /加硫|ゴム|架橋/,
};

/** own＝小問の論点と設問文。title＝大問の題。 */
export function pickFigure(own: string, title: string, chapterId: string): string | undefined {
  const find = (text: string) => TABLE.find(([re, , only]) => (!only || chapterId.includes(only)) && re.test(text))?.[1];
  const direct = find(own);
  if (direct) return direct;
  const byTitle = find(title);
  return byTitle && SUPPORT[byTitle]?.test(own) ? byTitle : undefined;
}

export const FIGURE_NAMES: readonly string[] = TABLE.map((t) => t[1]);
