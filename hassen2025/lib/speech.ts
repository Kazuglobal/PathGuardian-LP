const speechLocaleMap: Record<string, string> = {
  ja: "ja-JP",
  en: "en-US",
  "zh-hans": "zh-CN",
  "zh-hant": "zh-TW",
  ko: "ko-KR",
  th: "th-TH",
  fr: "fr-FR",
  es: "es-ES",
  de: "de-DE",
  it: "it-IT",
};

export function speechRecognitionLocale(locale: string) {
  return speechLocaleMap[locale.toLowerCase()] ?? "en-US";
}

export function speechSynthesisLocale(locale: string) {
  return speechRecognitionLocale(locale);
}
