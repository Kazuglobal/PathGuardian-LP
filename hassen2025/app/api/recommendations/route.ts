import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { defaultLocale } from "@/app/i18n/settings";
import { normalizeLocale } from "@/lib/locale";
import { getRecommendations } from "@/lib/server/recommendations";

const VISITOR_COOKIE = "visitor_id";

export async function GET(request: Request) {
  const cookieStore = cookies();
  const visitorId = cookieStore.get(VISITOR_COOKIE)?.value;

  const { searchParams } = new URL(request.url);
  const localeParam = searchParams.get("locale") ?? defaultLocale;
  const locale = normalizeLocale(localeParam);

  const items = await getRecommendations(locale, visitorId);

  return NextResponse.json({
    locale,
    visitorId,
    items,
  });
}
