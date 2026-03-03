import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: "OTODEN Portfolio Rebuild",
  description: "Mirrored portfolio experience"
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
