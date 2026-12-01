import { describe, expect, it } from "vitest";
import { directionsOfSlots, loadQuizSlots, placeSide, saveDirectionChoice, saveQuizSlots, type KeyValueStore } from "@/lib/session-store";
import { DIRECTION_SHORT } from "@/lib/quiz";
import { DIRECTIONS } from "@/lib/types";

const memory = (): KeyValueStore => {
  const m = new Map<string, string>();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) };
};

describe("퀴즈 방향 칸", () => {
  it("빈칸은 아무거나: 둘 다 비면 6방향, 한 칸만 채우면 2방향, 둘 다 채우면 1방향", () => {
    expect(directionsOfSlots({ from: null, to: null })).toEqual([...DIRECTIONS]);
    expect(directionsOfSlots({ from: "pinyin", to: null }).sort()).toEqual(["pinyin_hanzi", "pinyin_meaning"]);
    expect(directionsOfSlots({ from: null, to: "hanzi" }).sort()).toEqual(["meaning_hanzi", "pinyin_hanzi"]);
    expect(directionsOfSlots({ from: "hanzi", to: "pinyin" })).toEqual(["hanzi_pinyin"]);
  });

  it("넣기: 같은 성분이 다른 칸에 있으면 맞바꾼다", () => {
    expect(placeSide({ from: null, to: null }, "hanzi", "from")).toEqual({ from: "hanzi", to: null });
    expect(placeSide({ from: "hanzi", to: "meaning" }, "pinyin", "to")).toEqual({ from: "hanzi", to: "pinyin" });
    expect(placeSide({ from: "hanzi", to: "meaning" }, "hanzi", "to")).toEqual({ from: "meaning", to: "hanzi" });
    expect(placeSide({ from: "hanzi", to: null }, "hanzi", "to")).toEqual({ from: null, to: "hanzi" });
  });

  it("기억: 저장한 칸을 다시 읽고, 처음엔 예전 방향 선택에서 옮긴다", () => {
    const store = memory();
    expect(loadQuizSlots(store)).toEqual({ from: "pinyin", to: "meaning" });
    saveDirectionChoice("mix", store);
    expect(loadQuizSlots(store)).toEqual({ from: null, to: null });
    saveQuizSlots({ from: "meaning", to: null }, store);
    expect(loadQuizSlots(store)).toEqual({ from: "meaning", to: null });
    store.setItem("quizSlots", "{broken");
    expect(loadQuizSlots(store)).toEqual({ from: null, to: null });
  });

  it("방향 기호", () => {
    expect(DIRECTION_SHORT.pinyin_meaning).toBe("ā→가");
    expect(DIRECTION_SHORT.hanzi_pinyin).toBe("字→ā");
  });
});
