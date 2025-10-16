export const locales = [
  "ja",
  "en",
  "zh-hans",
  "zh-hant",
  "ko",
  "th",
  "fr",
  "es",
  "de",
  "it",
] as const;

export const defaultLocale = locales[0];

export type Locale = (typeof locales)[number];

export function isLocale(input: string): input is Locale {
  return locales.includes(input.toLowerCase() as Locale);
}
