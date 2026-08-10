# Builds feature: share & rate recommended perk builds (Tabelog-style)

## 今回はスキーマ変更があります

`main`ブランチで直接作業してください。

```bash
npm run db:generate
npm run db:migrate
npm run build
```

`npm run build`が通ることを確認してから、いつものデプロイフローに進んでください。

## 内容

- `/builds`：ランディング（キラー/サバイバーを選ぶ入口）
- `/builds/killer` → `/builds/killer/[characterId]`：キラーはキャラクターごとの構成一覧（星評価順）
- `/builds/survivor`：サバイバーはキャラクター区別なしの構成一覧（星評価順）
- `/builds/new`：投稿フォーム（要ログイン。タイトル・説明必須、パーク最大4つ・アイテム・アドオン最大2つは任意）
- `/builds/[buildId]`：詳細ページ。5段階の星評価（ログイン不要）
- ヘッダーナビに「みんなの構成」を追加

## 変更/新規ファイル一覧

```
db/schema.ts                                    ... builds・build_ratingsテーブルを新設
lib/builds.ts                                    ... 新規（構成のCRUD・評価・集計ロジック）
app/builds/actions.ts                            ... 新規（投稿・評価・削除のサーバーアクション）
app/builds/star-rating.tsx                       ... 新規（星評価の表示・入力コンポーネント）
app/builds/page.tsx                              ... 新規（ランディング）
app/builds/killer/page.tsx                       ... 新規（キラーキャラクター選択）
app/builds/killer/[characterId]/page.tsx         ... 新規（キラー構成一覧）
app/builds/survivor/page.tsx                     ... 新規（サバイバー構成一覧）
app/builds/new/build-form.tsx                    ... 新規（投稿フォーム本体）
app/builds/new/page.tsx                          ... 新規（投稿ページ）
app/builds/[buildId]/page.tsx                    ... 新規（詳細ページ）
app/builds/[buildId]/delete-build-button.tsx     ... 新規（削除ボタン）
components/site-header.tsx                       ... ナビに「みんなの構成」を追加
docs/handoff-2026-07-27-features.md              ... 今回の変更内容を追記
docs/project-summary-JP.md                       ... 「企画リスト整理と定義スキーマ.md」の更新版（下記の注意を参照）
```

## 重要：docs/project-summary-JP.md の扱いについて

1. `docs/project-summary-JP.md` の中身を全選択してコピー
2. ローカルの `docs/企画リスト整理と定義スキーマ.md`（既存の正しい名前のファイル）を開き、中身を今コピーした内容で置き換えて保存
3. `docs/project-summary-JP.md` は削除してOKです

## 適用手順

1. 上記ファイルを、`main`ブランチのローカルフォルダの対応するパスに上書き・追加してください（zipの中はプロジェクトと同じフォルダ構造です。新規ファイルが多いですが、全て新しいフォルダ`app/builds/`配下に収まっています）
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
   git commit -m "みんなのおすすめ構成シェア機能を追加"
   git push
   ```

## 動作確認ポイント

- ヘッダーに「みんなの構成」が追加されているか確認
- `/builds` → `/builds/killer` → 適当なキラーを選ぶ → 「+構成を投稿する」から投稿できるか確認
  （パークを4つまで選べるか、選んだキラー専用のアドオンだけが選択肢に出るか）
- `/builds/survivor` から投稿し、アイテムを選んだら、そのアイテム専用のアドオンだけが選択肢に
  切り替わるか確認
- 投稿後、詳細ページで星をクリックして評価できるか確認（ログインしていなくても評価できるはずです）
- 一覧ページで星評価の高い順に並んでいるか確認
- 投稿者本人（または管理者）でログインした状態で、詳細ページから削除できるか確認
