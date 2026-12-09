import { describe, expect, it } from "vitest";
import { addStudy, correctSums, nicknameError, NICK_MAX, randomNickname, streakOf, weekStart, type StudyDay } from "@/lib/profile";

const d = (day: string, correct = 5, finished = 1): StudyDay => ({ day, answered: correct + 2, correct, finished });

describe("연속 학습 일수", () => {
  it("오늘까지 이어지면 오늘 포함", () => {
    expect(streakOf([d("2026-12-07"), d("2026-12-08"), d("2026-12-09")], "2026-12-09")).toEqual({ count: 3, todayDone: true });
  });
  it("오늘 아직이면 어제까지의 연속을 보여 준다", () => {
    expect(streakOf([d("2026-12-07"), d("2026-12-08")], "2026-12-09")).toEqual({ count: 2, todayDone: false });
  });
  it("어제도 안 했으면 0", () => {
    expect(streakOf([d("2026-12-06"), d("2026-12-07")], "2026-12-09").count).toBe(0);
  });
  it("문제만 풀고 한 판을 끝내지 않은 날은 인정하지 않는다", () => {
    expect(streakOf([d("2026-12-07"), d("2026-12-08", 3, 0), d("2026-12-09")], "2026-12-09").count).toBe(1);
  });
  it("달이 바뀌어도 이어진다", () => {
    expect(streakOf([d("2026-11-30"), d("2026-12-01")], "2026-12-01").count).toBe(2);
  });
});

describe("맞힌 문제 수", () => {
  it("이번 주는 월요일부터", () => {
    expect(weekStart("2026-12-09")).toBe("2026-12-07"); // 수요일
    expect(weekStart("2026-12-07")).toBe("2026-12-07"); // 월요일
    expect(weekStart("2026-12-13")).toBe("2026-12-07"); // 일요일
  });
  it("오늘·이번 주·이번 달", () => {
    const days = [d("2026-11-30", 10), d("2026-12-01", 2), d("2026-12-06", 3), d("2026-12-07", 4), d("2026-12-09", 5)];
    expect(correctSums(days, "2026-12-09")).toEqual({ day: 5, week: 9, month: 14 });
  });
  it("한 문제씩 더하기", () => {
    let days: StudyDay[] = [];
    days = addStudy(days, "2026-12-09", true, false);
    days = addStudy(days, "2026-12-09", false, true);
    expect(days).toEqual([{ day: "2026-12-09", answered: 2, correct: 1, finished: 1 }]);
  });
});

describe("닉네임", () => {
  it("2~12자", () => {
    expect(nicknameError(" 가 ")).not.toBeNull();
    expect(nicknameError("가나")).toBeNull();
    expect(nicknameError("가".repeat(13))).not.toBeNull();
  });
  it("랜덤 닉네임은 형용사+동물이고 12자를 넘지 않는다", () => {
    for (let i = 0; i < 300; i++) {
      const n = randomNickname();
      expect(n.length).toBeLessThanOrEqual(NICK_MAX);
      expect(n).toMatch(/^\S.* \S+$/);
      expect(nicknameError(n)).toBeNull();
    }
  });
});

describe("닉네임 글자 수", () => {
  it("그림 문자 하나는 한 글자로 센다(DB와 같게)", () => {
    expect(nicknameError("🐼")).not.toBeNull();
    expect(nicknameError("🐼🐯")).toBeNull();
  });
});
