# DD-071: 月間シフト表のモック向け拡張（consumer 駆動・cocomicare-shift）

| 作成日 | 更新日 | ステータス | 補足 |
|--------|--------|-----------|------|
| 2026-12-08 | 2026-12-09 | 見送り | consumer が画面モック（cocomicare-shift DD-002）を見送り、別に作った HTML モック v0.6 を画面の基準にした（同 DD-003・D-003）。子DDは起こしていない。SDK への要求は consumer が表を実装する DD で v0.6 に照らして見直し、要るものは新しい親DDで受ける |

> アプローチ: 標準（親DD・管理用。子DDごとにアプローチを決める）
> リスク: なし（認可・DBスキーマ・外部I/F・機密情報に触れない。共同編集の通信・サーバーは変えない見込み）

```text
Risk Class: 子DDごとに判定する（CS1 は Undo の状態、CS3・CS7 は描画の並び・入力の経路に触れるため A の候補）
Risk Triggers: Undo の履歴・入力と貼り付けの経路・描画（固定行・見出し）・公開 API の追加
Human Spec Gate: required（子DDの範囲と優先度を、consumer の仕様確認〔cocomicare-shift DD-002 の論点 4〕で決める）
Codex: 子DDごとに決める
Manual Gate: 子DDごと（クローズはブロックしない）
External Review: なし
Evidence Level: standard
```

## 目的

介護事業所の勤務管理システム（cocomicare-shift）の画面モックで、月間シフト表（職員 × 日付・個人集計・日ごとの集計）を spreadjs の単独モードで作れるようにする。足りない機能を子DDで SDK に足す。

## 背景・課題

- consumer は月間シフト予定・勤務実績・予定実績比較・制度チェックの 4 枚の表を、下部のタブで切り替える画面を作る（cocomicare-shift DD-002 の `mock-spec.md`）。表は 20〜50 行 × 約 40 列（固定の属性列・31 日・集計列）で、規模の問題はない
- alpha.25 で調べた結果（cocomicare-shift DD-002 の `sdk-requirements.md` §1）、多くは今の機能で作れる。足りないのは次の点
  - **CS1（必須）**: 利用側が計算して書く集計値が Undo に積まれる。`setRows` は渡した行の変更を Undo の 1 件として積む（`packages/grid/src/mount/lifecycle.ts:437-450`。DD-052-4 の決定）。利用者が記号を変え、consumer が集計を `setRows` で書き直すと、次の Ctrl+Z は集計の書き直しだけを戻し、利用者の入力は戻らない
  - **CS2（必須）**: タブで切り替える複数の表で、選択とスクロール位置を保つ。スクロール位置の取得・設定の API がなく、同じページに複数の表を置く・`display:none` から戻す動作は試験の記録がない
  - **CS3〜CS9（あると良い）**: 下端の固定行（日ごとの集計）、列ごとの見出しの色（土日）、セルの角の印とアイコン（固定・希望）、セルごとの文字色・太字、範囲の書き込み前の検査（固定セルを含む貼付・消去を全体で拒否）、列ごとの文字の寄せ、行番号の列を隠す
  - CS10〜CS18 はモックでは要らない（後回し。consumer の要件正本に記録）
- CS4（見出しの色）と CS5（セルの印）は、以前 hiroshima-keikaku の K10・K9 として要望され、consumer が見送った（DD-069）。別の consumer からの再要望になる

## 検討内容

子DDで決める。起票時点で見えている論点:

| CS | 論点 |
|---|---|
| CS1 | A: `setRows` に Undo に積まない指定を足す ／ B: 利用側の計算値を文書の外（`cellStatus` と同じ view-local）に持つ「派生の値」 ／ C: 利用者の操作に続けて書いた値を、その操作と同じ Undo の 1 件にまとめる。Undo したときの集計の整合と、共同編集モードでの扱いで比べる |
| CS2 | スクロール位置の取得・設定・通知の API を足すか、隠して戻したときに保つことを保証するだけで足りるか。React で作り直しになる props（`columnOrder` など）との関係 |
| CS3 | 下端の固定行を先頭の固定行と同じ仕組み（DocumentView の Axis）で扱えるか。選択・キー移動・貼り付けの範囲での扱い |
| CS7 | `validateCell`（セルごと）とは別に、範囲の書き込み全体を見て拒否する口。読み取り専用のセルを「飛ばす」今の動きとの関係 |

## 決定事項

見送り（ログの 2026-12-09）。子DD（DD-071-1〜6）は起こさない。本DDの番号は consumer の記録から参照されているので、削除せずに残す。

## 子DD（起票予定）

範囲と順番は consumer の仕様確認で決まる。起こしたら本表を更新する。

| 子DD | 内容 | 要件 | 優先度（consumer の提案） |
|---|---|---|---|
| DD-071-1 | 利用側が書く計算値を Undo 履歴に積まない | CS1 | 必須 |
| DD-071-2 | タブで切り替える複数の表の選択・スクロール位置を保つ | CS2 | 必須 |
| DD-071-3 | 下端の固定行 | CS3 | あると良い |
| DD-071-4 | 見出しと列の表示の設定（列ごとの見出しの色・文字の寄せ・行番号の列を隠す） | CS4・CS8・CS9 | あると良い |
| DD-071-5 | セルの角の印・アイコンと、セルごとの文字色・太字 | CS5・CS6 | あると良い |
| DD-071-6 | 範囲の書き込みの前に範囲全体を検査して拒否する口 | CS7 | あると良い（consumer の実装の段階では必須） |

## 受け入れ基準

| # | 基準（操作 → 期待結果） | 検証方法 |
|---|------------------------|---------|
| 1 | 起こした子DDがすべて完了か見送りになる | 本表の子DDの状態 |
| 2 | 子DDの成果が配布版（alpha）に入り、CHANGELOG・quick-start・`features.json` に載る | 配布の manifest と各文書 |
| 3 | consumer の要件正本に、各 CS の対応（配布版・見送りの理由）が書かれる | cocomicare-shift DD-002 の `sdk-requirements.md` |

## タスク一覧

### Phase 1: 子DDの範囲を決める
- [ ] consumer の仕様確認（cocomicare-shift DD-002 の論点 4）を受けて、起こす子DDと順番を決める
- [ ] 🔬 機械検証: 起こした子DDが `bash scripts/dd-health.sh --dd DD-071-N --new` で ⚠️ なし

### Phase 2: 配布と受け渡し（子DDごとに繰り返す）
- [ ] 子DDを完了したら、`scripts/release/build-release.sh` で配布版を作り、`release/<版>/README.md` に変わったことと consumer の取り込み方を書く（DD-070 と同じ形）
- [ ] 本書の子DD表と、consumer の要件正本（cocomicare-shift DD-002 の `sdk-requirements.md` §3）の「配布版」欄を埋める。consumer 側の取り込みと確かめ直しは cocomicare-shift のセッションが行う（同 §3）
- [ ] 🔬 機械検証: 配布の manifest が `closureDirty=false`・10 package 同一版

### 完了前チェック
- [ ] 受け入れ基準を1項目ずつ照合
- [ ] 📄 現在形の文書へ反映 — 対象: 子DDごと（CHANGELOG・quick-start・`apps/showcase/src/features.json`）
- [ ] 😈 セルフレビュー1巡
- [ ] 🔬 全回帰1回（子DDの配布時に実施した検証の記録で確かめる）

## ログ

### 2026-12-08
- DD作成。cocomicare-shift のセッションから、alpha.25（HEAD `f1f7ca1`）を読むだけで調べて起票した。spreadjs のコードは変えていない
- CS1 の根拠はコードで確かめた（`packages/grid/src/mount/lifecycle.ts:437-450`・`packages/grid/src/undo-stack.ts:230-236`）。実機では確かめていない

### 2026-12-09
- 見送り（ユーザーの指示で見直した）。consumer は spreadjs で画面モックを作る計画（cocomicare-shift DD-002）を見送り、別に作った全 14 画面の HTML モック v0.6 を画面の基準にした（同 DD-003・D-003）。本DDの目的（モックの月間シフト表を作れるようにする）と、子DDの範囲を決める仕様確認（同 DD-002 の論点 4）がなくなった。コードは変えていない
- consumer は spreadjs を使い続ける（同 D-002）。v0.6 は本DDの想定より多くを表に求める（十字ガイド・閲覧と絞込・職員の並替・下端の集計行・日別の時間軸など）ので、要求は consumer が最初に表を実装する DD で CS1〜18 を出発点に見直す。要るものが出たら、そのとき新しい親DDを起こす（本DDを再開しない）
- 要件正本は cocomicare-shift の `doc/archived/DD/DD-002/sdk-requirements.md` に移った。CS1（`setRows` が Undo に積まれる）は v0.6 でも個人集計・日ごとの集計で同じ問題になる見込みで、上の根拠は次の親DDで使える
- 削除せずに見送りで残す: consumer の記録（cocomicare-shift の DD-001 のレビュー記録・DD-002・D-003）が「spreadjs DD-071」を参照しており、番号が別のDDに使われると取り違える
