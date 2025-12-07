# ElevenLabs 音声回答機能のセットアップガイド

このドキュメントでは、音声回答機能を有効にするための手順を説明します。

## 前提条件

- ElevenLabsアカウント（無料プランで開始可能）
- Next.js開発サーバーへのアクセス

## セットアップ手順

### 1. ElevenLabsアカウントの作成

1. [ElevenLabs](https://elevenlabs.io/)にアクセス
2. アカウントを作成（Googleアカウントなどで簡単登録可能）
3. 無料プランでも月10,000文字まで利用可能

### 2. APIキーの取得

1. [ElevenLabs Settings > API Keys](https://elevenlabs.io/app/settings/api-keys)にアクセス
2. 「Create API Key」をクリック
3. APIキーをコピー（後で使用します）

### 3. 音声IDの取得

1. [ElevenLabs Voice Library](https://elevenlabs.io/app/voice-library)にアクセス
2. 使用したい音声を選択
   - 日本語の場合：「Multilingual」タグのある音声を推奨
   - 英語の場合：好みの音声を選択
3. 音声の詳細ページでVoice IDをコピー（例：`21m00Tcm4TlvDq8ikWAM`）

**ヒント：** 複数の言語をサポートする場合は、言語ごとに適した音声を選んで、ロケール別の音声IDを設定できます。

### 4. 環境変数の設定

プロジェクトルートの `.env.local` ファイルを編集します：

```bash
# 必須項目
ELEVENLABS_API_KEY=sk_xxxxxxxxxxxxxxxxxxxxxxxxxxxxx
ELEVENLABS_VOICE_ID=21m00Tcm4TlvDq8ikWAM

# オプション：特定の言語用の音声
ELEVENLABS_VOICE_ID_JA=your_japanese_voice_id
ELEVENLABS_VOICE_ID_EN=your_english_voice_id
```

**重要：** `your_actual_api_key_here` と `your_actual_voice_id_here` を実際の値に置き換えてください。

### 5. 開発サーバーの再起動

環境変数を反映させるため、開発サーバーを再起動します：

```bash
# サーバーを停止（Ctrl+C）
# サーバーを再起動
npm run dev
```

### 6. 動作確認

1. ブラウザでアプリケーションを開く
2. 質問フォームに質問を入力して送信
3. 回答が表示されることを確認
4. **音声プレーヤー**（`<audio>` controls）が表示されることを確認
5. 再生ボタンをクリックして音声が再生されることを確認

### トラブルシューティング

#### 音声が生成されない場合

1. **サーバーログを確認**
   ```
   [tts] ELEVENLABS_API_KEY is not set
   [tts] ELEVENLABS_VOICE_ID is not set for locale: ja
   ```
   このようなメッセージが表示される場合、環境変数が正しく設定されていません。

2. **環境変数ファイルの確認**
   - `.env.local` ファイルがプロジェクトルート（`package.json`と同じディレクトリ）にあるか確認
   - ファイル名が正しいか確認（`.env.local`、`.env` ではありません）
   - APIキーとVoice IDが正しく設定されているか確認

3. **開発サーバーの再起動**
   - 環境変数を変更した後は、必ずサーバーを再起動してください

4. **APIキーの確認**
   - ElevenLabsダッシュボードでAPIキーが有効か確認
   - 無料プランの月間制限を超えていないか確認

#### 音声プレーヤーは表示されるが再生できない場合

1. **ブラウザコンソールを確認**
   - F12キーでデベロッパーツールを開く
   - Consoleタブでエラーメッセージを確認

2. **ブラウザの自動再生ポリシー**
   - 一部のブラウザでは自動再生がブロックされます
   - 手動で再生ボタンをクリックして確認

3. **音声形式の確認**
   - デフォルトではMP3形式（`mp3_44100_128`）を使用
   - 互換性の問題がある場合は `.env.local` で別の形式を試してください：
     ```
     ELEVENLABS_OUTPUT_FORMAT=pcm_24000
     ```

## ロケール別音声の設定（オプション）

各言語に最適な音声を使用したい場合：

```bash
# 日本語
ELEVENLABS_VOICE_ID_JA=21m00Tcm4TlvDq8ikWAM

# 英語
ELEVENLABS_VOICE_ID_EN=EXAVITQu4vr4xnSDxMaL

# 中国語（簡体字）
ELEVENLABS_VOICE_ID_ZH_HANS=pNInz6obpgDQGcFmaJgB

# 中国語（繁体字）
ELEVENLABS_VOICE_ID_ZH_HANT=pNInz6obpgDQGcFmaJgB

# 韓国語
ELEVENLABS_VOICE_ID_KO=onwK4e9ZLuTAKqWW03F9

# その他の言語
ELEVENLABS_VOICE_ID_TH=your_thai_voice_id
ELEVENLABS_VOICE_ID_FR=your_french_voice_id
ELEVENLABS_VOICE_ID_ES=your_spanish_voice_id
ELEVENLABS_VOICE_ID_DE=your_german_voice_id
ELEVENLABS_VOICE_ID_IT=your_italian_voice_id
```

## 参考リンク

- [ElevenLabs公式ドキュメント](https://docs.elevenlabs.io/)
- [ElevenLabs API Reference](https://docs.elevenlabs.io/api-reference/text-to-speech)
- [ElevenLabs Voice Library](https://elevenlabs.io/app/voice-library)
- [ElevenLabs Pricing](https://elevenlabs.io/pricing)

## コスト管理

無料プランでは月10,000文字まで利用可能です。より多くの文字が必要な場合は、有料プランへのアップグレードを検討してください。

### 使用量の確認方法

1. [ElevenLabs Usage](https://elevenlabs.io/app/usage)にアクセス
2. 今月の使用文字数を確認
3. 制限に近づいている場合は通知が表示されます


