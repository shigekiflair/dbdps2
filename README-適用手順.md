# フェーズ3a: 投稿の公開範囲と審査フロー

## ⚠️ 今回は「本番には反映しない」開発中の差分です

これまでと違い、**このタイミングでは本番(main)へのデプロイは行いません**。
`feature/phase3-user-plans`ブランチ・`phase3-dev`(Neonのブランチ)の上だけで動作確認してください。

```bash
# ブランチが切り替わっていることを確認(既にswitchしてあるはずです)
git branch
# → * feature/phase3-user-plans になっていればOK

# .env.local の DATABASE_URL が phase3-dev の接続文字列になっていることを確認してから
npm run db:generate
npm run db:migrate
npm run dev
```

`npm run db:seed` は不要です(今回は新規データ投入なし)。

**`git push` はまだしないでください。** フェーズ3b(複数ステージ企画)が完成してから、まとめて`main`にマージ→本番DBへマイグレーション→デプロイ、という流れにします。

## 内容

- ユーザーが企画を「公開」設定で投稿すると、審査待ち(`pending_review`)になる
- 管理者が `/admin/plan-reviews` で承認すると、`/plans/community`(みんなの企画)に掲載される
- 却下された企画は作成者本人には見えるが、一覧には出ない
- 自分の企画一覧(`/mypage`)に「審査待ち」「却下（非公開）」のバッジが出る

## 変更/新規ファイル一覧

```
db/schema.ts                                  ... plan_review_status enum + plans.review_status カラム追加
lib/plans.ts                                  ... 審査フロー関連の関数を追加・既存関数を修正
app/admin/plan-reviews/page.tsx               ... 新規（審査待ち一覧の管理画面）
app/admin/plan-reviews/actions.ts             ... 新規（承認/却下のサーバーアクション）
app/admin/plan-reviews/plan-review-row.tsx    ... 新規（審査待ち企画1件分の行コンポーネント）
app/admin/reports/page.tsx                    ... plan-reviewsへの導線を追加
app/plans/community/page.tsx                  ... 新規（みんなの企画 一覧ページ）
app/plans/page.tsx                            ... みんなの企画への導線を追加
components/my-plan-card.tsx                   ... 審査ステータスバッジの表示を追加
docs/handoff-2026-07-27-features.md           ... 今回の変更内容を追記
docs/企画リスト整理と定義スキーマ.md              ... 引き継ぎサマリーを最新の実態に合わせて更新
```

## 適用手順

1. 上記ファイルを、`feature/phase3-user-plans`ブランチのローカルフォルダの対応するパスに上書き・追加してください
   （`app/admin/plan-reviews/`配下と`app/plans/community/page.tsx`は新規ファイルです）

2. `.env.local`の`DATABASE_URL`が`phase3-dev`の接続文字列になっていることを確認してから

   ```bash
   npm run db:generate
   npm run db:migrate
   npm run dev
   ```

3. 動作確認ができたら、ブランチにコミットだけしておいてください（**pushはまだしない**）

   ```bash
   git add .
   git commit -m "投稿の公開範囲と審査フローを追加（フェーズ3a）"
   ```

## 動作確認ポイント

- `/plans/new` から適当な企画を「公開」設定で投稿する
- `/mypage` を開き、自分の企画一覧に「審査待ち」バッジが出ているか確認
- `/admin/plan-reviews` を開き、投稿した企画が一覧に出ているか確認
- 「承認して『みんなの企画』に掲載」を押し、`/plans/community` に反映されるか確認
- 逆に「却下」を押したパターンも試し、`/plans/community`には出てこないが`/mypage`には「却下（非公開）」バッジ付きで見えるか確認
- 既存の運営キュレーション企画（`/plans`一覧）や、前回作成した「連勝ペナルティ・エスカレーション」等が、審査フローの影響を受けず今まで通り表示され続けているか確認（既存データはデフォルトで`approved`なので影響が無いはずです）

## 注意事項

私の作業環境はネットワークアクセスが無効化されており、`npm install`や実際のビルド確認（`tsc`, `next build`）ができていません。上記の動作確認は必ずローカルの`phase3-dev`環境で行い、想定通り動くことを確認してください。

続けてフェーズ3b（複数ステージ企画）に着手します。
