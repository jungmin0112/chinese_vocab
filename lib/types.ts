/** 공통 타입 (설계문서 13절). */

export type Direction = "hanzi_meaning" | "pinyin_meaning" | "hanzi_pinyin";
export const DIRECTIONS: readonly Direction[] = ["hanzi_meaning", "pinyin_meaning", "hanzi_pinyin"];

export type Rating = "again" | "hard" | "good" | "easy";

/** FSRS 학습 상태. 파이썬 fsrs 6.3.2의 State와 같은 값. */
export enum CardState {
  Learning = 1,
  Review = 2,
  Relearning = 3,
}

/** FSRS 카드 (파이썬 fsrs Card와 같은 칸). DB에는 날짜를 ISO 문자열로 저장한다. */
export interface FsrsCard {
  state: CardState;
  step: number | null;
  stability: number | null;
  difficulty: number | null;
  due: Date;
  lastReview: Date | null;
}

export interface CardRecord {
  card: FsrsCard | null; // null이면 신규
  due: Date | null;
  askedCount: number;
  askedDate: string | null; // "2026-12-01" (한국 날짜)
  lastRating: Rating | null;
}

export interface Word {
  id: string;
  hanzi: string;
  pinyin: string;
  meanings: string[];
  unitIds: string[];
  createdAt: string; // ISO 시각. 단어 표는 등록순
  cards: Record<Direction, CardRecord>;
}

export interface Unit {
  id: string;
  name: string;
}

export interface CardRef {
  wordId: string;
  direction: Direction;
}

export type UnitFilter = Record<string, "include" | "exclude">;

export type Result<T> = { ok: true; value: T } | { ok: false; error: string };
