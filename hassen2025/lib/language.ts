import { LanguageCode } from "@prisma/client";

import type { Locale } from "@/app/i18n/settings";

const localeToLanguageCode: Record<Locale, LanguageCode> = {
  ja: LanguageCode.JA,
  en: LanguageCode.EN,
  "zh-hans": LanguageCode.ZH_HANS,
  "zh-hant": LanguageCode.ZH_HANT,
  ko: LanguageCode.KO,
  th: LanguageCode.TH,
  fr: LanguageCode.FR,
  es: LanguageCode.ES,
  de: LanguageCode.DE,
  it: LanguageCode.IT,
};

export const FALLBACK_LANGUAGE = LanguageCode.JA;

export function toLanguageCode(locale: Locale): LanguageCode {
  return localeToLanguageCode[locale];
}

export function preferredLanguages(locale: Locale): LanguageCode[] {
  const primary = toLanguageCode(locale);
  if (primary === FALLBACK_LANGUAGE) {
    return [primary];
  }

  return [primary, FALLBACK_LANGUAGE];
}
