/**
 * 이어풀기용 브라우저 임시 저장 (설계문서 13절). localStorage를 쓰고, 못 쓰면 조용히 넘어간다.
 * 퀴즈 탭에서 마지막으로 고른 방향도 여기에 기억한다.
 */
import type { Session } from "./quiz";
import { DIRECTIONS, type Direction } from "./types";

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

/** 고른 방향들 (카드 순서로 정렬). 처음엔 퀴즈 탭에서 마지막으로 고른 방향 하나(섞기였으면 병음→뜻). */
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
  const choice = loadDirectionChoice(store);
  return [choice === "mix" ? "pinyin_meaning" : choice];
}
