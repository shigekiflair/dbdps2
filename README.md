# Phase 4: creator ranking + hall of fame

## 今回は main ブランチで直接作業します

フェーズ3のように別ブランチに分ける必要はありません（スキーマ変更が無い、既存機能への影響が
軽微なため）。念のため作業前に確認してください。

```bash
git branch
# → * main になっていることを確認
```

## スキーマ変更はありません

新しいテーブルは追加していません（既存の`plan_play_daily`・`plan_favorites`・`plan_results`を
投稿者単位に集計し直しているだけです）。`db:generate` / `db:migrate` は不要です。

## 内容

- `/ranking/creators`：新規ページ。「みんなの企画」の投稿者ランキング（プレイ数50%・お気に入り30%・シェア20%）
- 累計プレイ数が30回を超えた企画に👑殿堂入りバッジ（`/plans/community`・`/ranking/plans`両方に表示）
- `/ranking`・`/ranking/plans`・`/ranking/creators`のタブUIを共通コンポーネントに統一

## 変更/新規ファイル一覧

```
lib/creator-ranking.ts             ... 新規（クリエイターランキング・殿堂入り判定ロジック）
components/ranking-tabs.tsx        ... 新規（3ページ共通のタブナビゲーション）
app/ranking/page.tsx               ... RankingTabsを使うよう統一
app/ranking/plans/page.tsx         ... RankingTabsを使うよう統一、殿堂入りバッジを追加
app/ranking/creators/page.tsx      ... 新規（クリエイターランキングページ）
app/plans/community/page.tsx       ... 殿堂入りバッジ・クリエイターランキングへの導線を追加
docs/handoff-2026-07-27-features.md ... 今回の変更内容＋前回の本番反映トラブルの記録を追記
docs/project-summary-JP.md         ... 「企画リスト整理と定義スキーマ.md」の更新版（下記の注意を参照）
```

## 重要：docs/project-summary-JP.md の扱いについて

1. `docs/project-summary-JP.md` の中身を全選択してコピー
2. ローカルの `docs/企画リスト整理と定義スキーマ.md`（既存の正しい名前のファイル）を開き、中身を今コピーした内容で置き換えて保存
3. `docs/project-summary-JP.md` は削除してOKです

## 適用手順

1. 上記ファイルを、`main`ブランチのローカルフォルダの対応するパスに上書き・追加してください（zipの中はプロジェクトと同じフォルダ構造です。新規ファイルは2つです）
2. ビルドが通るか確認してください（前回のトラブルを踏まえ、必ずpush前に実行してください）

   ```bash
   npm run build
   ```

3. 成功したら、通常のデプロイフロー

   ```bash
   npm run test
   npm run smoke -- https://dbdps2.vercel.app
   git add .
   git commit -m "クリエイターランキング・殿堂入りを追加（フェーズ4）"
   git push
   ```

## 動作確認ポイント

- `/ranking/creators` を開き、投稿者ランキングが表示されるか（「みんなの企画」に何も無ければ空の案内文が出ます）
- `/ranking` `/ranking/plans` `/ranking/creators` の3ページ間でタブ切り替えができるか
- 前回作成した「テスト2」等の企画をたくさん「引く」操作をして、累計30回を超えたら`/plans/community`で👑殿堂入りバッジが付くか確認（試しに閾値を下げて確認したい場合は`lib/creator-ranking.ts`の`HALL_OF_FAME_THRESHOLD`を一時的に小さい値に変更してください）
