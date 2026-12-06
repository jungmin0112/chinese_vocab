/**
 * 진동 (설계문서 17절). 설정에서 끄면 울리지 않는다. 진동을 못 하는 기기·브라우저(아이폰 등)는 조용히 넘어간다.
 */
import { loadSettings } from "./settings";

export const HAPTIC = {
  correct: 15, // 짧게 한 번
  wrong: [30, 60, 30], // 짧게 두 번 (넘기기 포함)
  remove: 15, // 오답노트에서 뺄 때
} as const;

export function vibrate(pattern: number | readonly number[]): void {
  try {
    if (!loadSettings().haptics) return;
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") navigator.vibrate(pattern as number | number[]);
  } catch {
    // 무시
  }
}
