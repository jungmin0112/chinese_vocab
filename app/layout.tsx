import type { Metadata, Viewport } from "next";
import "./globals.css";
import ThemeWatcher from "@/components/theme-watcher";
import { STATUS_BAR, THEME_BOOT_SCRIPT } from "@/lib/theme";

export const metadata: Metadata = {
  title: "중국어 단어장",
  description: "중국어 단어 암기 (FSRS 복습)",
  // iPhone 홈 화면에 추가했을 때 주소창 없이 앱처럼 연다
  appleWebApp: { capable: true, title: "중국어 단어장", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" data-theme="light" suppressHydrationWarning>
      <head>
        {/* 상태 표시줄: 라이트는 흰색, 다크는 검정 (12/6 정민). 바로 아래 스크립트가 설정에 맞춰 바꾼다.
            Next의 viewport.themeColor는 나중에 따로 붙어 덮어쓰므로 쓰지 않는다. */}
        <meta name="theme-color" content={STATUS_BAR.light} />
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
        {/* 게임형 디자인의 제목·버튼 글꼴 (Jua, 둥근 한글) */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link href="https://fonts.googleapis.com/css2?family=Jua&display=swap" rel="stylesheet" />
      </head>
      <body>
        <ThemeWatcher />
        {children}
      </body>
    </html>
  );
}
