/**
 * 지우개 (12/9 정민): 쓰기 칸 아래 연필·지우개 아이콘으로 바꾸고, 지우개는 닿은 획을 통째로 지운다.
 * 획은 점 배열. 지우개 끝이 획의 선분에서 radius 안에 들어오면 그 획을 지운다.
 */
export type Pt = [number, number];

function distToSegment(p: Pt, a: Pt, b: Pt): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = dx * dx + dy * dy;
  const t = len === 0 ? 0 : Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len));
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}

/** 점 p가 닿은 획 번호들 */
export function hitStrokes(strokes: Pt[][], p: Pt, radius: number): number[] {
  const hits: number[] = [];
  strokes.forEach((s, i) => {
    if (s.length === 1 ? Math.hypot(p[0] - s[0][0], p[1] - s[0][1]) <= radius : s.some((q, k) => k > 0 && distToSegment(p, s[k - 1], q) <= radius)) {
      hits.push(i);
    }
  });
  return hits;
}

/** 지우개 반지름: 칸 크기에 맞춰 (손가락으로도 잘 닿게) */
export const eraserRadius = (size: number) => Math.max(10, size / 14);

export type PenTool = "pen" | "eraser";
