import type { Metadata } from "next";
import { Providers } from "@/providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "KExport – AI 수출 콘텐츠 플랫폼",
  description:
    "한국 제품의 해외 수출을 위한 AI 기반 상세페이지·SNS 콘텐츠 자동 생성 플랫폼",
  keywords: ["수출", "AI", "상세페이지", "SNS", "마케팅", "한국"],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko" className="dark" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
      </head>
      <body className="min-h-screen bg-surface-0">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
