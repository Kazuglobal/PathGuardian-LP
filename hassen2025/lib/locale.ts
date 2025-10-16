import { defaultLocale, isLocale, type Locale } from "@/app/i18n/settings";

export function normalizeLocale(maybeLocale: string): Locale {
  const candidate = maybeLocale.toLowerCase();
  return isLocale(candidate) ? candidate : defaultLocale;
}
