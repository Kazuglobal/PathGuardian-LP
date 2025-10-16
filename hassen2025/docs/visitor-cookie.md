# `visitor_id` Cookie 運用ガイド

訪問者を匿名で追跡するための `visitor_id` Cookie の取り扱い手順と実装上のポイントをまとめる。Next.js (App Router) + Prisma 構成を想定。

---

## 1. 発行 (Issue)
- 初回リクエストで `cookies().get('visitor_id')` が空の場合、Server Action または Route Handler で `crypto.randomUUID()` を発行。
- `cookies().set()` もしくは `NextResponse` の `cookies` API を用い、以下の属性で送出する。
  - `HttpOnly`, `Secure`, `SameSite=Lax`, `Max-Age=7776000` (90日)
  - `Path=/`、必要に応じて `Domain` を設定
- 監視しやすくするため、レスポンスヘッダー `Visitor-Id-Issued: true` を付与し、ログに書き出す。

## 2. 参照 (Read)
- すべてサーバーサイドで読み出し、Prisma で `Visitor` 行を `upsert`。
- 更新時に `lastSeenAt` を `now()` で上書きし、ユーザーのロケールや同意バージョンを付随情報として更新する。
- Server Component からは Server Action/Route Handler 経由で `visitor_id` を扱い、Client Component へは直接渡さない。

## 3. ローテーション (Rotate)
- 90日経過、もしくはプライバシーポリシー/同意が更新されたタイミングで再発行する。
- 新しい UUID を発行して Cookie を再設定、旧 ID は `Visitor` テーブルの `previousVisitorId` (将来追加予定) や監査ログで保持。
- ローテーション時は `Visitor` レコードの `lastSeenAt` と合わせて `rotatedAt` を更新する運用を想定。

## 4. 削除要求への対応 (Erase)
- 利用者から削除依頼があった場合、管理 UI または CLI で `visitor_id` を入力し、以下を実行する。
  1. `Visitor` 行の取得 (`findUnique` by `id`)
  2. 関連レコード (`Favorite`, `Recommendation`, `Question`, `PageView`) を `transaction` で削除または `softDelete` フラグ更新
  3. `Visitor` 本体を削除
  4. 念のため `AuditLog` に操作履歴を記録
  5. レスポンスで `Max-Age=0` の Cookie を返し、ブラウザ側の値を即時失効させる

## 5. セキュリティとモニタリング
- XSS に備え `HttpOnly` は必須、`Secure` により HTTPS 以外で送受信されないようにする。
- クロスサイトで必要な場合のみ `SameSite=None` を許可し、TLS を前提とする。
- 発行/削除イベントはアプリケーションログに `visitor_id` のハッシュ値とともに記録し、個人特定を避けつつ追跡可能にする。
- 週次で削除件数とエラーをレポートし、運用上のボトルネックがないか確認する。

## 6. 実装スニペット例 (概略)
```ts
// app/api/visitor/route.ts
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const cookieStore = cookies();
  let visitorId = cookieStore.get("visitor_id")?.value;

  if (!visitorId) {
    visitorId = crypto.randomUUID();
    cookieStore.set({
      name: "visitor_id",
      value: visitorId,
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 90,
      path: "/",
    });
  }

  await prisma.visitor.upsert({
    where: { id: visitorId },
    update: { lastSeenAt: new Date() },
    create: { id: visitorId },
  });

  return NextResponse.json({ visitorId });
}
```

---

運用ルールが変更された場合は、本ドキュメントと `plan.md` の該当セクションを同時に更新すること。
