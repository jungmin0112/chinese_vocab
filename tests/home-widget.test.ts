import { describe, expect, it } from "vitest";
import { barValue, cleanHomeStats, DEFAULT_HOME_STATS, statValue, toggleHomeStat } from "@/lib/home-widget";
import { loadSettings } from "@/lib/settings";
import { CardState, DIRECTIONS, EMPTY_NOTE, type CardRecord, type Word } from "@/lib/types";

const now = new Date("2026-12-09T05:00:00Z"); // 한국 14시
const rec = (p: Partial<CardRecord> = {}): CardRecord => ({ card: null, due: null, askedCount: 0, askedDate: null, lastRating: null, note: EMPTY_NOTE, ...p });
const learned = (due: string, asked = 0): CardRecord =>
  rec({
    card: { state: CardState.Review, step: null, stability: 3, difficulty: 5, due: new Date(due), lastReview: new Date("2026-12-01T00:00:00Z") },
    due: new Date(due),
    askedCount: asked,
    askedDate: asked ? "2026-12-09" : null,
  });
function word(id: string, cards: Partial<Record<(typeof DIRECTIONS)[number], CardRecord>>): Word {
  const all = Object.fromEntries(DIRECTIONS.map((d) => [d, cards[d] ?? rec()]));
  return { id, hanzi: id, pinyin: id, meanings: [id], cards: all } as unknown as Word;
}

describe("홈 오늘의 학습 카드", () => {
  const words = [
    word("a", { hanzi_meaning: learned("2026-12-08T00:00:00Z") }), // 복습할 때, 아직 안 품
    word("b", { hanzi_meaning: learned("2026-12-20T00:00:00Z", 1) }), // 오늘 품
    word("c", { hanzi_meaning: learned("2026-12-20T00:00:00Z") }), // 아직 아님
    word("d", {}), // 신규
  ];
  it("오늘 복습 막대: 오늘 푼 카드 / 오늘 푼 + 복습할 때가 된 카드 (신규 제외)", () => {
    expect(barValue("review", words, ["hanzi_meaning"], now)).toEqual({ done: 1, total: 2 });
  });
  it("전체 진도 막대: 배운 카드 / 전체 카드", () => {
    expect(barValue("progress", words, ["hanzi_meaning"], now)).toEqual({ done: 3, total: 4 });
  });
  it("숫자 칸 값", () => {
    const studyDays = [
      { day: "2026-12-09", answered: 10, correct: 7, finished: 1 },
      { day: "2026-12-08", answered: 5, correct: 5, finished: 1 },
    ];
    const ctx = { available: 12, fresh: 5, todayWords: 18, studyDays, now };
    expect(statValue("available", ctx)).toBe("12");
    expect(statValue("correct", ctx)).toBe("7");
    expect(statValue("accuracy", ctx)).toBe("70%");
    expect(statValue("streak", ctx)).toBe("2일");
    expect(statValue("week", ctx)).toBe("12");
    expect(statValue("accuracy", { ...ctx, studyDays: [] })).toBe("-");
  });
  it("숫자 칸은 최대 3개, 고른 순서 유지", () => {
    expect(toggleHomeStat(["available", "correct", "fresh"], "streak")).toEqual(["available", "correct", "fresh"]);
    expect(toggleHomeStat(["available", "correct"], "streak")).toEqual(["available", "correct", "streak"]);
    expect(toggleHomeStat(["available", "correct"], "available")).toEqual(["correct"]);
    expect(cleanHomeStats(["week", "x", "week", "fresh", "today", "streak"])).toEqual(["week", "fresh", "today"]);
    expect(cleanHomeStats("x")).toEqual(DEFAULT_HOME_STATS);
  });
  it("설정: 빈 목록은 그대로, 없으면 기본값", () => {
    const m = new Map<string, string>();
    const store = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
    store.setItem("settings", JSON.stringify({ homeStats: [], homeBar: "보라" }));
    expect(loadSettings(store)).toMatchObject({ homeStats: [], homeBar: "review" });
    store.setItem("settings", JSON.stringify({}));
    expect(loadSettings(store)).toMatchObject({ homeStats: DEFAULT_HOME_STATS });
  });
});
