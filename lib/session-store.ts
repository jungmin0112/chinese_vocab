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

/** 단어 표 보기 방식 (7절): 방향별 보기(방향 하나) 또는 요약 보기. */
export type TableView = { kind: "direction"; direction: Direction } | { kind: "summary" };
const TABLE_VIEW_KEY = "wordTableView";

export function saveTableView(view: TableView, store = defaultStore()): void {
  try {
    store?.setItem(TABLE_VIEW_KEY, view.kind === "summary" ? "summary" : view.direction);
  } catch {
    // 무시
  }
}

/** 고른 보기 방식. 처음엔 퀴즈 탭에서 마지막으로 고른 방향(섞기였으면 병음→뜻)의 방향별 보기. */
export function loadTableView(store = defaultStore()): TableView {
  try {
    const value = store?.getItem(TABLE_VIEW_KEY);
    if (value === "summary") return { kind: "summary" };
    if ((DIRECTIONS as readonly string[]).includes(value ?? "")) return { kind: "direction", direction: value as Direction };
  } catch {
    // 무시
  }
  const choice = loadDirectionChoice(store);
  return { kind: "direction", direction: choice === "mix" ? "pinyin_meaning" : choice };
}
