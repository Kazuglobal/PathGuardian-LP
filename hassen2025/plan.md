# 陸奥八仙 多言語対応インタラクティブアプリ 開発計画

更新日: 2025-10-15（初版）

---

## 1. プロジェクトビジョンと成功指標
- 陸奥八仙ブランドの世界観を伝える多言語インタラクティブWebアプリを構築し、訪問者の体験価値を最大化する。
- 11言語での商品情報・音声体験・AIアシスタントを統合し、海外ユーザーにも直感的に魅力が伝わるUI/UXを提供する。
- KPI(初期想定): 月間ユニーク訪問者数、音声再生完了率、AI質問利用回数、レコメンド成約率。

## 2. プロダクトスコープ概要
- 商品一覧/詳細/レコメンド/QA/管理画面/分析ダッシュボードを段階的に実装。
- 音声ガイド、AI質問応答、多言語表示、管理者向け商品・統計管理が主要機能。
- ローンチまでに「商品閲覧体験 + 基本AI支援 + 管理者認証」を完成ラインとし、その後音声・分析機能を拡張。

## 3. 技術スタックとアーキテクチャ方針
### 3.1 技術スタック
- フロントエンド: Next.js 14+ (App Router), React 18, TypeScript
- UI: Tailwind CSS（コアユーティリティのみ）、ヘッドレスアプローチ
- 状態管理: React Context + useReducer/useState（必要に応じてmoduleスコープで分離）
- ORM/DB: Prisma ORM + Supabase (PostgreSQL managed)
- 音声/メディア: Web Speech API, Howler.js
- 認証: NextAuth.js v4 (Prisma Adapter) を基盤とし、v5 安定版公開後に PoC → 段階移行
- 可視化: Recharts, SWR
- AI連携: Google Gemini API 2.5 Pro, ElevenLabs(TTS)

### 3.2 アプリケーション構造
- `app/` 配下をセグメント化し、public向け、機能別、admin向けにディレクトリを整理。
  - 例: `app/(public)/`, `app/(marketing)/`, `app/admin/`, `app/api/`
- ルートごとにServer Componentをデフォルトとし、インタラクティブな部分をClient Componentに切り出す。
- `components/` では表示専用/機能別に整理、`hooks/`, `lib/`, `contexts/`, `providers/` 等で責務分離。
- API Routesは `app/api/*/route.ts` に集約し、バリデーション/エラーハンドリング/外部API連携をモジュール化。

### 3.3 状態管理アーキテクチャ
- グローバル: 言語、テーマ、ユーザーセッションなどはContext + useReducerで集中管理。
- 機能別: レコメンドステップ、QA履歴、音声再生状態等は専用Contextまたはカスタムフックで閉じ込める。
- サーバーデータ取得: 初期レンダリングは Server Component + Server Actions/`fetch` で処理し、`cache` と `revalidate` を用途に応じて設定。静的化できない場合のみ `force-cache: false` を選択。
- クライアント相互作用: 双方向 UI やポーリングが必要な領域のみ SWR を採用し、キーを Server Action と揃えて重複フェッチを防止。Server Component とクライアントキャッシュの境界をコロケーションで明記。
- 匿名訪問者識別: 初回アクセスでサーバーが UUID を払い出し、HttpOnly Cookie `visitor_id` に保存。90日でローテーションし、ユーザー削除要求時は即時失効。
- localStorage 等ブラウザ永続ストレージは禁止。訪問者状態は前述の Cookie + DB (visitorId) で永続化し、短期クライアント状態のみメモリ管理。

### 3.4 データモデリング指針 (Prisma)
- コアエンティティ: `Product`, `ProductTranslation`, `VoiceFile`, `Visitor`, `PageView`, `Recommendation`, `Favorite`, `Question`, `ProductAnalytics`, `Admin`
- リレーション:
  - `Product` 1:N `ProductTranslation`, `VoiceFile`, `Favorite`, `Question`, `ProductAnalytics`
  - `Visitor` 1:N `PageView`, `Recommendation`, `Favorite`, `Question`
  - `Favorite` は (`visitorId`, `productId`) のユニーク制約を付与し、匿名訪問者でも重複登録を防止。`Question` も `visitorId` を保持し、任意で `adminId` による回答者紐付けを許可。
- Enum活用: 商品カテゴリ、音声タイプ、質問状態など。主要クエリにインデックスを付与 (`languageCode`+`productId`, `visitorId`+`createdAt` 等)。
- Migrationは `prisma migrate` で管理し、シードデータは開発用にスクリプト化。

## 4. 多言語・音声体験基盤
- i18n: `app/i18n/` に言語コード別JSON (`ja.json`, `en.json` 等) を配置。共通キー形式でセクション管理 (nav, product, recommendation...)。
- フォント: Noto Sans JP/SC/TC/KR/Thai 等をNext.js `next/font` で最適化。言語別にサブセット読み込み。
- 翻訳取得: Server Componentで辞書を取得し、`useTranslation` フックでClient側に提供。Contextで現在言語と切替関数を管理。
- 音声: `components/AudioPlayer` でHowler.jsを統合し、プレイバック制御/アクセシビリティ対応。VoiceQuestionコンポーネントでWeb Speech APIを利用した音声入力を提供。
- Gemini/ElevenLabs連携はAPI Route経由で実装し、フロントは非同期ステートとインメモリ履歴を保持。
- ElevenLabs: `ELEVENLABS_VOICE_ID` をデフォルトに、必要に応じて `ELEVENLABS_VOICE_ID_{LOCALE}` で言語別ボイス（例: EN, ZH_HANS, ZH_HANT, KO, TH, FR, ES, VI）を切り替える。モデル/出力形式は `ELEVENLABS_MODEL_ID` / `ELEVENLABS_OUTPUT_FORMAT` で管理。
- QA（音声/テキスト）: 商品ドキュメントと計画書から抽出した要約を言語別テンプレートで返答し、主要対応言語（日本語・英語・簡体字・繁体字・韓国語・タイ語・フランス語・スペイン語・ドイツ語・イタリア語）をカバーする。

## 5. ローカル開発環境セットアップ
1. 前提ツール: Node.js 20 LTS, pnpm 9系, Supabase（本番: マネージド、開発: Supabase CLI or Hosted インスタンス）、OpenSSL (httpsローカル対応を想定)。
2. リポジトリ初期化:
   ```bash
   pnpm install
   pnpm dlx prisma generate
   ```
3. 環境変数: ルートに用意した `.env.example` をもとに `.env.local` 作成。主要キー:
   - `DATABASE_URL`
   - `NEXTAUTH_SECRET`, `NEXTAUTH_URL`
   - Gemini API/ElevenLabs APIキー
   - 管理者初期認証情報
4. DB準備:
   ```bash
   pnpm dlx prisma migrate dev --name init
   pnpm dlx prisma db seed
   ```
   - 本番環境/CI は `pnpm dlx prisma migrate deploy` を使用し、`prisma/migrations/` の SQL を適用
   - 追加スキーマ検討時は `pnpm dlx prisma migrate diff --from-empty --to-schema-datamodel prisma/schema.prisma --script` で SQL を出力
   - Supabase プロジェクトの PostgreSQL が稼働しており、`DATABASE_URL`（`?sslmode=require` を含む）が到達可能であることを実行前に確認
   - DB 障害や `.env` 未整備のローカル環境でも公開ページが落ちないよう、`lib/server/products.ts` に静的フェイルバックデータを常備。新規商品追加時は docs/products.md と合わせて同期する運用を徹底
5. 開発サーバー:
   ```bash
   pnpm dev
   ```
6. ツールチェーン:
   - ESLint + Prettier + TypeScript strict mode
   - Huskyで `pre-commit` に lint/test を追加予定
   - Storybook導入は任意 (Phase2以降検討)
   - `tsconfig.json` で `@/*` alias を設定済み (Supabase 連携コードや `lib/prisma` の参照に利用)
7. AI補助: Claude Sonnet 4.5をコード生成・レビューに活用。promptテンプレートは本計画書とフェーズ別プロンプトを参照。

## 6. プロンプト運用フロー（Claude Sonnet 4.5）
- 各フェーズで提示されたプロンプトをそのまま転記し、成果物毎に「単一の成果物」「rewrite」「update」を明示して依頼する。
- 20行超の新規実装や全書き換えが必要な場合は「単一の成果物」「rewrite」を徹底。軽微修正は「update」指定。
- 生成物はPR前にローカル検証 (lint/test/build) を実施し、不明点は追加指示プロンプトで確認。
- プロンプト履歴は `/docs/prompts/` に保存する運用を検討 (任意)。

## 7. 開発フェーズロードマップ (要件対応)
| フェーズ | 目的 | 主なアウトプット |
| --- | --- | --- |
| Phase 1 基礎設計・環境構築 | DBスキーマ、i18n基盤、基礎UI指針 | `schema.prisma`、i18nディレクトリ/フック、フォント設定、セットアップチェックリスト |
| Phase 2 コア機能 | 商品一覧・詳細、音声プレイヤー | `app/products/page.tsx`、`app/products/[id]/page.tsx`、`components/AudioPlayer.tsx` |
| Phase 3 AI機能 | レコメンド＆QA体験 | レコメンド調査レポート、`app/recommendation/page.tsx`、`app/api/recommendations/route.ts` |
| Phase 4 音声統合 | 音声質問UI + QA API | `components/VoiceQuestion.tsx`、`app/api/qa/route.ts` |
| Phase 5 管理画面 | 認証・商品管理・分析 | `app/api/auth/[...nextauth]/route.ts`、`middleware.ts`、`app/admin/products/page.tsx`、`app/admin/analytics/page.tsx` |
| デプロイ準備 | Vercel設定 | `vercel.json`、`.env.example`、`README.md` |


- [x] Phase 2: `/[locale]/products` 商品一覧ページ
- [x] Phase 2: `/[locale]/products/[slug]` 商品詳細ページ
- [x] Phase 2: `AudioPlayer` コンポーネント
- [x] Phase 3: `/api/recommendations` レコメンドAPI
- [x] Phase 3: `/[locale]/recommendations` レコメンドページ
- [x] Phase 3: ナビゲーションとi18nの整備

- [x] Phase 4: `components/VoiceQuestion.tsx` 音声質問UI
- [x] Phase 4: `/api/qa` QA API

- [x] Phase 5: NextAuth + Prisma Adapter 設定
- [x] Phase 5: 管理UI(商品/分析) 実装

## 8. 開発ルール & 品質基準
### 8.1 コーディング規約
- TypeScript strictモード前提、型安全なAPIクライアントとバリデーション(Zod)を活用。
- Tailwind CSSはユーティリティクラスのみ。カスタムCSSは `globals.css` 内に限定し、テーマトークン化を検討。
- UIロジックとデータロジックを分離。Server Componentでデータ取得し、Client Componentにpropsで渡す。
- アクセシビリティ: 音声・フォーム・ボタンはARIA属性を付与。キーボード操作、フォーカスリング確認。
- localStorage/sessionStorage禁止。セッションはCookie/NextAuth、状態はContext/Reducerで管理。

### 8.2 テスト/品質保証
- Unit/Integration: Vitest or Jest + Testing Library（導入時期はPhase2後半）。
- E2E: Playwrightを検討 (主要導線と多言語切替)。
- Lint: `pnpm lint`、型チェック `pnpm typecheck`、ビルド `pnpm build` をCIで必須化。
- APIはContract Testを用意し、Gemini/ElevenLabsはモック化。

### 8.3 Gitフロー & レビュー
- ブランチ: `main`(安定) / `develop`(開発) / `feature/{scope}`。
- コミット: Conventional Commits (`feat:`, `fix:`, `chore:` 等)。
- PR: 小さく頻繁に。AI生成コードは必ず人間レビュー。レビューチェックリストに「localStorage禁止」「Tailwind遵守」を追加。
- CI/CD: GitHub Actionsで lint/typecheck/test/build、自動デプロイはVercelに接続。

### 8.4 デザイン/コンテンツ運用
- 高級感と清潔感を意識したホワイトベース + ブランドカラーアクセント。タッチUIを前提にコンポーネントサイズ/タップ領域を調整。
- 仮画像: `docs/products.md` にはダミー画像カード（`https://placehold.co/600x400?text=Product+Image` + 注意文）を暫定配置。公開前にブランド素材へ置換し、保存先と解像度の運用ルール（例: `public/images/products/{slug}.jpg`、600×400px 以上）を整備する。
- 画像/音声アセットはCloud Storage (Vercel Storage/S3等) を検討。ファイルネーミング規約を策定。
- 翻訳プロセス: 原文(ja) → プロ翻訳 or LLM補助 → レビュー → `app/i18n` に反映。

## 9. リスクと対応策
- Gemini/ElevenLabs API制限: リトライポリシーとフォールバックメッセージを実装。APIキーの秘匿とローテーション手順をドキュメント化。
- 多言語品質: 早期に翻訳レビュー体制を構築。UI文字列長差異に対応したレスポンシブ設計とテスト。
- オフライン/ブラウザ制約: Web Speech API未対応ブラウザ向けにテキスト入力フォールバックを明示。
- 管理画面セキュリティ: 強固なパスワードポリシー、ログ監査、ログイン試行制限の実装を優先。
- データ分析負荷: 適切なインデックス、集計テーブルの検討、夜間バッチの設計。
- Supabase運用: サービスプランの接続上限とレイテンシを監視。メンテナンスウィンドウ中は `DATABASE_URL` の再接続ロジックとバックアップ手順で冗長化。
- DBフェイルオーバー: Prisma クエリが失敗した際は `lib/server/products.ts` の静的データと `/audio/fallback-sample.wav` を返して閲覧性を維持。障害ログを監視し、復旧後は本番データと整合確認のうえでフェイルバック内容をアップデートする手順を整備。
- 訪問者IDとプライバシー: Cookie で保持する `visitor_id` の保存期間/削除フローをドキュメント化し、利用者からの削除リクエストに応じられる管理 UI/CLI を提供。

## 10. キックオフチェックリスト
- [x] 役割定義: PM / Tech Lead / AI Prompt担当 / UIデザイナー / QA
- [x] 開発環境構築完了 (Node/DB/ENV)・ベースプロジェクト生成
- [x] Prismaスキーマ草案レビュー
- [x] i18nディレクトリ構造と翻訳フロー合意
- [x] GitHub + CI + Vercel連携設定
- [x] プロンプト運用手順の確認とバックアップ

## 11. Prismaスキーマ草案
```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

enum LanguageCode {
  JA
  EN
  ZH_HANS
  ZH_HANT
  KO
  TH
  FR
  ES
  DE
  IT
}

enum VoiceScenario {
  OVERVIEW
  TASTING
  PAIRING
}

enum QuestionStatus {
  OPEN
  ANSWERED
  DISMISSED
}

enum AdminRole {
  EDITOR
  REVIEWER
  OWNER
}

model Product {
  id             String                @id @default(cuid())
  slug           String                @unique
  sku            String?               @unique
  isPublished    Boolean               @default(false)
  releasedAt     DateTime?
  createdAt      DateTime              @default(now())
  updatedAt      DateTime              @updatedAt
  translations   ProductTranslation[]
  voiceFiles     VoiceFile[]
  favorites      Favorite[]
  questions      Question[]
  analytics      ProductAnalytics[]
}

model ProductTranslation {
  id                   String        @id @default(cuid())
  product              Product       @relation(fields: [productId], references: [id])
  productId            String
  languageCode         LanguageCode
  name                 String
  shortDescription     String
  tastingNotes         Json?
  foodPairings         Json?
  heroImageAlt         String?
  suggestedServingTemp String?
  createdAt            DateTime      @default(now())
  updatedAt            DateTime      @updatedAt

  @@unique([productId, languageCode])
}

model VoiceFile {
  id           String        @id @default(cuid())
  product      Product       @relation(fields: [productId], references: [id])
  productId    String
  languageCode LanguageCode
  scenario     VoiceScenario
  storageKey   String
  durationSec  Int
  transcript   String?
  createdAt    DateTime      @default(now())

  @@unique([productId, languageCode, scenario])
}

model Visitor {
  id               String           @id @default(uuid())
  fingerprint      String?          @unique
  firstSeenAt      DateTime         @default(now())
  lastSeenAt       DateTime         @default(now())
  lastKnownLocale  LanguageCode?
  consentVersion   String?
  userAgentHash    String?
  geoHint          String?
  pageViews        PageView[]
  recommendations  Recommendation[]
  favorites        Favorite[]
  questions        Question[]
}

model PageView {
  id         String    @id @default(cuid())
  visitor    Visitor?  @relation(fields: [visitorId], references: [id], onDelete: SetNull)
  visitorId  String?
  product    Product?  @relation(fields: [productId], references: [id], onDelete: SetNull)
  productId  String?
  path       String
  referrer   String?
  occurredAt DateTime  @default(now())

  @@index([visitorId, occurredAt])
  @@index([productId, occurredAt])
}

model Recommendation {
  id         String   @id @default(cuid())
  visitor    Visitor  @relation(fields: [visitorId], references: [id], onDelete: Cascade)
  visitorId  String
  product    Product  @relation(fields: [productId], references: [id], onDelete: Cascade)
  productId  String
  source     String
  rank       Int
  createdAt  DateTime @default(now())

  @@index([visitorId, createdAt])
  @@index([productId, createdAt])
}

model Favorite {
  id         String   @id @default(cuid())
  visitor    Visitor  @relation(fields: [visitorId], references: [id], onDelete: Cascade)
  visitorId  String
  product    Product  @relation(fields: [productId], references: [id], onDelete: Cascade)
  productId  String
  createdAt  DateTime @default(now())

  @@unique([visitorId, productId])
  @@index([productId, createdAt])
}

model Question {
  id          String         @id @default(cuid())
  visitor     Visitor        @relation(fields: [visitorId], references: [id], onDelete: Cascade)
  visitorId   String
  product     Product?       @relation(fields: [productId], references: [id], onDelete: SetNull)
  productId   String?
  prompt      String
  answer      String?
  status      QuestionStatus @default(OPEN)
  modelUsed   String?
  answeredAt  DateTime?
  createdAt   DateTime       @default(now())
  updatedAt   DateTime       @updatedAt
  admin       Admin?         @relation(fields: [adminId], references: [id], onDelete: SetNull)
  adminId     String?

  @@index([visitorId, createdAt])
  @@index([status])
}

model ProductAnalytics {
  id          String   @id @default(cuid())
  product     Product  @relation(fields: [productId], references: [id], onDelete: Cascade)
  productId   String
  metric      String
  value       Int
  windowStart DateTime
  windowEnd   DateTime
  createdAt   DateTime @default(now())

  @@unique([productId, metric, windowStart, windowEnd])
  @@index([metric, windowEnd])
}

model Admin {
  id           String      @id @default(cuid())
  email        String      @unique
  displayName  String?
  passwordHash String
  role         AdminRole   @default(EDITOR)
  lastLoginAt  DateTime?
  createdAt    DateTime    @default(now())
  updatedAt    DateTime    @updatedAt
  questions    Question[]
}
```

## 12. `visitor_id` Cookie運用手順
- **払い出し**: 初回リクエスト時に Server Action または Route Handler が UUIDv4 を生成し、`Set-Cookie` で `visitor_id=<uuid>; HttpOnly; Secure; SameSite=Lax; Max-Age=7776000` を送出。レスポンスヘッダーに `Visitor-Id-Issued: true` を付けモニタリングしやすくする。
- **読み取り**: サーバー側のみで Cookie を参照し、Prisma `Visitor` を `findUnique`/`upsert`。最終アクセス時刻を `lastSeenAt` に更新し、言語・同意バージョンなどを必要に応じて更新。
- **ローテーション**: 90日経過、またはユーザーの同意状態が変わったタイミングで新しい UUID を再発行し、旧 ID を `Visitor` テーブルで `rotatedAt` (将来の列) と共に保持。分析と GDPR 対応のために `previousVisitorId` を監査ログへ記録。
- **削除要求**: フォームやメールで削除依頼を受けた場合、管理者 UI/CLI から `visitor_id` を入力して `Visitor` 行と従属データ (`Favorite`, `Question`, `Recommendation`, `PageView`) をソフトデリートまたは完全削除。削除処理後は無効化 Cookie (Max-Age=0) を返却。
- **セキュリティ**: Cookie へは HttpOnly + Secure を必須化し、XSS による窃取を防ぐ。`SameSite=Lax` を基本とし、クロスサイトで必要な場合は一時的に `None` を許可し TLS を前提にする。
- **監査**: 重要操作は `AuditLog` (将来テーブル) に記録し、`visitor_id` と管理者アクター、操作種別、タイムスタンプを保存。週次で削除件数をレビューする。

---

本計画書は、フェーズ進行や要件変更に応じて更新していく。変更時は履歴を追跡し、関係者合意の上でアップデートすること。
