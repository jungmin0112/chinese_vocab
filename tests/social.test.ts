import { describe, expect, it } from "vitest";
import { normalizeCode, rankEntries, type RankEntry } from "@/lib/social";

const e = (userId: string, nickname: string, value: number): RankEntry => ({
  userId, nickname, value, avatarKind: "none", avatarIcon: null, avatarUrl: null,
});

describe("친구 코드", () => {
  it("소문자·하이픈 없이 써도 받는다", () => {
    expect(normalizeCode("kxm482")).toBe("KXM-482");
    expect(normalizeCode(" KXM-482 ")).toBe("KXM-482");
  });
  it("모양이 다르면 null", () => {
    expect(normalizeCode("KX-482")).toBeNull();
    expect(normalizeCode("KXM-48A")).toBeNull();
  });
});

describe("순위", () => {
  it("큰 값이 위, 같은 값은 같은 순위(1,1,3)이고 그 안에서 내가 먼저", () => {
    const r = rankEntries([e("a", "가", 5), e("me", "나", 9), e("b", "다", 9), e("c", "라", 0)], "me");
    expect(r.map((x) => [x.userId, x.rank, x.me])).toEqual([
      ["me", 1, true],
      ["b", 1, false],
      ["a", 3, false],
      ["c", 4, false],
    ]);
  });
});
