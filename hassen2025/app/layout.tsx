import type { Metadata } from "next";
import "./globals.css";

import { fontVariables } from "./fonts";

const SITE_NAME = "陸奥八仙 多言語体験アプリ";

export const metadata: Metadata = {
  title: SITE_NAME,
  description:
    "陸奥八仙ブランドの世界観を伝える多言語インタラクティブ体験アプリの土台です。",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ja">
      <body className={fontVariables}>{children}</body>
    </html>
  );
}
