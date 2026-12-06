"use client";

import { useEffect } from "react";
import { loadSettings } from "@/lib/settings";
import { applyTheme } from "@/lib/theme";

/**
 * 화면이 뜬 뒤 한 번 더 모드를 맞추고(상태 표시줄 meta가 나중에 붙는 경우 대비),
 * "기기 설정 따르기"일 때 기기의 다크 모드가 바뀌면 바로 따라간다.
 */
export default function ThemeWatcher() {
  useEffect(() => {
    applyTheme(loadSettings().theme);
    const mq = window.matchMedia?.("(prefers-color-scheme: dark)");
    if (!mq) return;
    const onChange = () => {
      const { theme } = loadSettings();
      if (theme === "system") applyTheme(theme);
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return null;
}
