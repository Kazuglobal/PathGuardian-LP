import {
  Noto_Sans,
  Noto_Sans_JP,
  Noto_Sans_KR,
  Noto_Sans_SC,
  Noto_Sans_TC,
  Noto_Sans_Thai,
} from "next/font/google";

import type { Locale } from "./i18n/settings";

const baseSans = Noto_Sans({
  subsets: ["latin"],
  weight: ["400", "600"],
  display: "swap",
  variable: "--font-sans-base",
});

const sansJP = Noto_Sans_JP({
  subsets: ["latin"],
  weight: ["400", "600"],
  display: "swap",
  variable: "--font-sans-jp",
});

const sansSC = Noto_Sans_SC({
  subsets: ["latin"],
  weight: ["400", "600"],
  display: "swap",
  variable: "--font-sans-sc",
});

const sansTC = Noto_Sans_TC({
  subsets: ["latin"],
  weight: ["400", "600"],
  display: "swap",
  variable: "--font-sans-tc",
});

const sansKR = Noto_Sans_KR({
  subsets: ["latin"],
  weight: ["400", "600"],
  display: "swap",
  variable: "--font-sans-kr",
});

const sansTH = Noto_Sans_Thai({
  subsets: ["latin", "thai"],
  weight: ["400", "600"],
  display: "swap",
  variable: "--font-sans-th",
});

export const fontVariables = [
  baseSans.variable,
  sansJP.variable,
  sansSC.variable,
  sansTC.variable,
  sansKR.variable,
  sansTH.variable,
].join(" ");

export function fontClassNameFor(locale: Locale) {
  switch (locale) {
    case "ja":
      return `${sansJP.className} ${baseSans.className}`;
    case "zh-hans":
      return `${sansSC.className} ${baseSans.className}`;
    case "zh-hant":
      return `${sansTC.className} ${baseSans.className}`;
    case "ko":
      return `${sansKR.className} ${baseSans.className}`;
    case "th":
      return `${sansTH.className} ${baseSans.className}`;
    default:
      return baseSans.className;
  }
}
