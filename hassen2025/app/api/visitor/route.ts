import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";

const VISITOR_COOKIE = "visitor_id";
const NINETY_DAYS_IN_SECONDS = 60 * 60 * 24 * 90;

export async function GET() {
  const cookieStore = cookies();
  const existingVisitorId = cookieStore.get(VISITOR_COOKIE)?.value;
  let visitorId = existingVisitorId;

  const isNewVisitor = !visitorId;

  if (isNewVisitor) {
    visitorId = crypto.randomUUID();

    cookieStore.set({
      name: VISITOR_COOKIE,
      value: visitorId,
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      maxAge: NINETY_DAYS_IN_SECONDS,
      path: "/",
    });
  }

  if (!visitorId) {
    throw new Error("Failed to resolve visitor id");
  }

  await prisma.visitor.upsert({
    where: { id: visitorId },
    update: { lastSeenAt: new Date() },
    create: { id: visitorId },
  });

  const response = NextResponse.json({ visitorId });
  response.headers.set("Visitor-Id-Issued", isNewVisitor.toString());
  return response;
}
