# i18n ディレクトリ構造と翻訳フロー

## ディレクトリ構成

```
app/
└─ i18n/
   ├─ settings.ts        // 対応ロケール・デフォルトロケール定義
   ├─ get-dictionary.ts  // JSON ロードとフォールバック処理
   ├─ ja.json            // 日本語辞書
   ├─ en.json            // 英語辞書
   └─ ...                // 他言語辞書（zh-hans / zh-hant / ko / th / fr / es / de / it）
```

## 翻訳フロー

1. 原文（日本語）を `ja.json` に追加。
2. `docs/products.md` や関連仕様を参照しながら、AI + ネイティブレビューで各言語 JSON を更新。
3. Pull Request では以下をチェック:
   - 文字列キーの統一 (`common.*`, `home.*` 等セクション別)
   - 言語ごとの文体・長さによる UI 崩れがないか
   - `npm run lint` / `npm run typecheck` が通過していること
4. マージ後に各言語の公開時刻を記録（将来的に `ProductTranslation` と紐づけ）。

> 補足: 追加言語が発生した場合は `app/i18n/settings.ts` の `locales` に追加し、辞書 JSON と翻訳担当者をアサインする。
