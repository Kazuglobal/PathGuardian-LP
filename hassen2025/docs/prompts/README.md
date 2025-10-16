# プロンプト運用ガイド

## 基本方針
- 各フェーズで策定したプロンプトをこのディレクトリに格納し、ファイル名で機能と目的を明示する（例: `phase1_onboarding_claude.md`）。
- 生成 AI からの出力は必ずローカルで lint / typecheck / spot review を実施し、PR に記録する。
- 大量生成が必要な場合はバッチ用テンプレートを用意し、GitHub Issue で実行ログを残す。

## テンプレート管理
1. テンプレート作成者が `docs/prompts` に Markdown で追加。
2. Tech Lead と AI prompt 担当がレビュー。
3. マージ後に `/docs/prompts/history.md`（後日作成予定）へ更新履歴を追記。

## バックアップ
- 週次で `docs/prompts` をエクスポートし、社内のナレッジベースに保管。
- バージョン差分は Git 履歴で追跡し、重要な変更は PM へ共有する。
