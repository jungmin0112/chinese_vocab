import { describe, expect, it } from "vitest";
import { authErrorText, MIN_PASSWORD } from "@/lib/auth-errors";

describe("비밀번호 규칙 (12/3 보안 보완)", () => {
  it("가입은 8자 이상만", () => {
    expect(MIN_PASSWORD).toBe(8);
    expect(authErrorText.validate("a@b.co", "1234567", "signup")).toMatch("8자");
    expect(authErrorText.validate("a@b.co", "12345678", "signup")).toBeNull();
  });
  it("로그인은 예전에 만든 6~7자 비밀번호도 막지 않는다", () => {
    expect(authErrorText.validate("a@b.co", "123456", "login")).toBeNull();
    expect(authErrorText.validate("a@b.co", "", "login")).toMatch("입력");
  });
  it("새 비밀번호 확인이 다르면 오류", () => {
    expect(authErrorText.validateNewPassword("abcdefgh", "abcdefgx")).toMatch("달라요");
    expect(authErrorText.validateNewPassword("abcdefgh", "abcdefgh")).toBeNull();
  });
  it("이메일 형식", () => {
    expect(authErrorText.validateEmail("nope")).toMatch("이메일");
    expect(authErrorText.validateEmail(" a@b.co ")).toBeNull();
  });
});

describe("재설정 메일 세션 구분", () => {
  it("amr에 recovery가 있으면 재설정", () => {
    expect(authErrorText.isRecovery({ amr: [{ method: "recovery", timestamp: 1 }] })).toBe(true);
    expect(authErrorText.isRecovery({ amr: [{ method: "otp", timestamp: 1 }] })).toBe(false);
    expect(authErrorText.isRecovery({})).toBe(false);
    expect(authErrorText.isRecovery(null)).toBe(false);
  });
});
