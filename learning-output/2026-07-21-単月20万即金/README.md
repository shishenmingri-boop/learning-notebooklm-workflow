# 単月20万円・即金ルート調査パッケージ（2026-07-21）

## この学習パッケージの目的

「単月（今月中）で20万円を即金で稼ぐ方法」を、2026年時点の日本の副業事情に基づいて調査し、NotebookLMで学習・意思決定できる形にまとめたパッケージ。

既存のPinterest×note×楽天アフィリのパイプライン（資産型、6か月継続でも月1.8万〜3.5万円が現実ライン）では即金20万円に届かないため、即金型ルート（セルフバック／スキル受託／不用品売却／スポットワーク・治験）を4分類で試算し、組み合わせポートフォリオ3案（保守案・標準案・積極案）を提示している。

## 結論サマリ

- 単一ルートで20万円に届き得るのは「長期入院型の治験」と「高単価スキル受託」のみ。現実解は複数ルートの組み合わせ。
- 推奨は**標準案**: スキル受託（手取り約11万円）＋セルフバック（約5万円）＋スポットワーク（約3万円）＋不用品売却（調整弁）。
- 「今月中に報酬確定」と「今月中に着金」は別物。着金ベースで20万円を守るには額面22〜24万円を目標に上振れ設定する。
- 詳細は `02_deep_dive.md` を参照。

## ファイル構成

| ファイル | 内容 |
|---|---|
| `learning-input.md` | ヒアリング記録（テーマ・目的・「即金」の定義） |
| `research-plan.md` | 調査計画 |
| `sources.md` | 情報源の評価一覧（信頼度・重要度つき） |
| `00_overview.md` | 全体像と4分類の骨子 |
| `01_core_concepts.md` | 用語定義（報酬確定と着金、手数料、税務、信用情報） |
| `02_deep_dive.md` | ルート別試算・ポートフォリオ3案・着金カレンダー・失敗パターン |
| `03_sources.md` | NotebookLM投入用の出典一覧 |
| `04_quiz_seed.md` | クイズ生成の材料 |
| `quality-harness-result.md` | 品質ハーネスの判定結果 |
| `notebooklm-prompt.md` | NotebookLMチャットに貼るプロンプト |
| `notebooklm-upload-plan.md` | アップロード計画（対象ファイル・URL一覧） |
| `notebooklm-upload-result.md` | アップロード実行結果 |

## NotebookLMへの投入手順

### 自動（Playwright）

Cloud Agent環境では storage-state 方式が必要（`docs/CLOUD-NOTEBOOKLM.md`）。環境変数 `NOTEBOOKLM_STORAGE_STATE_JSON` を設定した上で:

```bash
node scripts/notebooklm_web_upload.mjs \
  --output-dir "learning-output/2026-07-21-単月20万即金" \
  --notebook-title "単月20万円即金ルート設計2026" \
  --auth-mode storage-state
```

ローカルPC（Chromeプロファイルあり）の場合:

```bash
node scripts/notebooklm_web_upload.mjs \
  --output-dir "learning-output/2026-07-21-単月20万即金" \
  --notebook-title "単月20万円即金ルート設計2026" \
  --browser-channel chrome
```

### 手動フォールバック

1. https://notebooklm.google.com/ で新規ノートを作成
2. `00_overview.md`〜`04_quiz_seed.md` をファイルアップロード
3. `notebooklm-upload-plan.md` に記載のURL17件をウェブサイトソースとして追加
4. `notebooklm-prompt.md` の内容をチャットへ貼り付け

## クイズ生成の流れ

アップロード完了後、`notebooklm-prompt.md` のプロンプトを貼ると、ロードマップ・用語表・誤解ポイント・クイズ（用語／比較／引っかけ／シナリオ）が生成される。クイズ材料の設計意図は `04_quiz_seed.md` を参照。

## 自動化できている部分／手動の部分

- 自動化済み: Markdown教材の生成、品質ハーネス、Playwrightによるノート作成・ソース投入（認証情報がある場合）
- 手動が必要: Googleログイン（storage-stateのエクスポート）、セッション失効時の再エクスポート、実際の行動計画の実行（セルフバック申込・出品・応募等）

## 今後の自動化候補

- ココナラ／クラウドワークスの出品・提案文テンプレート生成（このリポジトリのポートフォリオを営業材料化）
- 収支記録（確定申告用）のスプレッドシート自動生成

## 免責

本パッケージは情報整理を目的とした調査資料であり、収益を保証するものではない。金額はすべて2026年7月時点の公開情報に基づく目安であり、実際の案件単価・審査結果・受注可否には個人差がある。クレジットカード申込・治験参加などリスクを伴う行動は、各自の責任で成果条件・健康条件を確認の上で行うこと。
