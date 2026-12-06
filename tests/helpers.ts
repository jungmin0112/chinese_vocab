import { applyRating } from "@/lib/review";
import { CardState, DIRECTIONS, EMPTY_NOTE, type CardRecord, type Direction, type Rating, type Word } from "@/lib/types";

export const min = (n: number) => n * 60_000;
export const hours = (n: number) => n * 3_600_000;
export const days = (n: number) => n * 86_400_000;
export const at = (base: Date, ms: number) => new Date(base.getTime() + ms);

export function emptyRec(): CardRecord {
  return { card: null, due: null, askedCount: 0, askedDate: null, lastRating: null, note: { ...EMPTY_NOTE } };
}

let seq = 0;
/** 단어 하나 (세 방향 모두 신규). cards로 방향별 기록을 바꿀 수 있다. */
export function makeWord(id: string, cards: Partial<Record<Direction, CardRecord>> = {}, meanings = ["뜻"]): Word {
  const all = Object.fromEntries(DIRECTIONS.map((d) => [d, cards[d] ?? emptyRec()])) as Record<Direction, CardRecord>;
  return {
    id,
    hanzi: "字",
    pinyin: "zì",
    meanings,
    examples: [],
    unitIds: [],
    createdAt: new Date(Date.UTC(2026, 0, 1) + seq++ * 1000).toISOString(),
    cards: all,
  };
}

/** 복습 단계(Review)이고 복습 예정 시각이 due인 카드 기록. */
export function dueRec(due: Date): CardRecord {
  const rec = applyRating(emptyRec(), "good", at(due, -days(1)));
  const card = { ...rec.card!, due, state: CardState.Review, step: null };
  return { ...rec, card, due };
}

/** now에 막 평가한 학습 중 카드 기록. */
export function learningRec(now: Date, rating: Rating = "again"): CardRecord {
  return applyRating(emptyRec(), rating, now);
}

/** 병음→뜻 한 방향만 쓰는 영어 단어장식 단어. */
export const PM: Direction[] = ["pinyin_meaning"];
export function wordWith(id: string, rec: CardRecord): Word {
  return makeWord(id, { pinyin_meaning: rec });
}
