# Profile bio/icon + admin menu fix

## 今回はスキーマ変更があります

`main`ブランチで直接作業してください。

```bash
npm run db:generate
npm run db:migrate
npm run build
```

`npm run build`が通ることを確認してから、いつものデプロイフローに進んでください。

## 内容

1. **管理メニューの修正**：ヘッダーの「管理メニュー」ドロップダウン・スマホ版ハンバーガーメニューに、
   抜けていた「サイト設定」「投稿企画の審査」を追加
2. **プロフィール拡充**：`/mypage`で自己紹介文（bio、200文字）とアイコン画像URLを編集できるように。
   `/creators/[id]`・企画カードにも反映

## 変更/新規ファイル一覧

```
db/schema.ts                         ... usersテーブルにbio・custom_icon_urlカラムを追加
lib/users.ts                         ... bio/アイコン更新関数を追加、既存の取得関数を拡張
app/mypage/actions.ts                ... bio/アイコン更新アクションを追加
app/mypage/profile-extra-form.tsx    ... 新規（bio・アイコン編集フォーム）
app/mypage/page.tsx                  ... ProfileExtraFormを組み込み
app/creators/[id]/page.tsx           ... bio表示、アイコンの優先順位を変更
components/plan-card.tsx             ... 投稿者表示に小さいアイコンを追加
components/admin-menu.tsx            ... 「サイト設定」「投稿企画の審査」へのリンクを追加
components/site-header.tsx           ... スマホ版メニューにも同上を追加
docs/handoff-2026-07-27-features.md  ... 今回の変更内容を追記
docs/project-summary-JP.md           ... 「企画リスト整理と定義スキーマ.md」の更新版（下記の注意を参照）
```

## 重要：docs/project-summary-JP.md の扱いについて

1. `docs/project-summary-JP.md` の中身を全選択してコピー
2. ローカルの `docs/企画リスト整理と定義スキーマ.md`（既存の正しい名前のファイル）を開き、中身を今コピーした内容で置き換えて保存
3. `docs/project-summary-JP.md` は削除してOKです

## 適用手順

1. 上記ファイルを、`main`ブランチのローカルフォルダの対応するパスに上書き・追加してください（zipの中はプロジェクトと同じフォルダ構造です。新規ファイルは1つです）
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
   git commit -m "管理メニューの抜け漏れ修正、プロフィールにbio・アイコンURLを追加"
   git push
   ```

## 動作確認ポイント

- ヘッダーの「管理メニュー」を開き、「サイト設定」「投稿企画の審査」が追加されているか確認
- `/mypage`でアイコンURL（例：自分のTwitchアイコン画像のURL）と自己紹介文を入力して保存 → 反映されるか確認
- `/creators/[id]`で自己紹介文とアイコンが表示されるか確認
- `/plans/community`の企画カードの投稿者表示に、小さいアイコンが表示されるか確認
