export const locales = [
  "en",
  "ja",
  "zh-hans",
  "zh-hant",
  "ko",
  "th",
  "fr",
  "es",
  "de",
  "it",
] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "en";

export function isLocale(input: string): input is Locale {
  return locales.includes(input.toLowerCase() as Locale);
}
