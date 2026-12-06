/** 예문 빈칸·간화자 직접 쓰기 (설계문서 20절). */
import { describe, expect, it } from "vitest";
import { blankSentence, gradeWritten, makeQuestions, newNoteSession, writeChars, type Session } from "@/lib/quiz";
import { matchesTarget, bestGuess } from "@/lib/handwriting";
import { CardState, type CardRef, type Direction, type Word } from "@/lib/types";
import { WORD_EXAMPLES } from "@/lib/word-examples";
import { dueRec, makeWord } from "./helpers";

const NOW = new Date("2026-12-06T03:00:00Z");
const seeded = (seed: number) => {
  let s = seed;
  return () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
};
function word(id: string, hanzi: string, pinyin: string, meaning: string): Word {
  return { ...makeWord(id, {}, [meaning]), hanzi, pinyin };
}
const WORDS = [
  word("qipao", "旗袍", "qí páo", "치파오"),
  word("tai", "太~了", "tài le", "너무 ~하다"),
  word("egg", "西红柿炒鸡蛋", "xī hóng shì chǎo jī dàn", "토마토달걀볶음"),
  word("cat", "猫", "māo", "고양이"),
  word("book", "书", "shū", "책"),
];
const ref = (wordId: string, direction: Direction): CardRef => ({ wordId, direction });

describe("예문 빈칸 만들기", () => {
  it("단어를 글자 수만큼 ＿로 바꾼다", () => {
    expect(blankSentence("这件旗袍很漂亮。", "旗袍")).toBe("这件＿＿很漂亮。");
  });
  it("~로 나뉜 단어는 조각마다", () => {
    expect(blankSentence("太好吃了！", "太~了")).toBe("＿好吃＿！");
  });
  it("속담 끝의 문장 부호는 떼고 찾는다", () => {
    expect(blankSentence("他总是这山望着那山高。", "这山望着那山高。")).toBe("他总是＿＿＿＿＿＿＿。");
  });
  it("못 찾으면 null", () => {
    expect(blankSentence("我喜欢猫。", "旗袍")).toBeNull();
  });
  it("기본 예문 102개는 모두 빈칸을 만들 수 있다", () => {
    for (const [hanzi, list] of Object.entries(WORD_EXAMPLES)) {
      expect(blankSentence(list[0].zh, hanzi), hanzi).not.toBeNull();
    }
  });
});

describe("문제 형식 섞기", () => {
  it("비율 100%: 뜻→간화자는 예문 빈칸 + 한국어 해석, 병음→간화자는 예문 병음", () => {
    const exs = WORD_EXAMPLES["旗袍"];
    const [m] = makeQuestions([ref("qipao", "meaning_hanzi")], WORDS, seeded(1), false, { example: 100, write: 0 });
    const mi = exs.findIndex((e) => e.ko === m.example?.hint);
    expect(mi).toBeGreaterThanOrEqual(0);
    expect(m.example?.sentence).toBe(blankSentence(exs[mi].zh, "旗袍"));
    expect(m.example?.sentence).toContain("＿＿");
    const [p] = makeQuestions([ref("qipao", "pinyin_hanzi")], WORDS, seeded(2), false, { example: 100, write: 0 });
    expect(exs.map((e) => e.pinyin)).toContain(p.example?.hint);
    expect(p.write).toBeUndefined();
  });
  it("복습 단계 카드는 예문 빈칸으로 내지 않는다", () => {
    const due = dueRec(NOW);
    const w = { ...WORDS[0], cards: { ...WORDS[0].cards, meaning_hanzi: { ...due, card: { ...due.card!, state: CardState.Review } } } };
    const [q] = makeQuestions([ref("qipao", "meaning_hanzi")], [w, ...WORDS.slice(1)], seeded(3), false, { example: 100, write: 0 });
    expect(q.example).toBeUndefined();
  });
  it("예문이 없는 단어는 그대로", () => {
    const [q] = makeQuestions([ref("cat", "meaning_hanzi")], WORDS, seeded(4), false, { example: 100, write: 0 });
    expect(q.example).toBeUndefined();
  });
  it("쓰기 100%: 4글자 이하만 쓰기, 보기는 비운다", () => {
    const qs = makeQuestions([ref("qipao", "meaning_hanzi"), ref("egg", "meaning_hanzi"), ref("tai", "pinyin_hanzi")], WORDS, seeded(5), false, { example: 0, write: 100 });
    const by = (id: string) => qs.find((q) => q.ref.wordId === id)!;
    expect(by("qipao").write).toBe(true);
    expect(by("qipao").choices).toEqual([]);
    expect(by("tai").write).toBe(true);
    expect(by("egg").write).toBeUndefined();
    expect(by("egg").choices.length).toBeGreaterThan(1);
  });
  it("간화자가 답이 아닌 방향은 바꾸지 않는다", () => {
    const qs = makeQuestions([ref("qipao", "hanzi_meaning"), ref("qipao", "meaning_pinyin")], WORDS, seeded(6), false, { example: 100, write: 100 });
    expect(qs.every((q) => !q.example && !q.write)).toBe(true);
  });
  it("비율 0%면 지금과 같다", () => {
    const qs = makeQuestions([ref("qipao", "meaning_hanzi")], WORDS, seeded(7), false, { example: 0, write: 0 });
    expect(qs[0].example ?? qs[0].write).toBeUndefined();
  });
  it("비율은 대략 지켜진다 (40%)", () => {
    const refs = Array.from({ length: 400 }, () => ref("qipao", "meaning_hanzi"));
    const qs = makeQuestions(refs, WORDS, seeded(8), false, { example: 40, write: 0 });
    const ratio = qs.filter((q) => q.example).length / qs.length;
    expect(ratio).toBeGreaterThan(0.33);
    expect(ratio).toBeLessThan(0.47);
  });
  it("오답노트 퀴즈에도 같은 규칙", () => {
    const w = { ...WORDS[0], cards: { ...WORDS[0].cards, meaning_hanzi: { ...WORDS[0].cards.meaning_hanzi, note: { inNote: true, wrongCount: 1, rightStreak: 0, lastWrongAt: null } } } };
    const s = newNoteSession([w, ...WORDS.slice(1)], NOW, seeded(9), false, { example: 0, write: 100 })!;
    expect(s.questions[0].write).toBe(true);
  });
});

describe("쓰기 채점", () => {
  it("쓰기 칸 글자는 한자만", () => {
    expect(writeChars("太~了")).toEqual(["太", "了"]);
  });
  it("자주 쓰는 글자 중 상위 3개 안에 정답이 있으면 정답", () => {
    expect(matchesTarget(["旒", "旖", "褟", "旗"], "旗")).toBe(true); // 드문 글자는 건너뛴다
    expect(matchesTarget(["强", "盈", "葡", "蛋"], "蛋")).toBe(false);
    expect(bestGuess(["旒", "旗"], "旗")).toBe("旗");
  });
  it("넘기면(빈 답) 오답", () => {
    const s = { questions: [{}], index: 0, current: null } as unknown as Session;
    expect(gradeWritten(s, "", true).current).toEqual({ correct: false, answer: "" });
    expect(gradeWritten(s, "旗袍", true).current).toEqual({ correct: true, answer: "旗袍" });
  });
});

describe("획수 제한 (20절)", () => {
  it("글자 하나라도 최대 획수를 넘으면 쓰기로 내지 않는다", async () => {
    const { withinStrokes } = await import("@/lib/quiz");
    const { strokeCount } = await import("@/lib/stroke-counts");
    expect(strokeCount("大")).toBe(3);
    expect(strokeCount("旗")).toBe(14);
    expect(withinStrokes(["旗", "袍"], 13)).toBe(false);
    expect(withinStrokes(["旗", "袍"], 14)).toBe(true);
    expect(withinStrokes(["旗", "袍"])).toBe(true);
    expect(withinStrokes(["𠀀"], 5)).toBe(true); // 획수를 모르는 글자는 막지 않음
  });
  it("설정 21(제한 없음)은 Infinity", async () => {
    const { strokeLimitOf, loadSettings } = await import("@/lib/settings");
    expect(strokeLimitOf(21)).toBe(Infinity);
    expect(strokeLimitOf(12)).toBe(12);
    expect(loadSettings({ getItem: () => JSON.stringify({ writeMaxStrokes: 3 }), setItem() {} }).writeMaxStrokes).toBe(5);
  });
});

describe("기본 예문 (단어당 3개)", () => {
  it("102단어 모두 예문 3개, 서로 다르고 빈칸이 생긴다", () => {
    const keys = Object.keys(WORD_EXAMPLES);
    expect(keys).toHaveLength(102);
    for (const k of keys) {
      const exs = WORD_EXAMPLES[k];
      expect(exs, k).toHaveLength(3);
      expect(new Set(exs.map((e) => e.zh)).size, k).toBe(3);
      for (const e of exs) expect(blankSentence(e.zh, k), `${k}: ${e.zh}`).toBeTruthy();
    }
  });
});

describe("예전 설정 옮기기", () => {
  it("speechRate만 있으면 화면 배율로 바꾼다", async () => {
    const { loadSettings, speechRateOf } = await import("@/lib/settings");
    const load = (o: object) => loadSettings({ getItem: () => JSON.stringify(o), setItem() {} });
    expect(load({ speechRate: 0.7 }).speechSpeed).toBe(1);
    expect(load({ speechRate: 0.4 }).speechSpeed).toBe(0.5);
    expect(load({ speechRate: 1.2 }).speechSpeed).toBe(2);
    expect(speechRateOf(load({ speechRate: 0.55 }).speechSpeed)).toBeCloseTo(0.55, 1);
    expect(load({ speechRate: 0.4, speechSpeed: 1.5 }).speechSpeed).toBe(1.5);
  });
});
