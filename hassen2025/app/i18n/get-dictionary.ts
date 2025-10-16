import "server-only";

import { defaultLocale, isLocale, type Locale } from "./settings";

type Dictionary = typeof import("./ja.json");

const dictionaries: Record<Locale, () => Promise<Dictionary>> = {
  "ja": () => import("./ja.json").then((module) => module.default),
  "en": () => import("./en.json").then((module) => module.default),
  "zh-hans": () => import("./zh-hans.json").then((module) => module.default),
  "zh-hant": () => import("./zh-hant.json").then((module) => module.default),
  "ko": () => import("./ko.json").then((module) => module.default),
  "th": () => import("./th.json").then((module) => module.default),
  "fr": () => import("./fr.json").then((module) => module.default),
  "es": () => import("./es.json").then((module) => module.default),
  "de": () => import("./de.json").then((module) => module.default),
  "it": () => import("./it.json").then((module) => module.default),
};

export async function getDictionary(locale: string) {
  const normalisedLocale = locale.toLowerCase();

  if (isLocale(normalisedLocale)) {
    return dictionaries[normalisedLocale]();
  }

  return dictionaries[defaultLocale]();
}
