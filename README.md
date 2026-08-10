# Builds fix 1: image 404s, search, game-style slot UI

## 内容

- `app/builds/killer/page.tsx`：存在しない画像への参照を削除（404エラーの解消）
- `app/builds/new/build-form.tsx`：パーク・アドオン選択に検索ボックス＋DBD風のスロットUIを追加

## 重要：キャラ/パーク/アドオンの画像はまだシステムに存在しません

詳細は `docs/handoff-2026-07-27-features.md` の「追記（2026-08-09 続き8）」を参照してください。
画像を用意する際はDBD（Behaviour Interactive社）の著作物のため、権利的に問題のない形で
運営側で用意・アップロードする必要があります。

## 適用方法

スキーマ変更は無いので `db:generate` / `db:migrate` は不要です。

1. 2ファイルを上書きしてください
2. `docs/project-summary-JP.md` の中身を、いつも通りローカルの `docs/企画リスト整理と定義スキーマ.md` にコピーして反映してください
3. ビルド確認

   ```bash
   npm run build
   ```

4. 成功したら通常のデプロイフロー

   ```bash
   npm run test
   npm run smoke -- https://dbdps2.vercel.app
   git add .
   git commit -m "構成シェア機能: 画像404を解消、検索とスロットUIを追加"
   git push
   ```

## 動作確認ポイント

- `/builds/killer` を開き、コンソールに404エラーが出なくなっているか確認
- `/builds/new?role=killer&characterId=...` を開き、パークの検索ボックスで絞り込めるか確認
- パークを選ぶと、上部の「スロット」枠にその名前が入るか確認（×ボタンで外せるか）
- 最大4つ選んだ状態で、5つ目を選ぼうとすると選択できなくなっている（disabled表示）か確認
