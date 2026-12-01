import { describe, expect, it } from "vitest";
import fixture from "./fixtures/fsrs-python.json";
import { cardFromJson, cardToJson, newCard, pyRound, Scheduler } from "@/lib/fsrs";
import type { Rating } from "@/lib/types";

// 영어 단어장 review.py와 같은 설정
const scheduler = new Scheduler({ learningStepsMinutes: [5, 20], relearningStepsMinutes: [20] });

type Step = { t: string; r: Rating; state: number; step: number | null; s: number; d: number; due: string };

describe("lib/fsrs.ts가 파이썬 fsrs 6.3.2와 같은 결과를 낸다", () => {
  const sequences = fixture as Step[][];
  const total = sequences.reduce((n, seq) => n + seq.length, 0);

  it(`평가 ${total}회의 상태·단계·복습 시각·안정도·난이도가 모두 같다`, () => {
    let checked = 0;
    for (const [i, seq] of sequences.entries()) {
      let card = newCard(new Date(seq[0].t));
      for (const [j, st] of seq.entries()) {
        card = scheduler.reviewCard(card, st.r, new Date(st.t));
        const where = `묶음 ${i} 평가 ${j}`;
        expect(card.state, where).toBe(st.state);
        expect(card.step, where).toBe(st.step);
        expect(card.due.getTime(), where).toBe(new Date(st.due).getTime());
        expect(card.stability! / st.s, where).toBeCloseTo(1, 9);
        expect(card.difficulty! - st.d, where).toBeCloseTo(0, 9);
        checked++;
      }
    }
    expect(checked).toBe(total);
    expect(total).toBeGreaterThan(3000);
  });
});

describe("세부 규칙", () => {
  const t0 = new Date("2026-12-01T00:00:00Z");
  const after = (card: { due: Date }, now: Date) => (card.due.getTime() - now.getTime()) / 60000;

  it("학습 단계: Again 5분, Hard 12.5분(평균), Good 20분, 2단계 Hard 20분", () => {
    const c = newCard(t0);
    expect(after(scheduler.reviewCard(c, "again", t0), t0)).toBe(5);
    expect(after(scheduler.reviewCard(c, "hard", t0), t0)).toBe(12.5);
    const step2 = scheduler.reviewCard(c, "good", t0);
    expect(after(step2, t0)).toBe(20);
    const t1 = step2.due;
    expect(after(scheduler.reviewCard(step2, "hard", t1), t1)).toBe(20);
  });

  it("재학습 Hard는 30분", () => {
    let c = scheduler.reviewCard(newCard(t0), "easy", t0);
    const t1 = c.due;
    c = scheduler.reviewCard(c, "again", t1);
    expect(after(c, t1)).toBe(20);
    expect(after(scheduler.reviewCard(c, "hard", c.due), c.due)).toBe(30);
  });

  it("원본 카드를 바꾸지 않는다", () => {
    const c = newCard(t0);
    scheduler.reviewCard(c, "good", t0);
    expect(c.stability).toBeNull();
  });

  it("파이썬 round와 같은 반올림", () => {
    expect([0.5, 1.5, 2.5, 2.6, 3.4].map(pyRound)).toEqual([0, 2, 2, 3, 3]);
  });

  it("JSON으로 바꿨다 되돌려도 같다", () => {
    const c = scheduler.reviewCard(newCard(t0), "good", t0);
    expect(cardFromJson(cardToJson(c))).toEqual(c);
    expect(cardFromJson(JSON.parse(JSON.stringify(cardToJson(c))))).toEqual(c);
  });
});
