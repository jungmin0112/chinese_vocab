/** 가짜 보기 (설계문서 18절): 성조만 바꾼 병음, 비슷한 글자로 바꾼 간화자, FSRS 단계별 개수. */
import { describe, expect, it } from "vitest";
import { fakeCount, makeChoices, MATURE_DAYS } from "@/lib/quiz";
import { stripTones, toneVariants } from "@/lib/pinyin";
import { hanziVariants } from "@/lib/hanzi-fakes";
import { HANZI_LOOKALIKES } from "@/lib/hanzi-lookalikes";
import { CardState, type Word } from "@/lib/types";
import { days, dueRec, emptyRec, learningRec, makeWord } from "./helpers";

const NOW = new Date("2026-12-06T03:00:00Z");
const seeded = (seed: number) => {
  let s = seed;
  return () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
};
function word(id: string, hanzi: string, pinyin: string, meaning: string): Word {
  return { ...makeWord(id, {}, [meaning]), hanzi, pinyin };
}
const WORDS = [
  word("apple", "苹果", "píng guǒ", "사과"),
  word("school", "学校", "xué xiào", "학교"),
  word("friend", "朋友", "péng you", "친구"),
  word("teacher", "老师", "lǎo shī", "선생님"),
  word("book", "书", "shū", "책"),
];

describe("성조만 바꾼 가짜 병음", () => {
  it("음절과 글자는 같고 성조만 다르며, 정답·중복은 없다", () => {
    const fakes = toneVariants("píng guǒ", 8, seeded(1));
    expect(fakes).toHaveLength(8);
    expect(new Set(fakes).size).toBe(8);
    expect(fakes).not.toContain("píng guǒ");
    expect(fakes.every((f) => stripTones(f) === "ping guo")).toBe(true);
  });
  it("한 음절은 성조 4가지(경성 포함)뿐", () => {
    expect(toneVariants("shū", 10, seeded(2)).sort()).toEqual(["shu", "shú", "shǔ", "shù"].sort());
  });
  it("경성 음절도 성조를 붙여 바꾼다", () => {
    expect(toneVariants("péng you", 10, seeded(3))).toContain("péng yǒu");
  });
});

describe("비슷한 글자로 바꾼 가짜 간화자", () => {
  it("글자 하나를 표의 비슷한 글자로 바꾼다", () => {
    const fakes = hanziVariants("跑", 10, seeded(7));
    expect(fakes.sort()).toEqual([...HANZI_LOOKALIKES["跑"]].sort());
  });
  it("읽기가 같은 글자(他/她)는 표에 없다", () => {
    expect(HANZI_LOOKALIKES["她"]).not.toContain("他");
    expect(HANZI_LOOKALIKES["他"]).not.toContain("她");
  });
  it("표에 없는 글자와 ~는 그대로 두고, exclude는 내지 않는다", () => {
    const fakes = hanziVariants("太~了", 20, seeded(8), ["大~了"]);
    expect(fakes.length).toBeGreaterThan(0);
    expect(fakes.every((f) => f.includes("~"))).toBe(true);
    expect(fakes).not.toContain("大~了");
    expect(fakes).not.toContain("太~了");
  });
  it("표에 없는 글자뿐이면 가짜가 없다", () => {
    expect(hanziVariants("~", 3, seeded(9))).toEqual([]);
  });
});

describe("FSRS 단계별 가짜 개수", () => {
  it("신규 0, 학습 중 1, 복습 2, 안정도 21일 이상 3", () => {
    expect(fakeCount(emptyRec())).toBe(0);
    expect(fakeCount(learningRec(NOW))).toBe(1);
    const review = dueRec(NOW);
    expect(fakeCount({ ...review, card: { ...review.card!, state: CardState.Review, stability: 5 } })).toBe(2);
    expect(fakeCount({ ...review, card: { ...review.card!, state: CardState.Review, stability: MATURE_DAYS } })).toBe(3);
  });
});

describe("보기 만들기", () => {
  const toneOnly = (choices: string[], correct: string) => choices.filter((c) => c !== correct && stripTones(c) === stripTones(correct));
  it("병음이 정답이면 요청한 수만큼 가짜를 섞는다", () => {
    for (const n of [1, 2, 3]) {
      const made = makeChoices(WORDS[0], "hanzi_pinyin", WORDS, seeded(n), n)!;
      expect(made.choices).toHaveLength(4);
      expect(new Set(made.choices).size).toBe(4);
      expect(toneOnly(made.choices, made.correct)).toHaveLength(n);
    }
  });
  it("가짜 0이면 지금처럼 실제 단어만", () => {
    const made = makeChoices(WORDS[0], "meaning_pinyin", WORDS, seeded(4), 0)!;
    expect(toneOnly(made.choices, made.correct)).toHaveLength(0);
  });
  it("뜻이 정답이면 가짜를 쓰지 않는다", () => {
    const made = makeChoices(WORDS[0], "hanzi_meaning", WORDS, seeded(5), 3)!;
    expect(made.choices.every((c) => WORDS.some((w) => w.meanings.join(", ") === c))).toBe(true);
  });
  it("간화자가 정답이면 글자 하나만 바꾼 가짜를 섞는다", () => {
    for (const n of [1, 2, 3]) {
      const made = makeChoices(WORDS[1], "meaning_hanzi", WORDS, seeded(10 + n), n)!;
      expect(made.choices).toHaveLength(4);
      expect(new Set(made.choices).size).toBe(4);
      const fakes = made.choices.filter((c) => !WORDS.some((w) => w.hanzi === c));
      expect(fakes).toHaveLength(n);
      for (const f of fakes) {
        const diff = [...f].filter((ch, i) => ch !== [..."学校"][i]);
        expect(diff).toHaveLength(1);
      }
    }
  });
  it("실제 단어가 모자라면 가짜로 채운다", () => {
    const made = makeChoices(WORDS[0], "hanzi_pinyin", WORDS.slice(0, 2), seeded(6), 1)!;
    expect(made.choices).toHaveLength(4);
  });
  void days;
});
