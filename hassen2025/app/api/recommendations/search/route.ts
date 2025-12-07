import { NextResponse } from "next/server";

import { defaultLocale } from "@/app/i18n/settings";
import { normalizeLocale } from "@/lib/locale";
import { searchProducts } from "@/lib/server/products";

type SearchPayload = {
  query?: unknown;
  locale?: unknown;
  limit?: unknown;
};

export async function POST(request: Request) {
  let payload: SearchPayload;
  try {
    payload = (await request.json()) as SearchPayload;
  } catch (error) {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (typeof payload !== "object" || payload === null) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const { query, locale, limit } = payload;
  if (typeof query !== "string" || !query.trim()) {
    return NextResponse.json({ error: "Query is required" }, { status: 400 });
  }

  const normalizedLocale = normalizeLocale(
    typeof locale === "string" ? locale : defaultLocale,
  );

  const maxResults =
    typeof limit === "number" && Number.isFinite(limit) && limit > 0
      ? Math.min(Math.floor(limit), 10)
      : 6;

  try {
    const results = await searchProducts(normalizedLocale, query, maxResults);
    return NextResponse.json({ items: results });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to search products",
      },
      { status: 500 },
    );
  }
}
