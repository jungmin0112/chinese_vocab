/** 영어 단어장 test_quiz_review.py의 퀴즈 테스트를 옮긴 것 + 3방향·필터·이어풀기. */
import { describe, expect, it } from "vitest";
import {
  chooseMode,
  currentQuestion,
  cycleFilter,
  dropDeleted,
  filterWords,
  grade,
  gradeCurrent,
  isFinished,
  makeChoices,
  makeQuestions,
  newSession,
  pickRating,
  rateCurrent,
  summarize,
  type Question,
  type Session,
} from "@/lib/quiz";
import {
  clearSession,
  directionsOf,
  loadDirectionChoice,
  loadSession,
  saveDirectionChoice,
  saveSession,
  type KeyValueStore,
} from "@/lib/session-store";
import { DIRECTIONS, type CardRef, type Direction, type Word } from "@/lib/types";
import { at, makeWord, min } from "./helpers";

const NOW = new Date("2026-11-28T03:00:00Z");
const seeded = (seed: number) => {
  let s = seed;
  return () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
};

function word(id: string, hanzi: string, pinyin: string, meanings: string[], unitIds: string[] = []): Word {
  return { ...makeWord(id, {}, meanings), hanzi, pinyin, unitIds };
}
const shortQ = (direction: Direction, answers: string[]): Question => ({
  type: "short",
  ref: { wordId: "x", direction },
  prompt: "",
  answers,
});

const FIVE = [
  word("apple", "苹果", "píng guǒ", ["사과"]),
  word("book", "书", "shū", ["책"]),
  word("run", "跑", "pǎo", ["달리다", "뛰다"]),
  word("water", "水", "shuǐ", ["물"]),
  word("school", "学校", "xué xiào", ["학교"]),
];

describe("주관식 채점 (check_answer)", () => {
  const q = (answers: string[]) => shortQ("pinyin_meaning", answers);
  it("정확히 같으면 정답, 띄어쓰기 무시, 여러 뜻 중 하나", () => {
    expect(grade(q(["사과"]), "사과")).toBe(true);
    expect(grade(q(["달려 가다"]), "달려가다")).toBe(true);
    expect(grade(q(["달려가다"]), "  달려 가다 ")).toBe(true);
    expect(grade(q(["달리다", "뛰다"]), "뛰다")).toBe(true);
  });
  it("빈 답, 등록되지 않은 동의어는 오답", () => {
    expect(grade(q(["사과"]), "")).toBe(false);
    expect(grade(q(["사과"]), "   ")).toBe(false);
    expect(grade(q(["달리다"]), "뛰다")).toBe(false);
  });
  it("병음 주관식은 성조까지 맞아야 하고 숫자 입력도 정답", () => {
    const p = shortQ("hanzi_pinyin", ["nǐ hǎo"]);
    expect(grade(p, "nǐ hǎo")).toBe(true);
    expect(grade(p, "ni3 hao3")).toBe(true);
    expect(grade(p, "ni hao")).toBe(false);
    expect(grade(p, "ni2 hao3")).toBe(false);
    expect(grade(p, "")).toBe(false);
  });
});

describe("객관식 (make_choices)", () => {
  it("단어가 4개 이상이면 객관식", () => {
    expect(chooseMode(4)).toBe("choice");
    expect(chooseMode(3)).toBe("short");
  });

  it("보기는 4개이고 정답이 하나 들어 있다", () => {
    const made = makeChoices(FIVE[2], "hanzi_meaning", FIVE, seeded(1))!;
    expect(made.choices).toHaveLength(4);
    expect(new Set(made.choices).size).toBe(4);
    expect(made.choices.filter((c) => c === made.correct)).toHaveLength(1);
    expect(["달리다", "뛰다"]).toContain(made.correct);
  });

  it("오답 보기에 같은 단어의 다른 뜻이 들어가지 않는다", () => {
    for (let seed = 1; seed <= 30; seed++) {
      const made = makeChoices(FIVE[2], "pinyin_meaning", FIVE, seeded(seed))!;
      const others = made.choices.filter((c) => c !== made.correct);
      expect(others).not.toContain("달리다");
      expect(others).not.toContain("뛰다");
    }
  });

  it("다른 뜻이 모자라면 주관식으로 바꾼다", () => {
    const same = [0, 1, 2, 3].map((i) => word(`w${i}`, "字", `zi${i}`, ["같은뜻"]));
    expect(makeChoices(same[0], "hanzi_meaning", same, seeded(1))).toBeNull();
    const qs = makeQuestions(same.map((w) => ({ wordId: w.id, direction: "hanzi_meaning" as const })), same, seeded(1));
    expect(qs.every((q) => q.type === "short")).toBe(true);
  });

  it("단어가 3개 이하면 전부 주관식, 충분하면 전부 객관식", () => {
    const refs = (ws: Word[]) => ws.map((w) => ({ wordId: w.id, direction: "pinyin_meaning" as const }));
    expect(makeQuestions(refs(FIVE.slice(0, 3)), FIVE.slice(0, 3), seeded(1)).every((q) => q.type === "short")).toBe(true);
    expect(makeQuestions(refs(FIVE), FIVE, seeded(1)).every((q) => q.type === "choice")).toBe(true);
  });

  it("객관식 채점", () => {
    const q: Question = {
      type: "choice",
      ref: { wordId: "apple", direction: "pinyin_meaning" },
      prompt: "píng guǒ",
      answers: ["사과"],
      correct: "사과",
      choices: ["사과", "책", "물", "학교"],
    };
    expect(grade(q, "사과")).toBe(true);
    expect(grade(q, "책")).toBe(false);
    expect(grade(q, "")).toBe(false);
  });

  it("병음 보기는 정답 병음이고, 음절 수가 같은 것을 먼저 뽑는다", () => {
    const words = [
      word("a", "你好", "nǐ hǎo", ["안녕"]),
      word("b", "谢谢", "xiè xie", ["고마워"]),
      word("c", "学校", "xué xiào", ["학교"]),
      word("d", "老师", "lǎo shī", ["선생님"]),
      word("e", "书", "shū", ["책"]),
      word("f", "水", "shuǐ", ["물"]),
    ];
    for (let seed = 1; seed <= 20; seed++) {
      const made = makeChoices(words[0], "hanzi_pinyin", words, seeded(seed))!;
      expect(made.correct).toBe("nǐ hǎo");
      expect(made.choices.every((c) => c.split(" ").length === 2)).toBe(true);
    }
  });

  it("병음 보기가 모자라면 음절 수가 다른 병음으로 채우고, 같은 병음은 뺀다", () => {
    const words = [
      word("a", "你好", "nǐ hǎo", ["안녕"]),
      word("a2", "妳好", "nǐ hǎo", ["안녕2"]),
      word("e", "书", "shū", ["책"]),
      word("f", "水", "shuǐ", ["물"]),
      word("g", "火", "huǒ", ["불"]),
    ];
    const made = makeChoices(words[0], "hanzi_pinyin", words, seeded(3))!;
    expect(made.choices.filter((c) => c === "nǐ hǎo")).toHaveLength(1);
    expect(made.choices).toHaveLength(4);
  });
});

describe("3방향 문제의 질문과 정답", () => {
  const w = word("w", "你好", "nǐ hǎo", ["안녕하세요"]);
  const q = (direction: Direction) => makeQuestions([{ wordId: "w", direction }], [w], seeded(1))[0];
  it("병음→뜻은 병음을 묻고 뜻이 정답", () => {
    expect(q("pinyin_meaning")).toMatchObject({ prompt: "nǐ hǎo", answers: ["안녕하세요"] });
  });
  it("간화자→뜻은 간화자를 묻고 뜻이 정답", () => {
    expect(q("hanzi_meaning")).toMatchObject({ prompt: "你好", answers: ["안녕하세요"] });
  });
  it("간화자→병음은 간화자를 묻고 병음이 정답", () => {
    expect(q("hanzi_pinyin")).toMatchObject({ prompt: "你好", answers: ["nǐ hǎo"] });
  });
});

describe("평가와 집계", () => {
  it("결과 집계", () => {
    expect(summarize([{ correct: true }, { correct: false }, { correct: true }])).toEqual({ total: 3, correct: 2, wrong: 1 });
  });
  it("자기평가 기본값", () => {
    expect(pickRating(false)).toBe("again");
    expect(pickRating(false, "easy")).toBe("again");
    expect(pickRating(true)).toBe("good");
    expect(pickRating(true, "hard")).toBe("hard");
    expect(pickRating(true, "easy")).toBe("easy");
    expect(pickRating(true, "again")).toBe("again");
  });
});

describe("단원 필터 (5절)", () => {
  const words = [
    word("a", "一", "yī", ["일"], ["u1"]),
    word("b", "二", "èr", ["이"], ["u2"]),
    word("c", "三", "sān", ["삼"], ["u1", "u2"]),
    word("d", "四", "sì", ["사"], []),
  ];
  const ids = (ws: Word[]) => ws.map((w) => w.id);
  it("아무것도 누르지 않으면 전체", () => {
    expect(ids(filterWords(words, {}))).toEqual(["a", "b", "c", "d"]);
  });
  it("포함 단원만", () => {
    expect(ids(filterWords(words, { u1: "include" }))).toEqual(["a", "c"]);
  });
  it("제외만 있으면 전체에서 제외 단원을 뺀다", () => {
    expect(ids(filterWords(words, { u2: "exclude" }))).toEqual(["a", "d"]);
  });
  it("포함 우선: 포함·제외 단원에 모두 속하면 남는다", () => {
    expect(ids(filterWords(words, { u1: "include", u2: "exclude" }))).toEqual(["a", "c"]);
  });
  it("포함이 켜져 있으면 제외는 결과에 영향이 없다", () => {
    expect(ids(filterWords(words, { u1: "include", u2: "exclude" }))).toEqual(ids(filterWords(words, { u1: "include" })));
  });
  it("버튼: 중립 → 포함 → 제외 → 중립", () => {
    let f = cycleFilter({}, "u1");
    expect(f).toEqual({ u1: "include" });
    f = cycleFilter(f, "u1");
    expect(f).toEqual({ u1: "exclude" });
    expect(cycleFilter(f, "u1")).toEqual({});
  });
});

describe("퀴즈 한 판의 진행", () => {
  const two = () => [word("apple", "苹果", "píng guǒ", ["사과"]), word("book", "书", "shū", ["책"])];

  it("낼 카드가 없으면 세션도 없다", () => {
    expect(newSession([], { mode: "basic", directions: ["pinyin_meaning"], now: NOW })).toBeNull();
  });

  it("한 판 진행 (주관식, 오답은 Again)", () => {
    const started = newSession(two(), { mode: "basic", directions: ["pinyin_meaning"], now: NOW, rng: seeded(1) })!;
    let { session, words } = started;
    expect(session.questions).toHaveLength(2);
    expect(started.asked).toHaveLength(2);
    expect(words[0].cards.pinyin_meaning.askedCount).toBe(1);
    while (!isFinished(session)) {
      const q = currentQuestion(session);
      session = gradeCurrent(session, q.ref.wordId === "apple" ? "사과" : "틀림");
      ({ session, words } = rateCurrent(session, words, "easy", NOW));
    }
    const by = Object.fromEntries(session.results.map((r) => [r.ref.wordId, r]));
    expect(by.apple).toMatchObject({ correct: true, rating: "easy" });
    expect(by.book).toMatchObject({ correct: false, rating: "again", nextDue: "5분 뒤" });
    expect(words.every((w) => w.cards.pinyin_meaning.card !== null)).toBe(true);
  });

  it("틀린 카드는 다음 판에 5분 뒤부터 다시 나온다", () => {
    let { session, words } = newSession(two(), { mode: "basic", directions: ["pinyin_meaning"], now: NOW })!;
    for (let i = 0; i < 2; i++) {
      session = gradeCurrent(session, "틀림");
      ({ session, words } = rateCurrent(session, words, "good", NOW));
    }
    expect(newSession(words, { mode: "basic", directions: ["pinyin_meaning"], now: at(NOW, min(4)) })).toBeNull();
    expect(newSession(words, { mode: "basic", directions: ["pinyin_meaning"], now: at(NOW, min(5)) })!.session.questions).toHaveLength(2);
  });

  it("퀴즈 도중 지운 단어는 기록을 건너뛴다", () => {
    let { session, words } = newSession(two(), { mode: "basic", directions: ["pinyin_meaning"], now: NOW })!;
    const id = currentQuestion(session).ref.wordId;
    session = gradeCurrent(session, "아무거나");
    words = words.filter((w) => w.id !== id);
    const rated = rateCurrent(session, words, "good", NOW);
    expect(rated.saved).toBeNull();
    expect(rated.session.results[0].nextDue).toBe("-");
    expect(rated.session.index).toBe(1);
  });

  it("신규 퀴즈 세션은 신규만 골라 출제 횟수를 올린다", () => {
    const six = [0, 1, 2, 3, 4, 5].map((i) => word(`n${i}`, "字", `zi`, [`뜻${i}`]));
    const { session, words } = newSession(six, { mode: "new", directions: ["pinyin_meaning"], now: NOW })!;
    expect(session.questions).toHaveLength(6);
    expect(words.every((w) => w.cards.pinyin_meaning.askedCount === 1)).toBe(true);
  });

  it("같은 카드는 한 번만, 같은 단어의 다른 방향은 함께 나올 수 있다", () => {
    const { session } = newSession(FIVE, { mode: "basic", directions: [...DIRECTIONS], now: NOW })!;
    const keys = session.questions.map((q) => `${q.ref.wordId}:${q.ref.direction}`);
    expect(new Set(keys).size).toBe(keys.length);
    expect(keys).toHaveLength(15);
    expect(session.questions.filter((q) => q.ref.wordId === "apple").length).toBeGreaterThan(1);
  });

  it("필터·단원 퀴즈: 후보 단어만 출제하고, 보기는 전체 단어에서 뽑는다", () => {
    const candidates = [FIVE[0]];
    const { session } = newSession(FIVE, { mode: "basic", directions: ["pinyin_meaning"], now: NOW, candidates, rng: seeded(2) })!;
    expect(session.questions).toHaveLength(1);
    expect(session.questions[0].type).toBe("choice");
  });
});

describe("이어풀기 (session-store)", () => {
  const memory = (): KeyValueStore & { data: Map<string, string> } => {
    const data = new Map<string, string>();
    return {
      data,
      getItem: (k) => data.get(k) ?? null,
      setItem: (k, v) => void data.set(k, v),
      removeItem: (k) => void data.delete(k),
    };
  };
  const start = () => newSession(FIVE, { mode: "basic", directions: ["pinyin_meaning"], now: NOW, rng: seeded(1) })!;

  it("저장했다 불러오면 같은 세션", () => {
    const store = memory();
    let { session } = start();
    session = gradeCurrent(session, "사과");
    saveSession("u1", session, store);
    expect(store.data.has("quizSession:u1")).toBe(true);
    expect(loadSession("u1", "2026-11-28", store)).toEqual(session);
    expect(loadSession("u2", "2026-11-28", store)).toBeNull();
  });

  it("만든 날이 바뀌면 버린다", () => {
    const store = memory();
    saveSession("u1", start().session, store);
    expect(loadSession("u1", "2026-11-29", store)).toBeNull();
    expect(store.data.size).toBe(0);
  });

  it("지우기, 깨진 값", () => {
    const store = memory();
    saveSession("u1", start().session, store);
    clearSession("u1", store);
    expect(loadSession("u1", "2026-11-28", store)).toBeNull();
    store.setItem("quizSession:u1", "{broken");
    expect(loadSession("u1", "2026-11-28", store)).toBeNull();
  });

  it("저장소를 못 쓰면 조용히 넘어간다", () => {
    const broken: KeyValueStore = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
      removeItem: () => {
        throw new Error("blocked");
      },
    };
    expect(() => saveSession("u1", start().session, broken)).not.toThrow();
    expect(loadSession("u1", "2026-11-28", broken)).toBeNull();
    expect(loadDirectionChoice(broken)).toBe("pinyin_meaning");
  });

  it("이어서 풀 때 그사이 삭제된 단어의 문제는 건너뛴다", () => {
    let { session, words } = start();
    session = gradeCurrent(session, "x");
    ({ session, words } = rateCurrent(session, words, "good", NOW));
    const done = session.questions[0];
    const removed = session.questions[2].ref.wordId;
    const kept = dropDeleted(session, words.filter((w) => w.id !== removed && w.id !== done.ref.wordId));
    expect(kept.questions).toHaveLength(session.questions.length - 1);
    expect(kept.questions[0]).toEqual(done); // 이미 푼 문제는 그대로
    expect(kept.questions.some((q: Question) => q.ref.wordId === removed)).toBe(false);
  });

  it("마지막으로 고른 방향을 기억한다 (처음엔 병음→뜻)", () => {
    const store = memory();
    expect(loadDirectionChoice(store)).toBe("pinyin_meaning");
    saveDirectionChoice("mix", store);
    expect(loadDirectionChoice(store)).toBe("mix");
    expect(directionsOf("mix")).toEqual([...DIRECTIONS]);
    expect(directionsOf("hanzi_pinyin")).toEqual(["hanzi_pinyin"]);
    store.setItem("quizDirection", "weird");
    expect(loadDirectionChoice(store)).toBe("pinyin_meaning");
  });
});

// 타입만 쓰는 import가 지워지지 않도록
export type _T = Session | CardRef;
