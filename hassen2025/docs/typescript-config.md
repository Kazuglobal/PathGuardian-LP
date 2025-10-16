# TypeScript/Next.js 設定メモ

- ルート `tsconfig.json` では `baseUrl` を `.` に設定し、`@/*` を任意のファイルへ解決できるようにしている。
- Next.js の App Router からは下記のように `@/lib/prisma` などをインポート可能。

```ts
import { prisma } from "@/lib/prisma";
```

- 既存の `app/api/visitor/route.ts` はこの alias を利用しており、Next.js プロジェクトへ統合する際は `next.config.js` で `experimental.turbo.resolveAlias` などを追加する必要はない。
- VS Code でパス補完が効かない場合はワークスペースの TypeScript を最新に更新し、`tsconfig.json` を開き直す。
