/**
 * 진동 (설계문서 17절). 설정에서 끄면 울리지 않는다. 진동을 못 하는 기기·브라우저(아이폰 등)는 조용히 넘어간다.
 */
import { loadSettings } from "./settings";

// 갤럭시에서 15~30ms는 거의 느껴지지 않아(12/6 정민) 늘렸다
export const HAPTIC = {
  correct: 50, // 한 번
  wrong: [80, 70, 80], // 두 번 (넘기기 포함)
  remove: 40, // 오답노트에서 뺄 때
} as const;

/** 이 브라우저가 진동을 지원하는지 (아이폰 사파리 등은 지원하지 않음) */
export function canVibrate(): boolean {
  return typeof navigator !== "undefined" && typeof navigator.vibrate === "function";
}

export function vibrate(pattern: number | readonly number[]): void {
  try {
    if (!loadSettings().haptics) return;
    if (canVibrate()) navigator.vibrate(pattern as number | number[]);
  } catch {
    // 무시
  }
}
