import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { defaultLocale } from "@/app/i18n/settings";
import { normalizeLocale } from "@/lib/locale";
import { askQuestion, listRecentQuestions } from "@/lib/server/questions";

const VISITOR_COOKIE = "visitor_id";

export async function GET(request: Request) {
  const visitorId = cookies().get(VISITOR_COOKIE)?.value;

  if (!visitorId) {
    return NextResponse.json({ items: [] });
  }

  const items = await listRecentQuestions(visitorId);
  return NextResponse.json({ items });
}

export async function POST(request: Request) {
  const visitorId = cookies().get(VISITOR_COOKIE)?.value;

  if (!visitorId) {
    return NextResponse.json({ error: "Visitor not identified" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch (error) {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (typeof body !== "object" || body === null) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const { prompt, productId, locale } = body as {
    prompt?: unknown;
    productId?: unknown;
    locale?: unknown;
  };

  if (typeof prompt !== "string") {
    return NextResponse.json({ error: "Prompt is required" }, { status: 400 });
  }

  const normalisedLocale = normalizeLocale(
    typeof locale === "string" ? locale : defaultLocale,
  );

  try {
    const question = await askQuestion({
      visitorId,
      prompt,
      productId: typeof productId === "string" ? productId : undefined,
      locale: normalisedLocale,
    });

    return NextResponse.json({ question });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to submit question" },
      { status: 500 },
    );
  }
}
