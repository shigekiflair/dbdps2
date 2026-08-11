# Builds fix 4: fix wanakana import (search still not converting)

## 原因の推測

`import { toHiragana } from "wanakana"` という書き方（名前付きimport）が、wanakanaのCommonJS形式と
うまく噛み合わず、実行時に`toHiragana`が`undefined`になっていた可能性が高いです。私のコードには
「変換に失敗したら元の文字列のまま比較する」というフォールバック処理があったため、エラーが画面上には
出ず、静かに「変換されていない状態」で動いていました。

今回は `import * as wanakana from "wanakana"` という、より確実な書き方（名前空間インポート）に
変更しました。あわせて、変換に失敗した場合はブラウザのコンソールにエラーメッセージが出るようにしました
（もしまだ直っていなければ、そのエラーメッセージを見せてもらえれば正確な原因が分かります）。

## 適用方法

`app/builds/new/build-form.tsx` を、このzip内の同名ファイルで上書きしてください（1ファイルのみ）。
`package.json`（wanakanaの依存関係）は前回のfix3で追加済みのはずなので、今回の変更はありません。
`npm install`し直す必要はありません。

```bash
npm run build
npm run test
npm run smoke -- https://dbdps2.vercel.app
git add .
git commit -m "構成投稿フォームの検索: wanakanaのインポート方法を修正"
git push
```

## 動作確認ポイント

1. パークの検索欄で「オーバーチャージ」を対象に、`o`（ローマ字）・`お`（ひらがな）・`オ`（カタカナ）の
   どれで検索しても候補に出てくるか確認してください
2. **もしまだ出てこない場合**：ブラウザで検証ツール（F12キー）を開き、「コンソール」タブを見てください。
   `normalizeForSearch failed, falling back to raw text:` というエラーメッセージが出ていれば、
   その内容をそのまま貼り付けて教えてください。原因を正確に特定できます
