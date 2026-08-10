# Creator profile: display name, verified badge, social links

## 今回はスキーマ変更があります

`main`ブランチで直接作業してください。

```bash
git branch
# → * main になっていることを確認
```

```bash
npm run db:generate
npm run db:migrate
npm run build
```

`npm run build`が通ることを確認してから、いつものデプロイフローに進んでください（下記手順参照）。

## 内容

- `/mypage`：表示名（30文字以内）とSNSリンク（YouTube/Twitch/X/Instagram/その他）を編集できる
- `/admin/users`：認定バッジ（✓）の付与/剥奪。有名配信者のなりすまし対策
- `/creators/[id]`：新規。公開クリエイタープロフィールページ
- 「みんなの企画」の各企画カードに投稿者名（✓バッジ付き）を表示し、プロフィールページへ遷移できる

## 変更/新規ファイル一覧

```
db/schema.ts                         ... usersテーブルに認定バッジ・SNSリンク用カラムを追加
lib/users.ts                         ... 表示名/SNSリンク更新、認定バッジ切替、プロフィール取得の関数を追加
app/admin/users/actions.ts           ... 認定バッジ切替アクションを追加
app/admin/users/user-row.tsx         ... 認定バッジのUIを追加
app/mypage/actions.ts                ... 表示名/SNSリンク更新アクションを追加
app/mypage/display-name-form.tsx     ... 新規（表示名編集フォーム）
app/mypage/social-links-form.tsx     ... 新規（SNSリンク編集フォーム）
app/mypage/page.tsx                  ... 上記2フォームを組み込み
components/plan-card.tsx             ... creatorプロップを追加（投稿者名＋✓バッジ表示）
app/plans/community/page.tsx         ... PlanCardに投稿者情報を渡すよう修正
app/creators/[id]/page.tsx           ... 新規（公開クリエイタープロフィールページ）
app/ranking/creators/page.tsx        ... クリエイター名をプロフィールページへのリンクに変更
docs/handoff-2026-07-27-features.md  ... 今回の変更内容を追記
docs/project-summary-JP.md           ... 「企画リスト整理と定義スキーマ.md」の更新版（下記の注意を参照）
```

## 重要：docs/project-summary-JP.md の扱いについて

1. `docs/project-summary-JP.md` の中身を全選択してコピー
2. ローカルの `docs/企画リスト整理と定義スキーマ.md`（既存の正しい名前のファイル）を開き、中身を今コピーした内容で置き換えて保存
3. `docs/project-summary-JP.md` は削除してOKです

## 適用手順

1. 上記ファイルを、`main`ブランチのローカルフォルダの対応するパスに上書き・追加してください（zipの中はプロジェクトと同じフォルダ構造です。新規ファイルは3つです）
2. スキーマ変更を反映

   ```bash
   npm run db:generate
   npm run db:migrate
   ```

3. ビルドが通るか確認（必須）

   ```bash
   npm run build
   ```

4. 成功したら、通常のデプロイフロー

   ```bash
   npm run test
   npm run smoke -- https://dbdps2.vercel.app
   git add .
   git commit -m "表示名編集・認定バッジ・SNSリンク・クリエイタープロフィールを追加"
   git push
   ```

## 動作確認ポイント

- `/mypage` を開き、表示名を変更して保存 → 反映されるか確認
- 同じく `/mypage` でSNSリンク（例：YouTubeのURL）を入力して保存 → 保存後にリンクとして表示されるか確認
- `http`/`https`で始まらない値（例：`javascript:alert(1)`）を入力して保存しようとするとエラーになるか確認
- `/admin/users` で自分（またはテスト用アカウント）に「認定バッジを付与」を押す → ✓マークが付くか確認
- `/plans/community` の企画カードに「投稿者：〇〇✓」が表示され、クリックすると `/creators/[id]` に飛ぶか確認
- `/creators/[id]` でプロフィール情報・SNSリンク・投稿企画一覧が正しく表示されるか確認
- `/ranking/creators` のクリエイター名がリンクになっていて、プロフィールページに飛べるか確認
