/** 오답노트 (설계문서 17절): 넣기·빼기 조건, 정렬, 오답노트 퀴즈. */
import { describe, expect, it } from "vitest";
import { currentQuestion, gradeCurrent, isFinished, newNoteSession, newSession, rateCurrent } from "@/lib/quiz";
import { EMPTY_NOTE, type Direction, type Word, type WrongNote } from "@/lib/types";
import { DEFAULT_SENSITIVITY, isMiss, noteEntries, noteWords, recordAnswer, removeFromNote } from "@/lib/wrong-note";
import { emptyRec, makeWord } from "./helpers";

const NOW = new Date("2026-12-06T03:00:00Z");
const S = DEFAULT_SENSITIVITY;

function word(id: string, hanzi: string, pinyin: string, meaning: string): Word {
  return { ...makeWord(id, {}, [meaning]), hanzi, pinyin };
}
const FIVE = () => [
  word("apple", "苹果", "píng guǒ", "사과"),
  word("book", "书", "shū", "책"),
  word("run", "跑", "pǎo", "달리다"),
  word("water", "水", "shuǐ", "물"),
  word("big", "大", "dà", "크다"),
];
function withNote(w: Word, direction: Direction, note: Partial<WrongNote>): Word {
  return { ...w, cards: { ...w.cards, [direction]: { ...emptyRec(), note: { ...EMPTY_NOTE, inNote: true, ...note } } } };
}

describe("노트에 넣는 조건 (민감도)", () => {
  it("오답은 언제나, Again은 기본 포함, Hard는 기본 제외", () => {
    expect(isMiss(false, "again", { again: false, hard: false })).toBe(true);
    expect(isMiss(true, "again", S)).toBe(true);
    expect(isMiss(true, "hard", S)).toBe(false);
    expect(isMiss(true, "good", S)).toBe(false);
  });
  it("설정으로 Again을 빼고 Hard를 넣을 수 있다", () => {
    const s = { again: false, hard: true };
    expect(isMiss(true, "again", s)).toBe(false);
    expect(isMiss(true, "hard", s)).toBe(true);
  });
});

describe("노트 기록", () => {
  it("틀리면 넣고 횟수를 올리고, 2번 연속 맞히면 뺀다", () => {
    let n = recordAnswer(EMPTY_NOTE, true, NOW);
    expect(n).toMatchObject({ inNote: true, wrongCount: 1, rightStreak: 0, lastWrongAt: NOW.toISOString() });
    n = recordAnswer(n, false, NOW);
    expect(n).toMatchObject({ inNote: true, rightStreak: 1 });
    n = recordAnswer(n, true, NOW);
    expect(n).toMatchObject({ inNote: true, wrongCount: 2, rightStreak: 0 });
    n = recordAnswer(recordAnswer(n, false, NOW), false, NOW);
    expect(n).toMatchObject({ inNote: false, wrongCount: 2, rightStreak: 0 });
  });
  it("[빼기]는 오답 횟수를 남긴다", () => {
    expect(removeFromNote({ inNote: true, wrongCount: 3, rightStreak: 1, lastWrongAt: null })).toMatchObject({ inNote: false, wrongCount: 3 });
  });
  it("오답 많은 순, 같으면 최근에 틀린 순", () => {
    const [a, b, c] = FIVE();
    const words = [
      withNote(a, "hanzi_meaning", { wrongCount: 1, lastWrongAt: "2026-12-05T00:00:00Z" }),
      withNote(b, "pinyin_meaning", { wrongCount: 3, lastWrongAt: "2026-12-01T00:00:00Z" }),
      withNote(c, "hanzi_pinyin", { wrongCount: 1, lastWrongAt: "2026-12-06T00:00:00Z" }),
    ];
    expect(noteEntries(words).map((e) => e.word.id)).toEqual(["book", "run", "apple"]);
    expect(noteWords(words, ["hanzi_meaning", "hanzi_pinyin"]).map((w) => w.id)).toEqual(["run", "apple"]);
  });
});

describe("퀴즈와 노트", () => {
  it("일반 퀴즈에서 넘긴 문제는 노트에 들어간다", () => {
    let { session, words } = newSession(FIVE(), { mode: "basic", directions: ["pinyin_meaning"], now: NOW })!;
    session = gradeCurrent(session, ""); // 넘기기
    const id = currentQuestion(session).ref.wordId;
    ({ session, words } = rateCurrent(session, words, "", NOW));
    expect(words.find((w) => w.id === id)!.cards.pinyin_meaning.note).toMatchObject({ inNote: true, wrongCount: 1 });
  });

  it("오답노트 퀴즈는 노트 카드를 각자 방향으로 내고, 정답은 Hard·오답은 Again이며 출제 횟수를 올리지 않는다", () => {
    const [a, b, ...rest] = FIVE();
    const start = [withNote(a, "hanzi_pinyin", { wrongCount: 1 }), withNote(b, "meaning_hanzi", { wrongCount: 2 }), ...rest];
    let session = newNoteSession(start, NOW)!;
    let words = start;
    expect(session.kind).toBe("note");
    expect(session.questions.map((q) => `${q.ref.wordId}:${q.ref.direction}`).sort()).toEqual(["apple:hanzi_pinyin", "book:meaning_hanzi"]);
    while (!isFinished(session)) {
      const q = currentQuestion(session);
      session = gradeCurrent(session, q.ref.wordId === "book" ? q.correct : "틀림");
      ({ session, words } = rateCurrent(session, words, "easy", NOW));
    }
    expect(Object.fromEntries(session.results.map((r) => [r.ref.wordId, r.rating]))).toEqual({ book: "hard", apple: "again" });
    const book = words.find((w) => w.id === "book")!.cards.meaning_hanzi;
    expect(book.askedCount).toBe(0);
    expect(book.note).toMatchObject({ inNote: true, rightStreak: 1 });
    expect(words.find((w) => w.id === "apple")!.cards.hanzi_pinyin.note.wrongCount).toBe(2);
  });

  it("노트가 비면 오답노트 퀴즈도 없다", () => {
    expect(newNoteSession(FIVE(), NOW)).toBeNull();
  });
});

describe("설정 저장", () => {
  const mem = () => {
    const m = new Map<string, string>();
    return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
  };
  it("없으면 기본값, 저장한 값은 그대로, 깨진 값은 기본값", async () => {
    const { loadSettings, saveSettings, DEFAULT_SETTINGS } = await import("@/lib/settings");
    const store = mem();
    expect(loadSettings(store)).toEqual(DEFAULT_SETTINGS);
    const custom = { noteSensitivity: { again: false, hard: true }, noteDirections: ["hanzi_pinyin" as const], homeSlots: { from: "pinyin" as const, to: null }, theme: "system" as const, haptics: false, fakeChoices: false, speechSpeed: 1.5, exampleRatio: 0, writeRatio: 100, writeMaxStrokes: 12, quizWritePass: 75, practicePartPass: 30, quizDockHidden: true, autoRating: "easy" as const, tabOrder: ["quiz" as const, "notes" as const, "words" as const, "social" as const] };
    saveSettings(custom, store);
    expect(loadSettings(store)).toEqual(custom);
    store.setItem("settings", JSON.stringify({ theme: "보라", haptics: "네", quizDockHidden: 1, autoRating: "again" }));
    expect(loadSettings(store)).toMatchObject({ quizDockHidden: false, autoRating: "good", theme: "light", haptics: true, speechSpeed: 1, exampleRatio: 40, writeRatio: 30, quizWritePass: 60, practicePartPass: 40 });
    store.setItem("settings", JSON.stringify({ speechSpeed: 9, exampleRatio: 130, writeRatio: 33 }));
    expect(loadSettings(store)).toMatchObject({ speechSpeed: 2, exampleRatio: 100, writeRatio: 30 });
    store.setItem("settings", JSON.stringify({ speechSpeed: 0.1, exampleRatio: -5 }));
    expect(loadSettings(store)).toMatchObject({ speechSpeed: 0.5, exampleRatio: 0 });
    store.setItem("settings", "{깨짐");
    expect(loadSettings(store)).toEqual(DEFAULT_SETTINGS);
  });
});

describe("내보내기", () => {
  it("오답노트 기록도 카드마다 내보낸다", async () => {
    const { exportAll } = await import("@/lib/db");
    const w = withNote(word("apple", "苹果", "píng guǒ", "사과"), "hanzi_pinyin", { wrongCount: 2, rightStreak: 1, lastWrongAt: "2026-12-06T00:00:00.000Z" });
    const card = exportAll([w], []).words[0].cards.hanzi_pinyin as Record<string, unknown>;
    expect(card).toMatchObject({ in_note: true, wrong_count: 2, right_streak: 1, last_wrong_at: "2026-12-06T00:00:00.000Z" });
  });
});

describe("화면 모드", () => {
  it("기기 설정 따르기는 기기의 다크 여부를 따른다", async () => {
    const { resolveTheme } = await import("@/lib/theme");
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
    expect(resolveTheme("system", true)).toBe("dark");
    expect(resolveTheme("system", false)).toBe("light");
  });
});

describe("읽기 속도 표시 배율", () => {
  it("0.5배·1배·2배를 실제 속도 0.4·0.7·1.2로", async () => {
    const { speechRateOf } = await import("@/lib/settings");
    expect(speechRateOf(0.5)).toBeCloseTo(0.4);
    expect(speechRateOf(1)).toBeCloseTo(0.7);
    expect(speechRateOf(2)).toBeCloseTo(1.2);
    expect(speechRateOf(1.5)).toBeCloseTo(0.95);
  });
});
