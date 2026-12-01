/**
 * 영어 단어장 test_quiz_review.py의 복습 테스트를 카드 단위로 옮긴 것 + 중국어 단어장 추가 규칙.
 * 영어 단어장의 "단어"는 여기서 병음→뜻 방향 카드 하나로 본다.
 */
import { describe, expect, it } from "vitest";
import {
  applyRating,
  availableCards,
  bucketOf,
  cooldownCell,
  cooldownText,
  earliestCooldown,
  kindOf,
  markAsked,
  MAX_PER_DAY,
  nextDueDate,
  nextDueText,
  ratingDot,
  roundDuration,
  selectCards,
  todayKst,
  upcomingCards,
} from "@/lib/review";
import { cardFromJson, cardToJson } from "@/lib/fsrs";
import { DIRECTIONS, type CardRef, type Word } from "@/lib/types";
import { at, days, dueRec, emptyRec, hours, learningRec, makeWord, min, PM, wordWith } from "./helpers";

const NOW = new Date("2026-11-28T03:00:00Z"); // 한국 11/28 12:00
const seeded = (seed: number) => {
  let s = seed;
  return () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
};
const ids = (refs: CardRef[]) => refs.map((r) => r.wordId);
const select = (words: Word[], now = NOW, limit?: number, rng?: () => number) =>
  ids(selectCards(words, "basic", PM, now, limit, rng));
const selectNew = (words: Word[], now = NOW) => ids(selectCards(words, "new", PM, now));
const fresh = (id: string) => makeWord(id);

describe("기본 퀴즈 고르기 (select_words)", () => {
  it("밀린 복습 카드가 먼저, 그 다음 신규", () => {
    const old = wordWith("old", dueRec(at(NOW, -days(5))));
    const recent = wordWith("recent", dueRec(at(NOW, -days(1))));
    expect(select([fresh("new"), recent, old])).toEqual(["old", "recent", "new"]);
  });

  it("복습일이 안 된 카드는 채우지 않는다", () => {
    expect(select([wordWith("future", dueRec(at(NOW, days(3))))])).toEqual([]);
  });

  it("최대 15문제", () => {
    expect(select(Array.from({ length: 20 }, (_, i) => fresh(`w${i}`)))).toHaveLength(15);
  });

  it("밀린 복습 카드가 15개를 넘으면 가장 오래 밀린 것부터", () => {
    const words = Array.from({ length: 20 }, (_, i) => wordWith(`d${i}`, dueRec(at(NOW, -days(i + 1)))));
    const picked = select(words);
    expect(picked).toHaveLength(15);
    expect(picked[0]).toBe("d19");
  });

  it("하루 3번까지만 출제", () => {
    expect(MAX_PER_DAY).toBe(3);
    let words = [fresh("apple")];
    for (const expected of [true, true, true, false]) {
      expect(select(words).length === 1).toBe(expected);
      words = markAsked(words, [{ wordId: "apple", direction: "pinyin_meaning" }], NOW);
    }
  });

  it("다음 날이면 출제 횟수가 다시 시작된다", () => {
    let words = [fresh("apple")];
    for (let i = 0; i < MAX_PER_DAY; i++) words = markAsked(words, [{ wordId: "apple", direction: "pinyin_meaning" }], NOW);
    expect(select(words)).toEqual([]);
    expect(select(words, at(NOW, days(1)))).toEqual(["apple"]);
  });

  it("오늘의 기준은 한국 시간", () => {
    const word = wordWith("w", dueRec(new Date("2026-11-27T15:30:00Z"))); // 한국 11/28 00:30
    expect(select([word], new Date("2026-11-27T10:00:00Z"))).toEqual([]); // 한국 11/27 19:00
    expect(select([word], new Date("2026-11-27T20:00:00Z"))).toEqual(["w"]); // 한국 11/28 05:00
    expect(todayKst(new Date("2026-11-27T15:00:00Z"))).toBe("2026-11-28");
  });
});

describe("5분 칸 뽑기", () => {
  const group = (prefix: string, count: number, base: Date) =>
    Array.from({ length: count }, (_, i) => wordWith(`${prefix}${i}`, dueRec(at(base, i * 1000))));

  it("같은 5분 칸에서는 먼저 5개까지만 뽑는다", () => {
    const a = group("a", 12, at(NOW, -days(2)));
    const b = group("b", 3, at(NOW, -days(1)));
    const picked = select([...a, ...b], NOW, 8);
    expect(picked.filter((n) => n.startsWith("a"))).toHaveLength(5);
    expect(picked.filter((n) => n.startsWith("b"))).toHaveLength(3);
  });

  it("자리가 남으면 못 뽑힌 카드로 채운다", () => {
    const a = group("a", 12, at(NOW, -days(2)));
    const b = group("b", 3, at(NOW, -days(1)));
    expect(select([...a, ...b])).toHaveLength(15);
  });

  it("시간이 빠른 칸이 먼저", () => {
    const a = group("a", 5, at(NOW, -days(3)));
    const b = group("b", 5, at(NOW, -days(1)));
    expect(select([...b, ...a], NOW, 5).every((n) => n.startsWith("a"))).toBe(true);
  });

  it("같은 칸 안에서는 무작위", () => {
    const a = group("a", 12, at(NOW, -days(2)));
    const results = new Set<string>();
    for (let seed = 1; seed <= 10; seed++) results.add(select(a, NOW, 5, seeded(seed)).join(","));
    expect(results.size).toBeGreaterThan(1);
  });

  it("5분이 지나면 다른 칸", () => {
    const early = at(NOW, -days(1));
    expect(bucketOf(early)).not.toBe(bucketOf(at(early, min(5))));
    expect(bucketOf(early)).toBe(bucketOf(at(early, min(4))));
  });
});

describe("신규 단어 퀴즈 (select_new_words)", () => {
  it("신규를 저장된 순서로 최대 15개", () => {
    const words = Array.from({ length: 20 }, (_, i) => fresh(`n${i}`));
    expect(selectNew(words)).toEqual(Array.from({ length: 15 }, (_, i) => `n${i}`));
  });

  it("신규가 모자라면 복습 카드로 채운다", () => {
    const news = [0, 1, 2].map((i) => fresh(`n${i}`));
    const due = Array.from({ length: 20 }, (_, i) => wordWith(`d${i}`, dueRec(at(NOW, -days(i + 1)))));
    const picked = selectNew([...due, ...news]);
    expect(picked).toHaveLength(15);
    expect(picked.slice(0, 3)).toEqual(["n0", "n1", "n2"]);
    expect(picked.slice(3).every((n) => n.startsWith("d"))).toBe(true);
  });

  it("기본 퀴즈는 복습이 먼저", () => {
    const news = Array.from({ length: 20 }, (_, i) => fresh(`n${i}`));
    const due = [0, 1, 2, 3].map((i) => wordWith(`d${i}`, dueRec(at(NOW, -days(i + 1)))));
    const picked = select([...news, ...due]);
    expect(picked.filter((n) => n.startsWith("d"))).toHaveLength(4);
    expect(picked).toHaveLength(15);
  });

  it("신규 카드가 없으면 fresh는 빈 목록", () => {
    expect(availableCards([wordWith("d", dueRec(at(NOW, -days(1))))], PM, NOW).fresh).toEqual([]);
  });
});

describe("학습 중인 카드는 시각이 되면 다시 나온다", () => {
  it("Again은 5분 뒤부터", () => {
    const w = [wordWith("w", learningRec(NOW, "again"))];
    expect(select(w, NOW)).toEqual([]);
    expect(select(w, at(NOW, min(5) - 1000))).toEqual([]);
    expect(select(w, at(NOW, min(5)))).toEqual(["w"]);
  });

  it("처음 Hard는 10분 뒤부터", () => {
    const w = [wordWith("w", learningRec(NOW, "hard"))];
    expect(select(w, at(NOW, min(9)))).toEqual([]);
    expect(select(w, at(NOW, min(10)))).toEqual(["w"]);
  });

  it("처음 Good은 20분 뒤부터", () => {
    const w = [wordWith("w", learningRec(NOW, "good"))];
    expect(select(w, at(NOW, min(19)))).toEqual([]);
    expect(select(w, at(NOW, min(20)))).toEqual(["w"]);
  });

  it("복습 단계는 시각이 아니라 날짜로 정한다", () => {
    const w = [wordWith("w", dueRec(new Date("2026-11-28T14:00:00Z")))]; // 한국 11/28 23:00
    expect(select(w, new Date("2026-11-27T23:30:00Z"))).toEqual(["w"]); // 한국 11/28 08:30
  });

  it("곧 나올 카드만 upcoming", () => {
    const words = [
      wordWith("soon", learningRec(NOW, "good")),
      wordWith("ready", learningRec(at(NOW, -min(30)), "again")),
      wordWith("future", dueRec(at(NOW, days(3)))),
      fresh("new"),
    ];
    expect(ids(upcomingCards(words, PM, NOW))).toEqual(["soon"]);
  });

  it("하루 한도를 채우면 upcoming에서도 빠진다", () => {
    let words = [wordWith("soon", learningRec(NOW, "good"))];
    for (let i = 0; i < MAX_PER_DAY; i++) words = markAsked(words, [{ wordId: "soon", direction: "pinyin_meaning" }], NOW);
    expect(upcomingCards(words, PM, NOW)).toEqual([]);
  });
});

describe("쿨타임 문구 (cooldown_text)", () => {
  it("신규", () => {
    expect(cooldownText(emptyRec(), NOW)).toBe("지금 가능 (0/3)");
    expect(kindOf(emptyRec())).toBe("신규");
  });

  it("학습 중이면 남은 분", () => {
    expect(cooldownText(learningRec(NOW, "again"), NOW)).toBe("5분 뒤");
    const good = learningRec(NOW, "good");
    expect(cooldownText(good, NOW)).toBe("20분 뒤");
    expect(cooldownText(good, at(NOW, min(4)))).toBe("16분 뒤");
    expect(kindOf(good)).toBe("학습 중");
  });

  it("복습 단계면 며칠 뒤와 날짜", () => {
    const rec = dueRec(at(NOW, days(3)));
    expect(cooldownText(rec, NOW)).toBe("3일 뒤 (12/01)");
    expect(kindOf(rec)).toBe("복습");
  });

  it("시간이 지나면 지금 가능과 출제 횟수", () => {
    const later = at(NOW, min(6));
    let words = [wordWith("w", learningRec(NOW, "again"))];
    expect(cooldownText(words[0].cards.pinyin_meaning, later)).toBe("지금 가능 (0/3)");
    words = markAsked(words, [{ wordId: "w", direction: "pinyin_meaning" }], later);
    expect(cooldownText(words[0].cards.pinyin_meaning, later)).toBe("지금 가능 (1/3)");
  });

  it("하루 한도를 채우면 오늘은 끝", () => {
    const later = at(NOW, min(6));
    let words = [wordWith("w", learningRec(NOW, "again"))];
    for (let i = 0; i < MAX_PER_DAY; i++) words = markAsked(words, [{ wordId: "w", direction: "pinyin_meaning" }], later);
    expect(cooldownText(words[0].cards.pinyin_meaning, later)).toBe("오늘은 끝 (3/3)");
  });

  it("결과 표의 다음 복습", () => {
    expect(nextDueText(emptyRec(), NOW)).toBe("-");
    expect(nextDueText(learningRec(NOW, "again"), NOW)).toBe("5분 뒤");
    expect(nextDueText(dueRec(at(NOW, days(3))), NOW)).toBe("2026-12-01");
    expect(nextDueText(dueRec(NOW), NOW)).toBe("2026-11-28 (오늘)");
  });
});

describe("평가 반영 (apply_rating)", () => {
  const T0 = new Date("2026-11-28T00:00:00Z");
  const rated = (...steps: [Parameters<typeof applyRating>[1], number][]) => {
    let rec = emptyRec();
    let t = T0;
    for (const [rating, wait] of steps) {
      t = at(t, wait);
      rec = applyRating(rec, rating, t);
    }
    return { rec, t, after: rec.card!.due.getTime() - t.getTime() };
  };

  it("신규는 처음 평가할 때 카드가 생기고, 원본은 그대로", () => {
    const rec = emptyRec();
    const next = applyRating(rec, "good", T0);
    expect(rec.card).toBeNull();
    expect(next.card).not.toBeNull();
    expect(next.due).toEqual(next.card!.due);
  });

  it("마지막 평가가 기록된다", () => {
    let rec = applyRating(emptyRec(), "hard", T0);
    expect(rec.lastRating).toBe("hard");
    rec = applyRating(rec, "easy", at(T0, min(10)));
    expect(rec.lastRating).toBe("easy");
  });

  it("카드는 JSON으로 저장하고 복원할 수 있다", () => {
    const { rec, t } = rated(["good", 0]);
    const restored = cardFromJson(JSON.parse(JSON.stringify(cardToJson(rec.card!))));
    expect(restored.due).toEqual(rec.card!.due);
    applyRating({ ...rec, card: restored }, "good", at(t, min(10)));
  });

  it("처음 Good 20분, Again 5분, Hard 10분", () => {
    expect(rated(["good", 0]).after).toBe(min(20));
    expect(rated(["again", 0]).after).toBe(min(5));
    expect(rated(["hard", 0]).after).toBe(min(10));
  });

  it("학습 2단계에서 Hard는 20분, Again은 5분", () => {
    expect(rated(["good", 0], ["hard", min(20)]).after).toBe(min(20));
    expect(rated(["good", 0], ["again", min(20)]).after).toBe(min(5));
  });

  it("Again 뒤 다시 학습 1단계가 되면 Hard는 10분", () => {
    expect(rated(["again", 0], ["hard", min(5)]).after).toBe(min(10));
  });

  it("복습 단계에서 틀리면 재학습 20분, 거기서 Hard는 30분", () => {
    expect(rated(["good", 0], ["good", min(20)], ["again", days(3)]).after).toBe(min(20));
    expect(rated(["good", 0], ["good", min(20)], ["again", days(3)], ["hard", min(20)]).after).toBe(min(30));
  });

  it("Good 두 번이면 일 단위로 넘어간다, Easy는 더 멀다", () => {
    const good = rated(["good", 0], ["good", min(20)]);
    expect(good.after).toBeGreaterThanOrEqual(days(1));
    expect(rated(["easy", 0]).after).toBeGreaterThan(good.after);
  });

  it("같은 입력이면 같은 결과", () => {
    const a = rated(["good", 0], ["good", min(20)]);
    const b = rated(["good", 0], ["good", min(20)]);
    expect(a.rec.card!.due).toEqual(b.rec.card!.due);
  });

  it("다음 복습 날짜는 한국 날짜, 신규는 null", () => {
    expect(nextDueDate(emptyRec())).toBeNull();
    expect(nextDueDate(applyRating(emptyRec(), "good", new Date("2026-11-28T20:00:00Z")))).toBe("2026-11-29");
  });
});

describe("중국어 단어장: 카드(단어, 방향) 단위", () => {
  it("섞기면 같은 단어의 여섯 방향 카드가 모두 후보이고, 같은 카드는 한 번만", () => {
    const refs = selectCards([makeWord("w")], "basic", DIRECTIONS, NOW);
    expect(refs).toHaveLength(6);
    expect(new Set(refs.map((r) => r.direction)).size).toBe(6);
  });

  it("선택한 방향의 카드만 뽑는다", () => {
    const refs = selectCards([makeWord("a"), makeWord("b")], "basic", ["hanzi_pinyin"], NOW);
    expect(refs.every((r) => r.direction === "hanzi_pinyin")).toBe(true);
  });

  it("하루 3회는 카드마다 따로 센다", () => {
    let words = [makeWord("w")];
    for (let i = 0; i < MAX_PER_DAY; i++) words = markAsked(words, [{ wordId: "w", direction: "pinyin_meaning" }], NOW);
    const refs = selectCards(words, "basic", DIRECTIONS, NOW);
    expect(refs.map((r) => r.direction).sort()).toEqual(DIRECTIONS.filter((d) => d !== "pinyin_meaning").sort());
  });

  it("신규는 그 방향 카드가 null인 것", () => {
    const w = makeWord("w", { pinyin_meaning: learningRec(at(NOW, -hours(1)), "good") });
    const { due, fresh: news } = availableCards([w], DIRECTIONS, NOW);
    expect(due.map((r) => r.direction)).toEqual(["pinyin_meaning"]);
    expect(news.map((r) => r.direction)).toEqual(DIRECTIONS.filter((d) => d !== "pinyin_meaning"));
  });

  it("markAsked는 원본을 바꾸지 않는다", () => {
    const words = [makeWord("w")];
    const next = markAsked(words, [{ wordId: "w", direction: "hanzi_meaning" }], NOW);
    expect(words[0].cards.hanzi_meaning.askedCount).toBe(0);
    expect(next[0].cards.hanzi_meaning.askedCount).toBe(1);
    expect(next[0].cards.pinyin_meaning.askedCount).toBe(0);
  });
});

describe("단어 표의 쿨 칸과 동그라미 (7절)", () => {
  it("반올림: 1시간 40분→2시간, 8일 5시간→8일, 8일 12시간→9일", () => {
    expect(roundDuration(hours(1) + min(40))).toBe("2시간");
    expect(roundDuration(days(8) + hours(5))).toBe("8일");
    expect(roundDuration(days(8) + hours(12))).toBe("9일");
    expect(roundDuration(min(4) + 1000)).toBe("5분");
    expect(roundDuration(min(59))).toBe("59분");
  });

  it("신규 '-', 지금 가능 '지금', 학습 중은 남은 시간, 오늘 한도면 '오늘은 끝'", () => {
    expect(cooldownCell(emptyRec(), NOW)).toBe("-");
    const rec = learningRec(NOW, "again");
    expect(cooldownCell(rec, NOW)).toBe("5분");
    expect(cooldownCell(rec, at(NOW, min(6)))).toBe("지금");
    let words = [wordWith("w", rec)];
    for (let i = 0; i < MAX_PER_DAY; i++) words = markAsked(words, [{ wordId: "w", direction: "pinyin_meaning" }], NOW);
    expect(cooldownCell(words[0].cards.pinyin_meaning, at(NOW, min(6)))).toBe("오늘은 끝");
  });

  it("복습 단계는 남은 시간을 일 단위로", () => {
    expect(cooldownCell(dueRec(at(NOW, days(3))), NOW)).toBe("3일");
  });

  it("동그라미", () => {
    expect(ratingDot(emptyRec())).toBe("⚪");
    expect(ratingDot(applyRating(emptyRec(), "again", NOW))).toBe("🔴");
    expect(ratingDot(applyRating(emptyRec(), "hard", NOW))).toBe("🟠");
    expect(ratingDot(applyRating(emptyRec(), "good", NOW))).toBe("🟢");
    expect(ratingDot(applyRating(emptyRec(), "easy", NOW))).toBe("🔵");
  });
});

describe("요약 보기: 가장 빠른 쿨 (earliestCooldown)", () => {
  it("모두 신규면 -", () => {
    expect(earliestCooldown(makeWord("w"), NOW)).toBe("-");
  });
  it("지금 낼 수 있는 카드가 있으면 지금", () => {
    const w = makeWord("w", { hanzi_meaning: dueRec(at(NOW, -min(1))), pinyin_meaning: dueRec(at(NOW, days(3))) });
    expect(earliestCooldown(w, NOW)).toBe("지금");
  });
  it("아니면 가장 먼저 다시 나올 카드의 쿨", () => {
    const w = makeWord("w", { hanzi_meaning: dueRec(at(NOW, days(8))), meaning_pinyin: dueRec(at(NOW, days(2) + hours(1))) });
    expect(earliestCooldown(w, NOW)).toBe("2일");
  });
});
