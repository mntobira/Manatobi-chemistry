/** 無機の反応系統図・工程図（docx の貼り付け画像を、語句を変えずに描き直したもの） */
import { Aside, Chip, Down, From, Heading, Sheet, Stack, type Node } from './flow';

export const MapSulfur = () => (
  <Sheet title="S の化合物の反応と酸化数">
    <Heading>酸化数 −2</Heading>
    <From n={['FeS（黒）']} edges={[['希H2SO4（弱酸の遊離）', ['H2S（腐卵臭）']]]} />
    <From dashed n={['H2S（腐卵臭）']} edges={[['SO2やI2に酸化される', ['S（黄色）', '酸化数 0']]]} />
    <Heading>酸化数 0 → +4</Heading>
    <From n={['S（黄色）']} edges={[['O2（燃焼）', ['SO2（刺激臭）', '酸化数 +4']]]} />
    <From n={['NaHSO3']} edges={[['希H2SO4（弱酸の遊離）', ['SO2（刺激臭）']]]} />
  </Sheet>
);

export const MapSulfur2 = () => (
  <Sheet title="S の化合物の反応（つづき）">
    <Heading>酸化数 +4 → +6</Heading>
    <From dashed n={['SO2（刺激臭）']} edges={[['O2・V2O5（接触法）', ['SO3', '酸化数 +6']]]} />
    <From dashed n={['SO3']} edges={[['濃硫酸に吸収', ['H2SO4']]]} />
    <From n={['H2SO4']} edges={[['Cu＋熱濃硫酸', ['SO2', '酸化数 +4']], ['Ba^(2+)', ['BaSO4（白）']]]} />
  </Sheet>
);

export const MapNitrogen = () => (
  <Sheet title="N の化合物の反応と酸化数">
    <Heading>窒素の固定と硝酸の工業的製法</Heading>
    <From n={['N2', '酸化数：0（三重結合で安定）']} edges={[['ハーバー・ボッシュ法（Fe3O4触媒・高温高圧）', ['NH3 / NH4^(+)', '酸化数：−3（一番下：還元剤・塩基）']]]} />
  </Sheet>
);

export const MapNitrogen2 = () => (
  <Sheet title="N の化合物の反応（つづき）">
    <Stack>
      <Chip n={['NH3 / NH4^(+)', '酸化数：−3']} />
      <Down label="オストワルト法 Step 1：Pt触媒・約800℃（4NH3+5O2→4NO+6H2O）" />
      <Chip n={['NO', '酸化数：+2（無色・水に難溶）']} />
      <Down label="+O2（常温）" />
      <Chip n={['NO2（N2O4）', '酸化数：+4（赤褐色・刺激臭）']} />
      <Down label="+H2O（温水）" />
      <Chip n={['HNO3', '酸化数：+5（一番上：強い酸化剤）']} />
    </Stack>
    <Aside loop>副生NOを再利用</Aside>
    <From n={['HNO3']} edges={[['Cu＋希HNO3', ['NO']], ['Cu＋濃HNO3', ['NO2']]]} />
  </Sheet>
);

export const MapSilicon = () => (
  <Sheet title="ケイ素 Si の化合物の流れ">
    <From n={['二酸化ケイ素 SiO2', '共有結合の結晶／石英・水晶・ケイ砂']} edges={[['+2C 加熱還元（−2CO）', ['単体 Si', 'ダイヤモンド型結晶／半導体・太陽電池']]]} />
    <Stack>
      <Chip strong n={['二酸化ケイ素 SiO2']} />
      <Down label="+2NaOH（またはNa2CO3）加熱融解" />
      <Chip n={['ケイ酸ナトリウム Na2SiO3', '+H2O 加熱で粘性液体＝「水ガラス」']} />
      <Down label="+2HCl（強酸）弱酸の遊離" />
      <Chip n={['ケイ酸 H2SiO3', '白色ゲル状沈殿（弱酸の遊離）']} />
      <Down label="加熱脱水" />
      <Chip n={['シリカゲル（SiO2・nH2O）', '乾燥剤・吸着剤']} />
    </Stack>
    <From n={['SiO2']} edges={[['+6HF（フッ化水素酸）', ['ヘキサフルオロケイ酸 H2SiF6', 'ガラスを溶かす！']]]} />
    <Aside>SiO2 + 6HF → H2SiF6 + 2H2O</Aside>
    <Aside>ガラス3種：石英（光ファイバー）／ソーダ石灰（窓）／ホウケイ酸（実験器具）</Aside>
  </Sheet>
);

const NaOH: Node = ['NaOH', '水酸化ナトリウム'];
export const MapSodium = () => (
  <Sheet title="ナトリウム Na とその化合物の反応系統図">
    <From n={['NaCl', '塩化ナトリウム']} edges={[
      ['溶融塩電解（CaCl2添加）', ['Na', '単体（軟・軽金属）']],
      ['水溶液の電気分解（イオン交換膜法）', NaOH],
      ['+NH3 + H2O + CO2（アンモニアソーダ法）', ['NaHCO3', '炭酸水素Na（重曹）']],
    ]} />
  </Sheet>
);

export const MapSodium2 = () => (
  <Sheet title="Na の反応系統図（つづき1）">
    <From n={['Na', '単体']} edges={[
      ['+O2（燃焼でNa2O2）', ['Na2O / Na2O2', '酸化物 / 過酸化物']],
      ['+H2O（常温）（H2発生）', NaOH],
      ['+H2（高温）', ['NaH', '水素化Na（Hは−1）']],
    ]} />
    <From n={['Na2O / Na2O2']} edges={[['+H2O', NaOH]]} />
    <From n={['NaH']} edges={[['+H2O（H2↑）', NaOH]]} />
  </Sheet>
);

export const MapSodium3 = () => (
  <Sheet title="Na の反応系統図（つづき2）">
    <From n={NaOH} edges={[['+CO2（過剰）', ['NaHCO3']], ['+CO2（適量）', ['Na2CO3', '炭酸Na（炭酸ソーダ）']]]} />
    <From n={['NaHCO3']} edges={[['加熱（熱分解）', ['Na2CO3']]]} />
    <From n={['Na2CO3']} edges={[['+CO2 + H2O', ['NaHCO3']]]} />
  </Sheet>
);

export const MapCalcium = () => (
  <Sheet title="カルシウム Ca とその化合物の反応系統図">
    <From n={['CaCl2', '塩化Ca（中性乾燥剤）']} edges={[['溶融塩電解', ['Ca', '単体（橙赤色炎色）']]]} />
    <From n={['Ca', '単体']} edges={[['+H2O（常温）（H2発生）', ['Ca(OH)2', '消石灰（水溶液＝石灰水）']], ['+O2', ['CaO', '生石灰（塩基性乾燥剤）']]]} />
  </Sheet>
);

export const MapCalcium2 = () => (
  <Sheet title="Ca の反応系統図（つづき1）">
    <From n={['CaO', '生石灰']} edges={[['+H2O（大発熱！）', ['Ca(OH)2']], ['+3C（強熱）', ['CaC2', '炭化Ca（カーバイド）']]]} />
    <From n={['CaC2']} edges={[['+2H2O', ['C2H2', 'アセチレン']]]} />
    <From n={['Ca(OH)2', '消石灰']} edges={[
      ['+CO2（少量）白濁！', ['CaCO3', '石灰石・大理石（白沈）']],
      ['+Cl2', ['CaCl(ClO)・H2O', 'さらし粉（酸化・漂白・殺菌）']],
      ['+H2SO4', ['CaSO4・2H2O', 'セッコウ ⇄ 焼きセッコウ（1/2H2O）']],
    ]} />
  </Sheet>
);

export const MapCalcium3 = () => (
  <Sheet title="Ca の反応系統図（つづき2）">
    <From n={['CaCO3', '石灰石']} edges={[['強熱（約900℃）（−CO2）', ['CaO']], ['+CO2 + H2O（過剰）', ['Ca(HCO3)2', '炭酸水素Ca（可溶・一時硬水）']]]} />
    <From n={['Ca(HCO3)2']} edges={[['煮沸（軟水化・鍾乳洞）', ['CaCO3']]]} />
  </Sheet>
);

export const MapAluminium = () => (
  <Sheet title="両性元素アルミニウム Al とその化合物の反応系統図">
    <From n={['Al', '単体（両性金属）']} edges={[
      ['+O2（燃焼）', ['Al2O3', 'アルミナ（両性酸化物）']],
      ['+H^(+)（H2↑）※濃HNO3は不動態', ['Al^(3+)', '無色イオン']],
      ['+NaOHaq（強塩基）H2↑を出して溶解！', ['[Al(OH)4]^(−)']],
    ]} />
    <From n={['Al2O3', 'アルミナ']} edges={[
      ['溶融塩電解（氷晶石添加）', ['Al']],
      ['+H^(+)', ['Al^(3+)']],
      ['+NaOHaq（強塩基・加熱加圧＝バイヤー法）', ['[Al(OH)4]^(−)']],
    ]} />
  </Sheet>
);

export const MapAluminium2 = () => (
  <Sheet title="Al の反応系統図（つづき）">
    <From n={['Al^(3+)', '無色イオン']} edges={[['+OH^(−)（少）/ NH3水 ※過剰NH3水に不溶', ['Al(OH)3', '白色ゲル状沈殿（両性）']]]} />
    <From n={['Al(OH)3', '白色ゲル状沈殿']} edges={[
      ['+H^(+)', ['Al^(3+)']],
      ['+OH^(−)（過剰）', ['[Al(OH)4]^(−)', 'テトラヒドロキシドアルミン酸イオン（無色）']],
      ['強熱（脱水）', ['Al2O3']],
    ]} />
    <From n={['[Al(OH)4]^(−)']} edges={[['+H^(+) / CO2 / 水希釈', ['Al(OH)3']]]} />
  </Sheet>
);

export const MapZinc = () => (
  <Sheet title="① 亜鉛 Zn とその化合物（両性＋NH3錯イオン）">
    <From n={['Zn', '両性金属']} edges={[
      ['+O2', ['ZnO', '白色粉末']],
      ['+H^(+)', ['Zn^(2+)', '無色']],
      ['+NaOHaq（強塩基 → H2↑を出して溶解）', ['[Zn(OH)4]^(2−)']],
    ]} />
    <From n={['ZnO']} edges={[['+H^(+)', ['Zn^(2+)']]]} />
  </Sheet>
);

export const MapZinc2 = () => (
  <Sheet title="亜鉛 Zn のマップ（つづき）">
    <From n={['Zn^(2+)', '無色']} edges={[['+OH^(−)（少量）', ['Zn(OH)2', '白色沈殿']], ['+H2S（塩基性）', ['ZnS', '白色沈殿！']]]} />
    <From n={['Zn(OH)2', '白色沈殿']} edges={[
      ['+NH3（過剰）', ['[Zn(NH3)4]^(2+)', '無色・正四面体型']],
      ['+OH^(−)（過剰）', ['[Zn(OH)4]^(2−)', '無色・正四面体型']],
    ]} />
  </Sheet>
);

export const MapLead = () => (
  <Sheet title="② 鉛 Pb と Pb^(2+) の5大沈殿マップ">
    <From n={['Pb', '両性金属']} edges={[['HNO3', ['Pb^(2+)', '無色']]]} />
    <From n={['Pb^(2+)', '無色']} edges={[
      ['+Cl^(−)', ['PbCl2', '白色沈殿（熱水に可溶）']],
      ['+SO4^(2−)', ['PbSO4', '白色沈殿（蓄電池両極）']],
      ['+CrO4^(2−)', ['PbCrO4', '黄色沈殿']],
      ['+H2S', ['PbS', '黒色沈殿（酸性でも↓）']],
      ['+OH^(−)（少）', ['Pb(OH)2', '白色沈殿']],
    ]} />
    <From n={['Pb(OH)2']} edges={[['+OH^(−)（過）', ['[Pb(OH)4]^(2−)', '無色（NH3水に不溶）']]]} />
  </Sheet>
);

export const MapIron = () => (
  <Sheet title="鉄 Fe の酸化数変化と酸化物・水酸化物・硫化物マップ">
    <Aside>※シアン錯イオンは錯イオン単元で一括整理</Aside>
    <Heading>酸化物（CO で順に還元）</Heading>
    <Stack>
      <Chip n={['Fe2O3（+3）', '赤褐色（赤鉄鉱・赤さび）']} />
      <Down label="CO還元" />
      <Chip n={['Fe3O4', '黒色・磁性（磁鉄鉱・黒さび）']} />
      <Down label="CO還元" />
      <Chip n={['FeO（+2）', '黒色粉末']} />
      <Down label="CO還元" />
      <Chip strong n={['Fe（単体：0）', '銀白色・強磁性（濃HNO3不動態）']} />
    </Stack>
  </Sheet>
);

export const MapIron2 = () => (
  <Sheet title="鉄 Fe のマップ（つづき1）">
    <Heading>水溶液と沈殿</Heading>
    <From n={['Fe（単体）']} edges={[['希HCl・希H2SO4（H2↑発生！）', ['Fe^(2+)（+2）', '淡緑色水溶液']], ['希HNO3・Cl2', ['Fe^(3+)（+3）', '黄褐色水溶液']]]} />
    <From n={['Fe^(2+)（+2）', '淡緑色水溶液']} edges={[
      ['酸化剤（HNO3, H2O2, Cl2）', ['Fe^(3+)（+3）']],
      ['+S^(2−)（塩基性）', ['FeS', '黒色沈殿（中性・塩基性H2S）']],
      ['+OH^(−)', ['Fe(OH)2', '緑白色沈殿（過剰塩基に不溶）']],
    ]} />
  </Sheet>
);

export const MapIron3 = () => (
  <Sheet title="鉄 Fe のマップ（つづき2）">
    <From n={['Fe^(3+)（+3）', '黄褐色水溶液']} edges={[
      ['還元剤（H2S, SO2, KI, Cu）', ['Fe^(2+)（+2）']],
      ['+OH^(−)', ['Fe(OH)3', '赤褐色沈殿（強熱でFe2O3）']],
    ]} />
    <From n={['Fe(OH)2']} edges={[['空気酸化（放置で赤褐色へ！）', ['Fe(OH)3']]]} />
  </Sheet>
);

export const MapCopper = () => (
  <Sheet title="銅 Cu とその化合物の反応系統図">
    <From n={['Cu', '赤色光沢（炎色：青緑）']} edges={[
      ['HNO3 / 熱濃H2SO4（酸化力のある酸）', ['Cu^(2+)', '青色（[Cu(H2O)4]^(2+)）']],
      ['+O2（空気中で強熱：2Cu + O2 → 2CuO）', ['CuO']],
    ]} />
    <From n={['Cu^(2+)', '青色']} edges={[
      ['+H2S（酸性でも↓）', ['CuS', '黒色沈殿（酸に不溶！）']],
      ['+OH^(−) / 少NH3', ['Cu(OH)2', '青白色沈殿']],
      ['+過剰 NH3水', ['[Cu(NH3)4]^(2+)', '深青色溶液（正方形！）']],
      ['再結晶', ['CuSO4・5H2O', '青色結晶（段階脱水）']],
    ]} />
  </Sheet>
);

export const MapCopper2 = () => (
  <Sheet title="Cu の反応系統図（つづき）">
    <From n={['Cu(OH)2', '青白色沈殿']} edges={[['+過剰 NH3水', ['[Cu(NH3)4]^(2+)']], ['加熱（熱分解）', ['CuO', '黒色粉末（+2）']]]} />
    <From n={['CuO', '黒色粉末']} edges={[['強熱（>1000℃） or 還元糖', ['Cu2O', '赤色粉末（+1）']]]} />
    <From n={['CuSO4・5H2O', '青色結晶']} edges={[['加熱（脱水）', ['CuSO4（白色粉末）', '無水塩：水の検出試薬']]]} />
    <From n={['CuSO4（白色粉末）']} edges={[['+H2O（青変！）', ['CuSO4・5H2O']]]} />
  </Sheet>
);

export const MapSilver = () => (
  <Sheet title="銀 Ag と Ag^(+) の沈殿・錯イオン溶解マップ">
    <From n={['Ag', '熱・電気伝導1位']} edges={[['HNO3 / 熱濃H2SO4', ['Ag^(+)', '無色']]]} />
    <From n={['Ag^(+)', '無色']} edges={[
      ['+CrO4^(2−)', ['Ag2CrO4', '赤褐色（暗赤色）沈殿']],
      ['+OH^(−) / 少NH3', ['Ag2O', '褐色沈殿（AgOHでない）']],
      ['+Cl^(−), Br^(−), I^(−)', ['AgCl(白) / AgBr(淡黄) / AgI(黄)', '感光性：光で黒化（Ag析出）']],
      ['+H2S', ['Ag2S', '黒色沈殿（酸・NH3不溶）']],
    ]} />
  </Sheet>
);

export const MapSilver2 = () => (
  <Sheet title="Ag の沈殿・錯イオン溶解マップ（つづき）">
    <From n={['Ag2O', '褐色沈殿']} edges={[
      ['加熱で単体へ熱分解！（2Ag2O → 4Ag + O2）', ['Ag']],
      ['+過剰 NH3水', ['[Ag(NH3)2]^(+)', 'ジアンミン銀(Ⅰ)（直線形）']],
    ]} />
    <From n={['AgCl / AgBr / AgI']} edges={[
      ['+NH3水（AgCl可溶 / AgI不溶）', ['[Ag(NH3)2]^(+)']],
      ['+Na2S2O3aq（定着液：全溶）', ['[Ag(S2O3)2]^(3−)', 'ビス(チオスルファト)銀(Ⅰ)']],
      ['+KCNaq（全溶）', ['[Ag(CN)2]^(−)', 'ジシアニド銀(Ⅰ)（めっき液）']],
    ]} />
  </Sheet>
);

export const MapChromium = () => (
  <Sheet title="クロム Cr の酸化数（+3・+6）と pH 平衡・沈殿マップ">
    <Chip n={['Cr（単体）', '銀白色・硬い（濃HNO3不動態）']} />
    <Stack>
      <Chip strong n={['CrO4^(2−)（+6）', '黄色水溶液（塩基性で安定）']} />
      <Down label="⇅ 下へ：+H^(+)（酸性）／上へ：+OH^(−)（塩基性）" />
      <Chip strong n={['Cr2O7^(2−)（+6）', '赤橙色水溶液（酸性・酸化剤）']} />
      <Down label="還元剤（+6e^(−)）" />
      <Chip n={['Cr^(3+)（+3）', '暗緑色水溶液']} />
      <Down label="少量OH^(−)" />
      <Chip n={['Cr(OH)3', '灰緑色沈殿（両性）']} />
      <Down label="過剰NaOH" />
      <Chip n={['[Cr(OH)4]^(−)', '緑色溶液（過剰NaOH）']} />
    </Stack>
    <From n={['CrO4^(2−)']} edges={[['+Ba^(2+), Pb^(2+), Ag^(+)', ['BaCrO4(黄)・PbCrO4(黄)', 'Ag2CrO4(赤褐色)']]]} />
  </Sheet>
);

export const MapManganese = () => (
  <Sheet title="マンガン Mn（酸化数 +2〜+7）と過マンガン酸イオンの液性変化マップ">
    <From n={['MnO4^(−)（+7）', '赤紫色水溶液（KMnO4黒紫）']} edges={[
      ['硫酸酸性（+8H^(+) + 5e^(−)）', ['Mn^(2+)（+2）', '淡桃色（ほぼ無色）水溶液']],
      ['中性・塩基性（+2H2O + 3e^(−)）', ['MnO2（+4）', '黒褐色沈殿（乾電池正極・触媒）']],
    ]} />
    <From n={['Mn^(2+)（+2）']} edges={[['+S^(2−)', ['MnS', '淡桃色沈殿（塩基性H2S）']], ['+OH^(−)', ['Mn(OH)2', '白色沈殿（空気で黒褐変）']]]} />
    <From n={['MnO2（+4）']} edges={[['酸化剤（＋濃HCl 加熱）', ['Cl2↑ 発生']]]} />
  </Sheet>
);

/** 陽イオンの系統分離 */
function Split({ a, b }: { a: Node; b: Node }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', gap: 6, alignItems: 'stretch' }}>
      <Chip strong n={a} />
      <Chip n={b} />
    </div>
  );
}

export const CationAnalysis = () => (
  <Sheet title="陽イオンの系統分離">
    <Chip strong n={['混合水溶液', 'Ag^(+), Pb^(2+), Cu^(2+), Fe^(3+), Al^(3+), Zn^(2+), Ca^(2+), Na^(+)']} />
    <Down label="① 希塩酸 HCl を加える〈塩入りの銀杏〉" />
    <Split a={['沈殿①', 'AgCl（白）・PbCl2（白）']} b={['ろ液', '→ ②へ']} />
    <From n={['沈殿①', '熱湯を加えると PbCl2 のみ溶ける！']} edges={[
      ['残渣', ['AgCl（白）', '光で黒化／NH3水に溶']],
      ['ろ液 +K2CrO4', ['PbCrO4↓（黄）']],
    ]} />
    <Down label="② 酸性で H2S を通じる〈酸性でも黒沈！〉" />
    <Split a={['沈殿②：CuS（黒）', '（CdS は黄色沈殿）']} b={['ろ液（Fe^(2+) 含）', '→ ③へ']} />
  </Sheet>
);

export const CationAnalysis2 = () => (
  <Sheet title="陽イオンの系統分離（つづき）">
    <Chip n={['②のろ液（Fe^(2+) 含）']} />
    <Down label="③ 煮沸（H2S除去）→ HNO3 加熱（Fe^(2+)→Fe^(3+)）→ NH4Cl + NH3水（弱塩基性）〈3価の陽イオン〉" />
    <Split a={['沈殿③：Fe(OH)3（赤褐）・Al(OH)3（白）', '過剰 NaOH 水で Al(OH)3 のみ [Al(OH)4]^(−) に溶ける！']} b={['ろ液', '→ ④へ']} />
    <Down label="④ 塩基性で H2S を通じる" />
    <Chip strong n={['沈殿④：ZnS（白！）', '（MnS 淡桃・FeS/NiS 黒）']} />
    <Chip strong n={['沈殿⑤：CaCO3（白）', 'ろ液に ⑤ +(NH4)2CO3']} />
    <Chip n={['ろ液⑥：Na^(+)（黄炎）', '⑥ 炎色反応で確認！']} />
  </Sheet>
);

/** 工程図 */
function Steps({ title, nodes, labels, note }: { title: string; nodes: Node[]; labels: string[]; note?: string }) {
  return (
    <Sheet title={title}>
      <Stack>
        {nodes.map((n, i) => (
          <Stack key={i}>
            <Chip n={n} strong={i === 0 || i === nodes.length - 1} />
            {i < labels.length && <Down label={labels[i]} />}
          </Stack>
        ))}
      </Stack>
      {note && <Aside loop>{note}</Aside>}
    </Sheet>
  );
}

export const ProcessSolvay = () => (
  <Sheet title="アンモニアソーダ法（ソルベー法）の流れ">
    <Stack>
      <Chip strong n={['石灰石 CaCO3', '（原料）']} />
      <Down label="Step 1：強熱（CO2 は Step 4 へ供給）" />
      <Chip n={['生石灰 CaO']} />
      <Down label="Step 2：+H2O" />
      <Chip n={['消石灰 Ca(OH)2']} />
      <Down label="Step 3（ろ液 NH4Cl を加える）" />
      <Chip n={['塩化カルシウム CaCl2', '（副生成物）']} />
    </Stack>
    <Aside loop>Step 3 で回収した NH3 をすべて再利用！（Step 4 へ）</Aside>
    <Stack>
      <Chip strong n={['飽和 NaCl 水溶液', '（原料：食塩＋水）']} />
      <Down label="Step 4：+NH3 + CO2（ろ液 NH4Cl は Step 3 へ）" />
      <Chip n={['NaHCO3↓（白沈）', '炭酸水素ナトリウム']} />
      <Down label="Step 5：加熱" />
      <Chip strong n={['炭酸ナトリウム Na2CO3', '（主生成物）']} />
    </Stack>
    <Aside loop>Step 5 で発生した CO2 を回収・再利用（必要量の半分）</Aside>
  </Sheet>
);

export const ProcessBayerHall = () => (
  <Steps
    title="アルミニウムの製錬"
    nodes={[['ボーキサイト', 'Al2O3・nH2O'], ['Na[Al(OH)4]', 'アルミン酸塩水溶液'], ['Al(OH)3↓', '白色沈殿'], ['アルミナ Al2O3', '白色固体'], ['Al', '単体']]}
    labels={['Step 1', 'Step 2', 'Step 3', 'Step 4 溶融塩電解']}
  />
);

export const ProcessIron = () => (
  <Steps
    title="鉄の製錬"
    nodes={[['鉄鉱石（主成分 Fe2O3）', '＋コークスC＋石灰石CaCO3'], ['段階還元', 'Fe2O3→Fe3O4→FeO→Fe'], ['銑鉄（Fe）', 'C 約4%・硬くて脆い'], ['鋼（はがね）', 'C 0.02〜2%・強靭']]}
    labels={['Step 1：溶鉱炉（CO還元）', 'SiO2はスラグCaSiO3除去', 'Step 2：転炉（＋O2）']}
  />
);

export const ProcessCopper = () => (
  <Steps
    title="銅の製錬"
    nodes={[['黄銅鉱 CuFeS2', '（原料鉱石）'], ['硫化銅(Ⅰ) Cu2S', '（FeSiO3 スラグ分離）'], ['粗銅 Cu', '（純度 約99%）'], ['純銅 Cu', '（約99.99%）']]}
    labels={['Step 1 溶鉱炉', 'Step 2 転炉', 'Step 3 電解精錬']}
  />
);

export const ProcessHaber = () => (
  <Steps
    title="ハーバー・ボッシュ法の流れ"
    nodes={[['N2(空気分留) ＋ 3H2(天然ガス＋水蒸気)', '原料気体（体積比 1：3）'], ['高温(400〜500℃)・高圧', '鉄触媒（主成分 Fe3O4）'], ['アンモニア 2NH3', '冷却し液体で分離']]}
    labels={['', '']}
    note="未反応の N2・H2 を回収して再利用"
  />
);

export const ProcessOstwald = () => (
  <Steps
    title="オストワルト法の流れ"
    nodes={[['アンモニア NH3', '（原料）'], ['一酸化窒素 NO', '（無色気体）'], ['二酸化窒素 NO2', '（赤褐色気体）'], ['硝酸 HNO3', '（目的物）']]}
    labels={['Step 1（触媒 Pt）', 'Step 2', 'Step 3']}
    note="Step 3 で副生した NO を Step 2 へ再利用！"
  />
);

export const ProcessContact = () => (
  <Steps
    title="接触法の流れ"
    nodes={[['S または 黄鉄鉱 FeS2', '（原料）'], ['二酸化硫黄 SO2'], ['三酸化硫黄 SO3'], ['濃硫酸 H2SO4', '（発煙硫酸経由）']]}
    labels={['Step 1', 'Step 2（触媒 V2O5）', 'Step 3']}
  />
);
