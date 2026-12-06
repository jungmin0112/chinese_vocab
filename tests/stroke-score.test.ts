import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { fitTo, resample, scoreCharacter, strokeSimilarity, type Pt } from "@/lib/stroke-score";

const zhong = JSON.parse(readFileSync("public/strokes/4e2d.json", "utf8")).medians as Pt[][];

describe("자유 쓰기 완성도", () => {
  it("다시 찍은 점은 16개이고 양 끝을 지킨다", () => {
    const r = resample([[0, 0], [100, 0], [100, 100]]);
    expect(r).toHaveLength(16);
    expect(r[0]).toEqual([0, 0]);
    expect(r[15][0]).toBeCloseTo(100);
    expect(r[15][1]).toBeCloseTo(100);
  });
  it("본 글자 그대로면 100%", () => {
    expect(scoreCharacter(zhong, zhong)).toBe(100);
  });
  it("조금 흔들리면 높게, 획이 빠지면 그만큼 낮게", () => {
    const shaky = zhong.map((s) => s.map(([x, y], i) => [x + (i % 2 ? 30 : -30), y + 20] as Pt));
    expect(scoreCharacter(shaky, zhong)).toBeGreaterThanOrEqual(90);
    expect(scoreCharacter(zhong.slice(0, 2), zhong)).toBe(50);
  });
  it("남는 획과 엉뚱한 자리는 깎인다", () => {
    const extra: Pt[][] = [...zhong, [[0, 800], [1000, 800]]];
    expect(scoreCharacter(extra, zhong)).toBe(80);
    const far = zhong.map((s) => s.map(([x, y]) => [x + 500, y - 500] as Pt));
    expect(scoreCharacter(far, zhong)).toBe(0);
  });
  it("거꾸로 쓴 획은 조금 깎인다", () => {
    const s = zhong[3];
    expect(strokeSimilarity([...s].reverse(), s)).toBeLessThan(1);
    expect(strokeSimilarity(s, s)).toBe(1);
  });
  it("아무것도 안 쓰면 0%", () => {
    expect(scoreCharacter([], zhong)).toBe(0);
  });
});

describe("부수(부분) 나누기 자료", () => {
  const parts = (hex: string) => JSON.parse(readFileSync(`public/strokes/${hex}.json`, "utf8")).parts as number[];
  it("旗는 方 | 𠂉 | 其, 袍는 衤 | 包", () => {
    expect(parts("65d7")).toEqual([4, 6, 14]);
    expect(parts("888d")).toEqual([5, 10]);
  });
});

describe("퀴즈 칸에 맞추기", () => {
  it("작게 구석에 써도 정답 글자 자리·크기에 맞추면 그대로 100%", () => {
    const small = zhong.map((s) => s.map(([x, y]) => [x * 0.4 + 30, y * 0.4 - 50] as Pt));
    expect(scoreCharacter(small, zhong)).toBeLessThan(50);
    expect(scoreCharacter(fitTo(small, zhong), zhong)).toBe(100);
  });
});

describe("손글씨 기준 설정", () => {
  it("범위 밖 값은 잘라 내고 기본은 퀴즈 60%, 쓰기 연습 40%", async () => {
    const { loadSettings } = await import("@/lib/settings");
    const m = new Map<string, string>([["settings", JSON.stringify({ quizWritePass: 150, practicePartPass: 3 })]]);
    const store = { getItem: (k: string) => m.get(k) ?? null, setItem: () => {} };
    expect(loadSettings(store)).toMatchObject({ quizWritePass: 90, practicePartPass: 20 });
    m.clear();
    expect(loadSettings(store)).toMatchObject({ quizWritePass: 60, practicePartPass: 40 });
  });
});
