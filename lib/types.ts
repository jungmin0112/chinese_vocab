/** 공통 타입 (설계문서 13절). */

/** 문제 → 정답 방향 6개 (설계문서 5절). 간화자·병음·뜻을 서로 모두 잇는다. */
export type Direction =
  | "hanzi_meaning"
  | "pinyin_meaning"
  | "hanzi_pinyin"
  | "meaning_hanzi"
  | "meaning_pinyin"
  | "pinyin_hanzi";
/** 카드 순서 (신규 카드 순서, 요약 보기의 점 순서). 처음 3개는 12/1 설계 그대로. */
export const DIRECTIONS: readonly Direction[] = [
  "hanzi_meaning",
  "pinyin_meaning",
  "hanzi_pinyin",
  "meaning_hanzi",
  "meaning_pinyin",
  "pinyin_hanzi",
];

/** 단어의 세 성분. */
export type Side = "hanzi" | "pinyin" | "meaning";
/** 방향의 [문제 성분, 정답 성분]. */
export const DIRECTION_SIDES: Record<Direction, [Side, Side]> = {
  hanzi_meaning: ["hanzi", "meaning"],
  pinyin_meaning: ["pinyin", "meaning"],
  hanzi_pinyin: ["hanzi", "pinyin"],
  meaning_hanzi: ["meaning", "hanzi"],
  meaning_pinyin: ["meaning", "pinyin"],
  pinyin_hanzi: ["pinyin", "hanzi"],
};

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

/** 오답노트 기록 (설계문서 17절). 방향별 카드마다 따로 둔다. */
export interface WrongNote {
  inNote: boolean; // 지금 오답노트에 있는지
  wrongCount: number; // 오답노트에 들어간 횟수 (누적)
  rightStreak: number; // 오답노트에 들어간 뒤 연속 정답 수. 2가 되면 빠진다
  lastWrongAt: string | null; // 마지막으로 틀린 시각 (ISO)
}

export const EMPTY_NOTE: WrongNote = { inNote: false, wrongCount: 0, rightStreak: 0, lastWrongAt: null };

export interface CardRecord {
  card: FsrsCard | null; // null이면 신규
  due: Date | null;
  askedCount: number;
  askedDate: string | null; // "2026-12-01" (한국 날짜)
  lastRating: Rating | null;
  note: WrongNote;
}

/** 예문 (설계문서 19절). 병음은 성조 기호, 문장 부호 포함. */
export interface Example {
  zh: string;
  pinyin: string;
  ko: string;
}

export interface Word {
  id: string;
  hanzi: string;
  pinyin: string;
  meanings: string[];
  /** 사용자가 직접 넣은 예문. 비면 교과서 단어는 기본 예문을 보여 준다. */
  examples: Example[];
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
