/**
 * 화면 모드 적용 (설계문서 17절). html에 data-theme="light"|"dark"를 붙이고 상태 표시줄 색을 맞춘다.
 * 다크 색은 globals.css의 [data-theme="dark"]에 있다.
 */
import type { Theme } from "./settings";

export const STATUS_BAR = { light: "#ffffff", dark: "#121212" } as const;

export function resolveTheme(theme: Theme, systemDark: boolean): "light" | "dark" {
  return theme === "system" ? (systemDark ? "dark" : "light") : theme;
}

export function applyTheme(theme: Theme): void {
  if (typeof document === "undefined") return;
  const systemDark = window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;
  const mode = resolveTheme(theme, systemDark);
  document.documentElement.dataset.theme = mode;
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute("content", STATUS_BAR[mode]));
}

/**
 * 첫 화면을 그리기 전에 실행할 스크립트 (layout의 <head>). 다크로 열 때 흰 화면이 번쩍이지 않게 한다.
 * React보다 먼저 돌아서 모듈을 쓸 수 없으므로 같은 규칙을 글자로 둔다.
 */
export const THEME_BOOT_SCRIPT = `(function(){try{var s=JSON.parse(localStorage.getItem("settings")||"{}");var t=s.theme;var d=t==="dark"||(t==="system"&&window.matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.dataset.theme=d?"dark":"light";var c=d?"${STATUS_BAR.dark}":"${STATUS_BAR.light}";var f=function(){document.querySelectorAll('meta[name="theme-color"]').forEach(function(e){e.setAttribute("content",c);});};f();document.addEventListener("DOMContentLoaded",f);}catch(_){}})();`;
