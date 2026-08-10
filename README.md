# Builds fix 2: add clear (×) button to search input

## 内容

パーク/アドオンの検索欄に、入力をワンクリックで消せる×ボタンを追加しました。

## 適用方法

`app/builds/new/build-form.tsx` を、このzip内の同名ファイルで上書きしてください（1ファイルのみです）。
スキーマ変更は無いので `db:generate` / `db:migrate` は不要です。

```bash
npm run build
npm run test
npm run smoke -- https://dbdps2.vercel.app
git add .
git commit -m "構成投稿フォームの検索欄にクリアボタンを追加"
git push
```

## 動作確認ポイント

- パークやアドオンの検索欄に何か入力すると、右側に×ボタンが出るか確認
- ×ボタンを押すと一瞬で検索欄がクリアされるか確認
