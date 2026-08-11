# Builds edit feature

## 内容

- `/builds/[buildId]/edit`：投稿した構成を編集できるページ（新規）
- 詳細ページに「編集する」リンクを追加（投稿者本人・管理者のみ表示）
- 検索・スロットUIのコードを`search-utils.tsx`に共通化（新規投稿・編集の両方で使い回すため）

役割（キラー/サバイバー）とキャラクターは編集画面では変更できません。変更したい場合は削除して
新しく投稿する形になります（タイトル・説明・パーク・アイテム・アドオンは編集できます）。

## 変更/新規ファイル一覧

```
app/builds/search-utils.tsx                    ... 新規（検索ボックス・スロットピッカーの共通化）
app/builds/new/build-form.tsx                  ... search-utils.tsxを使うよう整理（重複コード削除）
lib/builds.ts                                  ... updateBuildを追加
app/builds/actions.ts                          ... updateBuildActionを追加
app/builds/[buildId]/edit/edit-build-form.tsx  ... 新規（編集フォーム）
app/builds/[buildId]/edit/page.tsx             ... 新規（編集ページ）
app/builds/[buildId]/page.tsx                  ... 「編集する」リンクを追加
docs/handoff-2026-07-27-features.md            ... 今回の変更内容を追記
```

## 適用方法

スキーマ変更は無いので `db:generate` / `db:migrate` は不要です。`npm install`も不要です。

1. 上記ファイルを上書き・追加してください（新規ファイルが3つあります）
2. ビルド確認

   ```bash
   npm run build
   ```

3. 成功したら通常のデプロイフロー

   ```bash
   npm run test
   npm run smoke -- https://dbdps2.vercel.app
   git add .
   git commit -m "構成の編集機能を追加"
   git push
   ```

## 動作確認ポイント

- 自分が投稿した構成の詳細ページに「編集する」ボタンが出るか確認
- 編集ページでタイトル・説明・パーク・アドオンを変更して保存 → 詳細ページに反映されるか確認
- 他人が投稿した構成には「編集する」ボタンが出ないか確認（自分の投稿だけに表示されるはずです）
- パークの検索ボックス（ローマ字/ひらがな/カタカナ対応）が編集画面でも機能するか確認
