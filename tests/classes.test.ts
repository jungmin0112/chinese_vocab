import { describe, expect, it } from "vitest";
import { formatJoinCode, normalizeJoinCode } from "@/lib/classes";

describe("입장 코드", () => {
  it("소문자·하이픈·공백을 받아 6자로 맞춘다", () => {
    expect(normalizeJoinCode("abc-def")).toBe("ABCDEF");
    expect(normalizeJoinCode(" kxm 4pr ")).toBe("KXM4PR");
  });
  it("헷갈리는 글자(0 O 1 I)나 길이가 틀리면 받지 않는다", () => {
    expect(normalizeJoinCode("ABCDE0")).toBeNull();
    expect(normalizeJoinCode("ABCDEI")).toBeNull();
    expect(normalizeJoinCode("ABCDE")).toBeNull();
    expect(normalizeJoinCode("ABCDEFG")).toBeNull();
  });
  it("화면에는 3자-3자로 보인다", () => {
    expect(formatJoinCode("ABCDEF")).toBe("ABC-DEF");
  });
});
