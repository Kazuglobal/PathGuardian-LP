"use server";

import { revalidatePath } from "next/cache";

import { locales } from "@/app/i18n/settings";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const MANAGE_ROLES = new Set(["OWNER", "EDITOR"]);

export async function toggleProductPublish(formData: FormData) {
  const session = await auth();
  if (!session?.user || !session.user.role || !MANAGE_ROLES.has(session.user.role)) {
    throw new Error("Unauthorized");
  }

  const productId = formData.get("productId");
  const publishValue = formData.get("publish");

  if (typeof productId !== "string" || typeof publishValue !== "string") {
    throw new Error("Invalid form submission");
  }

  const isPublished = publishValue === "true";

  await prisma.product.update({
    where: { id: productId },
    data: { isPublished },
  });

  revalidatePath("/admin/products");
  for (const locale of locales) {
    revalidatePath(`/${locale}/products`);
    revalidatePath(`/${locale}/recommendations`);
  }
}
