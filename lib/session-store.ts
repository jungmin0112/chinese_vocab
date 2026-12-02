/**
 * 이어풀기용 브라우저 임시 저장 (설계문서 13절). localStorage를 쓰고, 못 쓰면 조용히 넘어간다.
 * 퀴즈 탭에서 마지막으로 고른 방향도 여기에 기억한다.
 */
import type { Session } from "./quiz";
import { DIRECTION_SIDES, DIRECTIONS, type Direction, type Side, type UnitFilter } from "./types";

export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function defaultStore(): KeyValueStore | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

const sessionKey = (userId: string) => `quizSession:${userId}`;
const DIRECTION_KEY = "quizDirection";

export function saveSession(userId: string, session: Session, store = defaultStore()): void {
  try {
    store?.setItem(sessionKey(userId), JSON.stringify(session));
  } catch {
    // 저장 공간이 없거나 막혀 있으면 이어풀기만 안 된다
  }
}

/** 저장된 퀴즈. 없거나, 깨졌거나, 만든 날(한국 날짜)이 오늘이 아니면 null(그리고 지운다). */
export function loadSession(userId: string, todayKst: string, store = defaultStore()): Session | null {
  try {
    const raw = store?.getItem(sessionKey(userId));
    if (!raw) return null;
    const session = JSON.parse(raw) as Session;
    if (!session || session.startedDate !== todayKst || !Array.isArray(session.questions)) {
      store?.removeItem(sessionKey(userId));
      return null;
    }
    return session;
  } catch {
    return null;
  }
}

export function clearSession(userId: string, store = defaultStore()): void {
  try {
    store?.removeItem(sessionKey(userId));
  } catch {
    // 무시
  }
}

export type DirectionChoice = Direction | "mix";

/** "mix"(섞기)는 여섯 방향 모두. */
export function directionsOf(choice: DirectionChoice): Direction[] {
  return choice === "mix" ? [...DIRECTIONS] : [choice];
}

export function saveDirectionChoice(choice: DirectionChoice, store = defaultStore()): void {
  try {
    store?.setItem(DIRECTION_KEY, choice);
  } catch {
    // 무시
  }
}

/** 마지막으로 고른 방향. 처음엔 병음→뜻. */
export function loadDirectionChoice(store = defaultStore()): DirectionChoice {
  try {
    const value = store?.getItem(DIRECTION_KEY);
    if (value === "mix" || (DIRECTIONS as readonly string[]).includes(value ?? "")) return value as DirectionChoice;
  } catch {
    // 무시
  }
  return "pinyin_meaning";
}

/** 단어 표에 쿨 칸을 보여 줄 방향들 (7절, 다중 선택). 이 기기에 기억한다. */
const TABLE_DIRECTIONS_KEY = "wordTableDirections";

export function saveTableDirections(directions: Direction[], store = defaultStore()): void {
  try {
    store?.setItem(TABLE_DIRECTIONS_KEY, JSON.stringify(directions));
  } catch {
    // 무시
  }
}

/** 고른 방향들 (카드 순서로 정렬). 처음엔 퀴즈 탭에서 고른 방향 하나(랜덤이 섞였으면 병음→뜻). */
export function loadTableDirections(store = defaultStore()): Direction[] {
  try {
    const raw = store?.getItem(TABLE_DIRECTIONS_KEY);
    if (raw) {
      const list = JSON.parse(raw);
      if (Array.isArray(list)) return DIRECTIONS.filter((d) => list.includes(d));
    }
  } catch {
    // 무시
  }
  // 퀴즈 탭 방향 칸이 한 방향이면 그 방향, 아니면(랜덤 섞임) 병음→뜻
  const fromQuiz = directionsOfSlots(loadQuizSlots(store));
  return fromQuiz.length === 1 ? fromQuiz : ["pinyin_meaning"];
}

/**
 * 퀴즈 탭의 방향 칸: [문제] ⇨ [정답]. 빈칸은 "아무거나"라서
 * 둘 다 비면 6방향 섞기, 한 칸만 채우면 그 성분이 든 2방향 섞기, 둘 다 채우면 한 방향.
 */
export interface QuizSlots {
  from: Side | null;
  to: Side | null;
}
const SLOTS_KEY = "quizSlots";
const SIDES: Side[] = ["hanzi", "pinyin", "meaning"];

export function directionsOfSlots(slots: QuizSlots): Direction[] {
  return DIRECTIONS.filter((d) => {
    const [from, to] = DIRECTION_SIDES[d];
    return (!slots.from || slots.from === from) && (!slots.to || slots.to === to);
  });
}

/** 성분 하나를 칸에 넣는다. 다른 칸에 있던 같은 성분은 빼고, 넣을 칸에 있던 성분은 그 빈자리로 옮긴다(맞바꿈). */
export function placeSide(slots: QuizSlots, side: Side, slot: keyof QuizSlots): QuizSlots {
  const other: keyof QuizSlots = slot === "from" ? "to" : "from";
  if (slots[slot] === side) return slots;
  const next = { ...slots, [slot]: side };
  if (slots[other] === side) next[other] = slots[slot];
  return next;
}

export function saveQuizSlots(slots: QuizSlots, store = defaultStore()): void {
  try {
    store?.setItem(SLOTS_KEY, JSON.stringify(slots));
  } catch {
    // 무시
  }
}

/** 저장된 방향 칸. 없으면 예전 방향 선택(quizDirection)에서 옮긴다. 처음엔 병음 ⇨ 뜻. */
export function loadQuizSlots(store = defaultStore()): QuizSlots {
  const side = (v: unknown): Side | null => (SIDES.includes(v as Side) ? (v as Side) : null);
  try {
    const raw = store?.getItem(SLOTS_KEY);
    if (raw) {
      const v = JSON.parse(raw);
      const slots = { from: side(v?.from), to: side(v?.to) };
      if (!slots.from || slots.from !== slots.to) return slots;
    }
  } catch {
    // 무시
  }
  const choice = loadDirectionChoice(store);
  if (choice === "mix") return { from: null, to: null };
  const [from, to] = DIRECTION_SIDES[choice];
  return { from, to };
}

/** 퀴즈 탭 단원 필터 (5절). 새로고침하거나 나갔다 와도 유지되도록 이 기기에 기억한다. */
const FILTER_KEY = "quizFilter";

export function saveQuizFilter(filter: UnitFilter, store = defaultStore()): void {
  try {
    store?.setItem(FILTER_KEY, JSON.stringify(filter));
  } catch {
    // 무시
  }
}

/** 기억한 필터. 지금 있는 단원(unitIds)만 남긴다 — 지워진 단원이 '포함'으로 남아 아무 단어도 안 나오는 일을 막는다. */
export function loadQuizFilter(unitIds: string[], store = defaultStore()): UnitFilter {
  try {
    const raw = store?.getItem(FILTER_KEY);
    if (!raw) return {};
    const saved = JSON.parse(raw) as Record<string, unknown>;
    const out: UnitFilter = {};
    for (const id of unitIds) {
      const v = saved?.[id];
      if (v === "include" || v === "exclude") out[id] = v;
    }
    return out;
  } catch {
    return {};
  }
}
