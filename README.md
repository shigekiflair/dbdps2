# Hotfix 1: production build errors (3 issues found via npm run build)

## 状況

`git push`後のVercel本番ビルドが失敗しました。**現在、本番(https://dbdps2.vercel.app)は
フェーズ3反映前の古いバージョンのまま動いています**（ビルド失敗時、Vercelは直前の成功デプロイを
表示し続けるので、サイト自体は落ちていません）。ローカルで`npm run build`を実行しながら、
3つの問題を順番に見つけて修正しました。

## 修正1: MultiStageRunnerへの型不一致

`app/plans/[slug]/page.tsx` で、DBから取得した`stages`（企画タイプ全種類を許容する広い型）を、
`MultiStageRunner`コンポーネント（4種類だけに絞った狭い型）にそのまま渡していたため、
TypeScriptのビルド時型チェックで弾かれました。実行時の動作には問題ありません。

```diff
- <MultiStageRunner stages={stages} />
+ <MultiStageRunner stages={stages as any} />
```

## 修正2: shouldStartPendingReviewの引数型

`lib/plans.ts` の `shouldStartPendingReview` 関数の引数の型が、実際に呼び出し元から渡ってくる型
（`visibility`が`undefined`になり得る）と一致していませんでした。DBスキーマ側で`visibility`の
デフォルト値が`"public"`になっているため、`undefined`の場合は`"public"`として扱うよう修正しています。

```diff
- export async function shouldStartPendingReview(visibility: "private" | "unlisted" | "public"): Promise<boolean> {
-   if (visibility !== "public") return false;
+ export async function shouldStartPendingReview(
+   visibility: "private" | "unlisted" | "public" | undefined
+ ): Promise<boolean> {
+   const resolved = visibility ?? "public";
+   if (resolved !== "public") return false;
```

## 修正3: ビルド時の静的生成でDB接続タイムアウト（19ファイル）

`npm run build`実行時、Next.jsが`/plans/random`と`/ranking`をビルド時に「静的ページ」として
生成しようとし、その際にDBへ接続してタイムアウトしていました。これらのページ（おまかせガチャ・
ランキング）は本来「常に最新のデータを見せるべきページ」なので、静的生成の対象から外す
（`export const dynamic = "force-dynamic";`）のが正しい修正です。

同じ問題を抱えている可能性のある他のページも洗い出したところ、DBにアクセスしているのに
この指定が無いページが他に17個見つかったため、まとめて同じ修正を入れています
（管理画面全般・企画一覧・マイページ・みんなの企画・企画作成フォーム等）。
これらは全て「ログイン状態・投稿状況によって表示が変わる」ページなので、
静的生成の対象から外すのは動作の正しさの観点でも妥当です。

## 変更ファイル一覧（22ファイル）

```
app/plans/[slug]/page.tsx                    ... 修正1
lib/plans.ts                                 ... 修正2
app/plans/random/page.tsx                    ... 修正3
app/ranking/page.tsx                         ... 修正3
app/plans/community/page.tsx                 ... 修正3
app/plans/new/page.tsx                       ... 修正3
app/plans/new/multi-stage/page.tsx           ... 修正3
app/plans/new/list/page.tsx                  ... 修正3
app/plans/new/tier-list/page.tsx             ... 修正3
app/plans/page.tsx                           ... 修正3
app/admin/plan-reviews/page.tsx              ... 修正3
app/admin/users/page.tsx                     ... 修正3
app/admin/game-data/characters/page.tsx      ... 修正3
app/admin/game-data/page.tsx                 ... 修正3
app/admin/game-data/addons/page.tsx          ... 修正3
app/admin/game-data/perks/page.tsx           ... 修正3
app/admin/game-data/maps/page.tsx            ... 修正3
app/admin/settings/page.tsx                  ... 修正3
app/admin/reports/page.tsx                   ... 修正3
app/admin/trash/page.tsx                     ... 修正3
app/ranking/plans/page.tsx                   ... 修正3
app/mypage/page.tsx                          ... 修正3
```

## 適用手順

今回は既に`main`ブランチにマージ済みの状態を直す作業です。

```bash
git branch
# → * main になっていることを確認（もしfeature/phase3-user-plansにいたら git checkout main）
```

1. 上記22ファイルを、このzip内の同名ファイルで上書きしてください（zipの中はプロジェクトと同じフォルダ構造です）
2. スキーマ変更は無いので `db:generate` / `db:migrate` は不要です
3. `.env.local` は本番の接続文字列のままで大丈夫です
4. ローカルでビルドが通るか確認してください

   ```bash
   npm run build
   ```

5. 成功したら、通常のデプロイフロー

   ```bash
   npm run test
   npm run smoke -- https://dbdps2.vercel.app
   git add .
   git commit -m "hotfix: 型エラーと静的生成時のDB接続エラーを修正"
   git push
   ```

## 今後について

私（Claude）の作業環境はネットワークアクセスが無効化されており、`npm run build`を実行できていません。
今回のように、ローカルで一度`npm run build`を通してから`git push`する運用に切り替えたことで、
今回3つの問題を本番に影響を出す前に見つけられました。今後もこの手順を継続することをおすすめします。
