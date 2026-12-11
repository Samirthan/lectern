import type { Metadata } from "next";
import "@fontsource-variable/lexend";
import "@fontsource/noto-sans-sinhala/400.css";
import "@fontsource/noto-sans-sinhala/700.css";
import "@fontsource/noto-sans-tamil/400.css";
import "@fontsource/noto-sans-tamil/700.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Lectern - AI study companion",
  description: "Upload a lecture, learn it in your own language, at your own pace.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
