import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { defaultLocale } from "@/app/i18n/settings";
import { normalizeLocale } from "@/lib/locale";
import { prisma } from "@/lib/prisma";
import { askQuestion, listRecentQuestions } from "@/lib/server/questions";
import { generateSpeechFromText } from "@/lib/server/tts";

const VISITOR_COOKIE = "visitor_id";
const NINETY_DAYS_IN_SECONDS = 60 * 60 * 24 * 90;

export async function GET(request: Request) {
  const visitorId = cookies().get(VISITOR_COOKIE)?.value;

  if (!visitorId) {
    return NextResponse.json({ items: [] });
  }

  const items = await listRecentQuestions(visitorId);
  return NextResponse.json({ items });
}

export async function POST(request: Request) {
  const cookieStore = cookies();
  let visitorId = cookieStore.get(VISITOR_COOKIE)?.value ?? null;
  let isNewVisitor = false;
  let response: NextResponse | null = null;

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

  // Force English for both text and voice to reduce ElevenLabs credit usage
  const englishLocale = 'en';

  if (!visitorId) {
    visitorId = crypto.randomUUID();
    isNewVisitor = true;
  }

  await prisma.visitor.upsert({
    where: { id: visitorId },
    update: { lastSeenAt: new Date() },
    create: { id: visitorId },
  });

  try {
    const { question, recommendations } = await askQuestion({
      visitorId,
      prompt,
      productId: typeof productId === "string" ? productId : undefined,
      locale: englishLocale,
    });

    // Generate English voice
    const speech =
      question.answer && question.answer.trim().length > 0
        ? await generateSpeechFromText({
            text: question.answer,
            locale: englishLocale,
          })
        : { src: null, mimeType: null };

    response = NextResponse.json({
      question,
      audio: speech.src ? speech : null,
      recommendations,
    });
  } catch (error) {
    response = NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to submit question" },
      { status: 500 },
    );
  }

  if (isNewVisitor && visitorId) {
    response.cookies.set({
      name: VISITOR_COOKIE,
      value: visitorId,
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      maxAge: NINETY_DAYS_IN_SECONDS,
      path: "/",
    });
  }

  return response;
}
