SDK の幅 0 の配線、React の識別、Canvas の save/restore に問題は見つかりませんでしたが、高DPIでの左端罫線の保持に修正が必要です。対象の単体テスト39件、consumer-strict 型検査、サイズガードは通過しました。ブラウザーE2Eは未実行です。

Full review comments:

- [P2] 高DPIでも結合セル・書式背景が左端の罫線を上書きしないようにする — C:\repo\spreadjs\packages\render\src\header-layer.ts:346-349
  `rowHeaders: false` で最初の列に結合セルまたは値ベースの背景書式がある場合、DPR が 1 を超えると左端の罫線が薄くなります。`base-layer.ts:450,784` の `deviceLineWidth(dpr) / dpr` は DPR で二重に割っており、例えば DPR 2 では背景が 0.5 device px から塗られます。従来は最後のヘッダー境界線が上書き部分を描き直していましたが、今回の早期 return でその補正がなくなります。非表示時の左端では背景を正確に 1 device px 内側から塗り、結合・背景色付きのセルについても高DPIの画素比較を追加してください。

- [P3] 性能計測の可視セル数にも行番号の非表示を反映する — C:\repo\spreadjs\apps\playground\src\integration\main.ts:461-462
  `?perf=1&rowheaders=0` で共同編集画面を開くと、実際には行番号が消える一方、`perf-capture.ts:129-135` の `estimateVisibleCellCount()` は引き続き 52px を引いて計算します。例えば表示幅 1,000px では本体の列数を 13 列ではなく 12 列と見積もり、性能判定に使われる `visibleCellCount` が過少になります。mount と同じ非表示設定を `installPerfCapture` に渡し、概算にも反映してください。

- [P3] 左端のダブルクリックで編集開始したことを直接検証する — C:\repo\spreadjs\apps\playground\e2e\row-headers.spec.ts:91-98
  AC2 の `display === 'block'` と矩形の確認だけでは、左端のダブルクリックが編集を開始しなくなっても検出できません。常駐 textarea は Navigation 中も選択セルに配置されて表示されるためです。また、後続の `composeCommitAtCell` は Escape の後にセル中央を改めてダブルクリックします。左端をダブルクリックした直後に `editingTarget()` が `r3`・`col-a` になったこと、または textarea の `pointerEvents` が `auto` になったことを確認してください。[AGENTS.md:38](AGENTS.md#L38) の実物を mount した結線確認にもなります。