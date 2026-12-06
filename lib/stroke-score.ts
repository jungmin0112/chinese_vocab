/**
 * 자유 쓰기 완성도 (12/6 정민: 쓰기 연습·겹쳐 쓰기는 자유롭게 쓰고, 끝난 뒤 완성도만 퍼센트로).
 * 좌표는 Make Me a Hanzi 자료와 같은 1024 칸(x 0~1024, y -124~900, 위가 +).
 *
 * 1. 사용자 획과 본 글자 획을 각각 16점으로 고르게 다시 찍는다.
 * 2. 두 획의 같은 순번 점끼리 평균 거리를 잰다(거꾸로 쓴 획은 조금 깎는다).
 *    평균 60 이하면 그 획은 만점, 300 이상이면 0점, 그 사이는 비례.
 * 3. 가장 닮은 짝부터 하나씩 묶고(획 순서는 따지지 않음), 점수 합을 (본 획 수, 쓴 획 수 중 큰 쪽)으로 나눈다.
 *    빠진 획과 남는 획 모두 깎인다.
 */
export type Pt = [number, number];

const N = 16;
const FULL = 60;
const ZERO = 300;
const REVERSED = 60;

export function resample(pts: Pt[], n = N): Pt[] {
  if (pts.length === 0) return [];
  if (pts.length === 1) return Array.from({ length: n }, () => pts[0]);
  const seg: number[] = [];
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    seg.push(d);
    total += d;
  }
  if (total === 0) return Array.from({ length: n }, () => pts[0]);
  const out: Pt[] = [];
  let i = 0;
  let walked = 0;
  for (let k = 0; k < n; k++) {
    const target = (total * k) / (n - 1);
    while (i < seg.length - 1 && walked + seg[i] < target) walked += seg[i++];
    const t = seg[i] === 0 ? 0 : Math.min(1, (target - walked) / seg[i]);
    const a = pts[i];
    const b = pts[i + 1];
    out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
  }
  return out;
}

function meanDist(a: Pt[], b: Pt[]): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += Math.hypot(a[i][0] - b[i][0], a[i][1] - b[i][1]);
  return s / a.length;
}

/** 획 하나의 닮은 정도 0~1 */
export function strokeSimilarity(user: Pt[], ref: Pt[]): number {
  const u = resample(user);
  const r = resample(ref);
  if (u.length === 0 || r.length === 0) return 0;
  const d = Math.min(meanDist(u, r), meanDist([...u].reverse(), r) + REVERSED);
  return Math.max(0, Math.min(1, 1 - (d - FULL) / (ZERO - FULL)));
}

/** 글자 하나의 완성도 0~100 */
export function scoreCharacter(user: Pt[][], ref: Pt[][]): number {
  const us = user.filter((s) => s.length > 0);
  if (us.length === 0 || ref.length === 0) return 0;
  const pairs: [number, number, number][] = [];
  us.forEach((u, i) => ref.forEach((r, j) => pairs.push([strokeSimilarity(u, r), i, j])));
  pairs.sort((a, b) => b[0] - a[0]);
  const usedU = new Set<number>();
  const usedR = new Set<number>();
  let sum = 0;
  for (const [sim, i, j] of pairs) {
    if (usedU.has(i) || usedR.has(j)) continue;
    usedU.add(i);
    usedR.add(j);
    sum += sim;
  }
  return Math.round((100 * sum) / Math.max(us.length, ref.length));
}
