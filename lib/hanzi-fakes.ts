/**
 * 가짜 간화자 보기 (설계문서 18절). 글자 하나를 비슷하게 생긴 글자로 바꾼다. 예: 跑 → 抱, 学校 → 学较.
 * 비슷한 글자 표는 lib/hanzi-lookalikes.ts (읽기가 같은 글자는 표에서 이미 뺐다).
 */
import { HANZI_LOOKALIKES } from "./hanzi-lookalikes";

/**
 * 글자 하나만 바꾼 가짜 간화자를 count개까지 낸다. 정답과 exclude에 든 것은 내지 않는다.
 * 표에 없는 글자(문장 부호, ~ 등)는 건드리지 않는다.
 */
export function hanziVariants(hanzi: string, count: number, rng: () => number = Math.random, exclude: Iterable<string> = []): string[] {
  if (count <= 0) return [];
  const chars = [...hanzi];
  const all: string[] = [];
  chars.forEach((ch, i) => {
    for (const alt of HANZI_LOOKALIKES[ch] ?? "") {
      all.push(chars.map((c, j) => (j === i ? alt : c)).join(""));
    }
  });
  const skip = new Set([hanzi, ...exclude]);
  const pool = [...new Set(all)].filter((v) => !skip.has(v));
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}
