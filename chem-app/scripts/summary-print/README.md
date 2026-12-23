# まとめプリント（docx）→ アプリ用データ

元データ: 「化学基礎　定期テスト対策・大学入学共通テスト対策.docx」。
PDF やページ画像は使わず、docx の XML から文字・表・図形・手書き線・数式を読み取って
**実テキストのデータ（JSON）** にし、アプリ側（React）で HTML / SVG として描画します。

## 手順

1. docx を展開する
   `mkdir -p /tmp/docx && cd /tmp/docx && unzip -o "<docx のパス>"`
2. docx XML → 構造化 JSON
   `python3 scripts/summary-print/extract_docx.py /tmp/docx /tmp/ex/doc.json`
   - 段落・文字装飾（太字・下線の種類・上付き/下付き・色・蛍光・ルビ）・表（結合セル/背景/罫線）
   - 図形（四角・吹き出し・矢印・波かっこ・自由曲線）、手書き線（ink）、数式（OMML → LaTeX）
   - 赤シートで隠す語: 「太字＋波線/太線の下線」の語だけ（見出し用の下線は隠さない）
3. 単元ごとに分割し、図版を変換する
   `python3 scripts/summary-print/gen_data.py /tmp/ex/doc.json /tmp/docx`
   - `src/chemistry/summaryPrint/units/<単元ID>.json`（29 単元）
   - `src/chemistry/summaryPrint/media/*`（docx に埋め込まれた図 30 点。PNG は無劣化 WebP）
   - 周期表（image35）・語呂合わせ（image6）・QR（image1）は埋め込み画像を使わず、アプリ側でネイティブ再現

## アプリ側

- `src/chemistry/summaryPrintMap.ts` … 単元一覧・章との対応・JSON の遅延読み込み
- `src/chemistry/summaryPaginate.ts` … ページ分割（実測した高さで 1 画面ごとに区切る）
- `src/components/ChemSummaryDocPrint.tsx` … ビューア（赤シート・前へ/次へ・単元一覧）
- `src/components/summary/*` … 段落/表/図形/手書き線/赤シートマスク/周期表 SVG の描画

## 注意

- 単元の分け方（`summaryPrintMap.ts` の `RAW`）は提案。変更は `RAW` を編集するだけで反映される。
- `tests/summary-print.test.ts` が、全単元のデータ・図版の存在・赤シート対象語を検査する。

## 酸と塩基（c2-1〜c2-8）の差し替え

酸と塩基の8単元は「２学期_化学基礎_期末テスト対策_完全対策プリント_完成版.docx」が元データです。

```
mkdir -p /tmp/new && cd /tmp/new && unzip -o "<docx のパス>"
python3 scripts/summary-print/replace_acid_base.py /tmp/new
```

上の `gen_data.py` を流し直すと c2 も旧プリントに戻るので、続けてこのスクリプトを実行してください。

## 無機化学（n1-1〜n5-6、18単元）

元データは「２学期_期末考査_対策プリント_完成版 .docx」（2年生・無機化学）です。

```
mkdir -p /tmp/inorg && cd /tmp/inorg && unzip -o "<docx のパス>"
python3 scripts/summary-print/add_inorganic.py /tmp/inorg
```

- 表紙と使い方のページ（QR コードを含む）は単元に入れていません。
- 図版は `media/in_*`。章との対応は `summaryPrintMap.ts` の `RAW`（`chem_inorganic_ch01`〜`28`）。
- `gen_data.py` は `units/` と `media/` を全部消してから書き出します。流し直したら `replace_acid_base.py` と `add_inorganic.py` も続けて実行してください。

## 有機化学（o1-1〜o4-3、18単元）・高分子化合物（p1-1〜p2-5、11単元）

この範囲には元の docx がありません。アプリに収録済みの内容をもとに、本文を `content/<単元ID>.txt` に書いています。

```
python3 scripts/summary-print/add_organic_polymer.py
```

- 直すときは JSON ではなく `content/*.txt` を編集して、上のスクリプトを流し直します。書き方はスクリプト冒頭の説明を参照してください（`{語}` が赤シート、`%部品名` が図）。
- 図は `src/components/summary/figures/` の部品です。名前と部品の対応は `registry.tsx` にあります。
- 章との対応は `summaryPrintMap.ts` の `RAW`（`chem_organic_ch01`〜`26`、`chem_polymer_ch01`〜`22`）。
- `gen_data.py` を流し直した場合は、`replace_acid_base.py`・`add_inorganic.py`・`add_organic_polymer.py` を続けて実行してください。

## ページの区切り方

- 1画面に入る Point 枠・表は分けません。少し大きいものは縮めて1ページにします。
- それより長いものだけ、ページの上のほうから始めて、小見出しや表の行の切れ目で分けます。
- 表のセルに入った表は、行ごとのカードにして画面の幅いっぱいで表示します。
