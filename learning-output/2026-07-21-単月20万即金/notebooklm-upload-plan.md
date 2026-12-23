# NotebookLMアップロード計画

## 連携方式

PlaywrightによるWeb UI自動化（`scripts/notebooklm_web_upload.mjs`）

## ノート名

単月20万円即金ルート設計2026

## NotebookLM URL

https://notebooklm.google.com/

## 認証方式

Cloud Agent環境のため storage-state 方式（`docs/CLOUD-NOTEBOOKLM.md` 参照）。

- 環境変数 `NOTEBOOKLM_STORAGE_STATE_JSON` にローカルでエクスポートしたGoogleセッションが必要
- 未設定の場合、自動化はスキップし手動フォールバックへ

## 投入対象ファイル

- `00_overview.md`
- `01_core_concepts.md`
- `02_deep_dive.md`
- `03_sources.md`
- `04_quiz_seed.md`

## 追加対象URLソース（sources.mdより投入優先度「高」以上）

1. https://support.a8.net/as/new_as/selfback.html
2. https://muroyaaffiliate.co.jp/a8net-selfback-kakutei-itsu/
3. https://www.onamae.com/column/affiliate/50/
4. https://muroyaaffiliate.co.jp/selfback-10man-kasegu/
5. https://muroyaaffiliate.co.jp/selfback-creditcard-demerit/
6. https://oshi-job.com/jobseeker/articles/crowdworks-hyoban
7. https://atsoho.com/blog/crowdworks-payout-schedule-guide-2026
8. https://coconala.com/news/1112
9. https://coconala-support.zendesk.com/hc/ja/articles/218722247
10. https://spotwork.timee.co.jp/entry/report/spotwork-2026-02
11. https://atsoho.com/blog/timee-payment-and-withdrawal-guide-2026
12. https://pa-ruit.jp/introduce/remuneration/
13. https://help.jp.mercari.com/guide/articles/100/
14. https://help.jp.mercari.com/guide/articles/325/
15. https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/1900.htm
16. https://daichi-tax.com/personal-tax-sidejob-20man-rule/
17. https://ayusawa-partners.jp/column/fukugyou-kakutei-shinkoku

## 期待される完了条件

- ノート「単月20万円即金ルート設計2026」が作成される
- Markdownソース5件がアップロードされ、取り込みエラーがない
- URLソース17件が追加される（ソース件数検証: 期待22件）
- `notebooklm-prompt.md` の内容をチャットに貼り付けられる状態

## 自動化失敗時の手動フォールバック

1. https://notebooklm.google.com/ を開き「新規作成」でノートを作成
2. 「ファイルをアップロード」で `00_overview.md`〜`04_quiz_seed.md` を投入
3. 上記URL17件を「ウェブサイト」ソースとして追加
4. `notebooklm-prompt.md` の内容をチャットへ貼り付け
