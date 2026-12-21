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
