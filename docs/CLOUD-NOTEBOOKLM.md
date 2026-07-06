# Cloud AgentからのNotebookLM投入（storage-state方式）

Cursor Cloud Agent（GUIなしのリモート実行環境）にはローカルの永続Chromeプロファイル（`.notebooklm-playwright-profile`）を持ち込めません。そのため、ローカルPCでエクスポートしたログインセッション（storage-state）をCursor Automation Secretとして渡し、Cloud Agent側は非永続コンテキストでそのセッションを読み込んでNotebookLMへアクセスします。

## 制約（先に理解しておくこと）

Googleはセキュリティ上の理由でセッションを強制的に失効させることがあります。2要素認証や「安全でない可能性のあるアクセス」の検知が発生した場合、**Cloud Agentからの完全自動復旧はできません**。人がローカルブラウザでログインし直し、セッションを再エクスポートする必要があります。

この仕組みは「できる限り自動延命し、失効したら最短で・明確に人へ引き継ぐ」ことを目標にしています。永久に無人化できるわけではありません。

## アーキテクチャ

```mermaid
flowchart LR
    LocalChrome["ローカルChrome\n(.notebooklm-playwright-profile)"] -->|"export-session"| StorageStateFile["storage-state.json\n(ローカル, gitignore対象)"]
    StorageStateFile -->|手動貼り付け| Secret["Cursor Automation Secret\nNOTEBOOKLM_STORAGE_STATE_JSON"]
    Secret --> CloudAgent["Cloud Agent実行\nupload:cloud"]
    CloudAgent -->|"事前セッション検証(15秒以内)"| Valid{セッション有効?}
    Valid -->|Yes| FullUpload["フル投入フロー\n(ノート作成・アップロード・URL追加)"]
    Valid -->|No| FastFail["即失敗 (exit code 3)\n復旧手順をresultファイルへ記録"]
    FullUpload -->|成功時| RefreshedState["更新後storage-stateを\n出力ディレクトリへ保存"]
    RefreshedState -.->|セッションが有効な限りSecret更新は不要| Secret
```

## セットアップ手順

### 1. ローカルでセッションをエクスポート

`.notebooklm-playwright-profile` で通常のGoogle Chrome/Edgeを使い、あらかじめNotebookLMへログインしておく（既存のローカル運用と同じプロファイル）。その上で:

```bash
npm run daily-news:export-session
```

`.secrets/notebooklm-storage-state.json` が生成される（gitignore済み。コミットしないこと）。

### 2. Cursor Automation Secretへ登録

1. Cursorダッシュボード → Automations → 対象のDaily Newsワークフロー → Secrets
2. キー名 `NOTEBOOKLM_STORAGE_STATE_JSON` に、`.secrets/notebooklm-storage-state.json` の中身（1行のJSON文字列）をそのまま貼り付ける
3. 保存

### 3. Cloud Agentから実行

Automationのステップ（または手動実行）で:

```bash
npm run daily-news:upload:cloud -- --date 2026-07-06
```

内部で `scripts/notebooklm_web_upload.mjs --auth-mode storage-state ...` が呼ばれ、環境変数 `NOTEBOOKLM_STORAGE_STATE_JSON` からセッションを読み込む。

## セッション失効時の挙動と復旧

storage-stateモードでは、ノート作成などの重い処理に入る前に、NotebookLMへのアクセス結果を最大15秒で判定する（`assertSessionValid`）。ログイン画面へのリダイレクトを検知した場合、即座に失敗として打ち切り、`notebooklm-upload-result.md` に次のような専用メッセージを記録する。

```text
NotebookLM投入結果
失敗 — Google storage-state のセッションが期限切れのため、Cloud Agentからの自動投入は完了できませんでした（再試行日時）。

手動投入が必要な理由: ブラウザ起動前のログイン検証でセッション失効と判定。Googleログイン・2FAはCloud Agentから更新できません。

復旧手順:
1. ローカルPCで npm run daily-news:export-session を実行
2. Cursor Automation Secret の storage-state を更新
3. npm run daily-news:upload:cloud -- --date YYYY-MM-DD を再実行
```

このケースはexit code **3** で終了する（通常の失敗は1、部分成功は2）。automation側はexit codeで自動判別できる。

| exit code | 意味 |
|---|---|
| 0 | 成功またはユーザー確認済み |
| 1 | 失敗（セッション失効以外） |
| 2 | 部分成功（一部ソースの取り込み未確認など） |
| 3 | セッション失効。Secret更新が必要 |

## セッションの自動延命

storage-stateモードで投入が成功した実行では、そのままセッションのCookieを再取得し、出力ディレクトリに `notebooklm-refreshed-storage-state.json` として保存する（gitignore対象）。Googleはアクティブに使われているセッションの有効期限を延長することが多いため、**成功が続く限りSecretの手動更新は不要**になる場合が多い。

- 結果ファイルの「認証」セクションに `セッション延命: 実施済み` と記録される。
- 完全自動でCursor Automation Secretへ書き戻す手段は現状ないため、延命ファイルは参考情報として残るのみで、Secret自体の更新は行われない。
- `notebooklm-upload-result.md` の判定が「❌ 失敗（セッション失効）」になった時だけ、上記の手動復旧手順を実施すればよい。

## トラブルシューティング

| 症状 | 原因 | 対応 |
|---|---|---|
| exit code 3、判定「セッション失効」 | Googleセッション失効 | 上記の復旧手順を実施 |
| `--storage-state-file も 環境変数 NOTEBOOKLM_STORAGE_STATE_JSON も指定されていません` | Secret未設定 | Automation SecretにJSONを登録 |
| `環境変数 NOTEBOOKLM_STORAGE_STATE_JSON のJSON解析に失敗` | Secretの値が壊れている（改行・引用符欠落など） | `.secrets/notebooklm-storage-state.json` の中身をそのまま1行でコピーし直す |
| ローカルの `daily-news:export-session` が「未ログイン」エラー | `.notebooklm-playwright-profile` でNotebookLM未ログイン | 通常Chrome/Edgeで同プロファイルを開きログインしてから再実行 |

## 関連ファイル

- [scripts/notebooklm_web_upload.mjs](../scripts/notebooklm_web_upload.mjs) — `--auth-mode storage-state` 実装本体
- [scripts/notebooklm_export_session.mjs](../scripts/notebooklm_export_session.mjs) — ローカルセッションエクスポート
- [scripts/daily_news_upload_cloud.mjs](../scripts/daily_news_upload_cloud.mjs) — Cloud実行用ラッパー（`--date`対応）
- [references/playwright-notebooklm.md](../references/playwright-notebooklm.md) — ローカルprofile方式との比較・共通仕様
- [references/daily-news-digest-checklist.md](../references/daily-news-digest-checklist.md) — 日次運用チェックリスト
