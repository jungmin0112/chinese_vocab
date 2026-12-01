import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "중국어 단어장",
  description: "중국어 단어 암기 (FSRS 복습)",
  // iPhone 홈 화면에 추가했을 때 주소창 없이 앱처럼 연다
  appleWebApp: { capable: true, title: "중국어 단어장", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ffffff",
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
