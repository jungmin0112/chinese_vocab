/**
 * 복습 계산과 출제 대상 고르기 (설계문서 5·6절). 순수 함수.
 * 영어 단어장 review.py를 카드(단어, 방향) 단위로 옮긴 것. FSRS 계산은 lib/fsrs.ts만 쓴다.
 */
import { newCard, Scheduler } from "./fsrs";
import { CardState, DIRECTIONS, type CardRecord, type CardRef, type Direction, type Rating, type Word } from "./types";

export const MAX_QUESTIONS = 15; // 한 번의 퀴즈에서 낼 수 있는 최대 문제 수
export const MAX_PER_DAY = 3; // 같은 카드를 하루에 낼 수 있는 최대 횟수
export const BUCKET_MINUTES = 5; // 복습 예정 시각을 이 분 단위로 묶어 '같은 시간'으로 본다
export const MAX_PER_BUCKET = 5; // 한 묶음에서 먼저 뽑는 최대 개수
const FIRST_STEP_HARD_MS = 10 * 60_000; // 학습 1단계 Hard는 10분 (FSRS 기본 계산은 12.5분)

const KST_OFFSET_MS = 9 * 3_600_000;
const MINUTE = 60_000;
const HOUR = 3_600_000;
const DAY = 86_400_000;

/** 영어 단어장 review.py와 같은 설정: 학습 5분 → 20분, 재학습 20분, fuzzing 없음. */
export const scheduler = new Scheduler({ learningStepsMinutes: [5, 20], relearningStepsMinutes: [20] });

export type Rng = () => number;

export interface DueCard extends CardRef {
  due: Date;
}

/** 한국 시간 기준 날짜 "YYYY-MM-DD". */
export function todayKst(now: Date): string {
  return new Date(now.getTime() + KST_OFFSET_MS).toISOString().slice(0, 10);
}

/** 오늘 이 카드가 몇 번 출제되었는지. 기록한 날짜가 오늘이 아니면 0. */
export function askedToday(rec: CardRecord, today: string): number {
  return rec.askedDate === today ? rec.askedCount : 0;
}

/**
 * 지금 이 카드를 낼 때가 되었는지 (하루 한도는 따지지 않는다).
 * 신규는 언제든, 학습 중은 정해진 시각이 지나면, 복습 단계는 복습일(한국 날짜)이 오늘이거나 지났으면.
 */
export function isDue(rec: CardRecord, now: Date): boolean {
  const card = rec.card;
  if (card === null) return true;
  if (card.state === CardState.Review) return todayKst(card.due) <= todayKst(now);
  return card.due.getTime() <= now.getTime();
}

export type Kind = "신규" | "학습 중" | "복습";

export function kindOf(rec: CardRecord): Kind {
  if (rec.card === null) return "신규";
  return rec.card.state === CardState.Review ? "복습" : "학습 중";
}

function* cardsOf(words: Word[], directions: readonly Direction[]) {
  for (const word of words) {
    for (const direction of directions) {
      yield { word, direction, rec: word.cards[direction] };
    }
  }
}

/**
 * 지금 낼 수 있는 카드를 (복습 카드, 신규 카드)로 나눈다.
 * 오늘 한도를 채운 카드와 낼 때가 안 된 카드는 빠진다.
 * 복습 카드는 예정 시각이 빠른 순서, 신규 카드는 단어 순서(그 안에서 방향 순서).
 */
export function availableCards(
  words: Word[],
  directions: readonly Direction[],
  now: Date,
): { due: DueCard[]; fresh: CardRef[] } {
  const today = todayKst(now);
  const due: DueCard[] = [];
  const fresh: CardRef[] = [];
  for (const { word, direction, rec } of cardsOf(words, directions)) {
    if (askedToday(rec, today) >= MAX_PER_DAY) continue;
    if (!isDue(rec, now)) continue;
    if (rec.card === null) fresh.push({ wordId: word.id, direction });
    else due.push({ wordId: word.id, direction, due: rec.card.due });
  }
  due.sort((a, b) => a.due.getTime() - b.due.getTime());
  return { due, fresh };
}

/** 지금은 아니지만 오늘 안에 다시 낼 수 있게 되는 학습 중 카드 (안내 문구용). */
export function upcomingCards(words: Word[], directions: readonly Direction[], now: Date): DueCard[] {
  const today = todayKst(now);
  const result: DueCard[] = [];
  for (const { word, direction, rec } of cardsOf(words, directions)) {
    const card = rec.card;
    if (card === null || card.state === CardState.Review) continue;
    if (card.due.getTime() <= now.getTime() || todayKst(card.due) !== today) continue;
    if (askedToday(rec, today) >= MAX_PER_DAY) continue;
    result.push({ wordId: word.id, direction, due: card.due });
  }
  return result.sort((a, b) => a.due.getTime() - b.due.getTime());
}

/** 복습 예정 시각이 몇 번째 5분 칸인지. */
export function bucketOf(due: Date): number {
  return Math.floor(due.getTime() / (BUCKET_MINUTES * MINUTE));
}

function shuffle<T>(list: T[], rng: Rng): void {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
}

/**
 * 복습 카드에서 limit개까지 고른다.
 * 5분 칸으로 묶어 오래된 칸부터, 같은 칸 안에서는 무작위로 칸마다 먼저 5개까지.
 * 자리가 남으면 뽑히지 못한 카드를 같은 순서로 더 채운다.
 */
export function pickDueCards(due: DueCard[], limit: number, rng: Rng = Math.random): DueCard[] {
  const buckets = new Map<number, DueCard[]>();
  for (const card of due) {
    const key = bucketOf(card.due);
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key)!.push(card);
  }
  const first: DueCard[] = [];
  const left: DueCard[] = [];
  for (const key of [...buckets.keys()].sort((a, b) => a - b)) {
    const group = buckets.get(key)!;
    shuffle(group, rng);
    first.push(...group.slice(0, MAX_PER_BUCKET));
    left.push(...group.slice(MAX_PER_BUCKET));
  }
  return [...first, ...left].slice(0, Math.max(0, limit));
}

const toRef = ({ wordId, direction }: CardRef): CardRef => ({ wordId, direction });

/**
 * 퀴즈에 낼 카드를 고른다. 같은 카드는 한 번만 들어간다.
 * basic: 복습 카드 먼저, 남는 자리는 신규. new: 신규 먼저, 모자라면 복습 카드.
 * 낼 때가 안 된 카드는 억지로 채우지 않는다.
 */
export function selectCards(
  words: Word[],
  mode: "basic" | "new",
  directions: readonly Direction[],
  now: Date,
  limit = MAX_QUESTIONS,
  rng: Rng = Math.random,
): CardRef[] {
  const { due, fresh } = availableCards(words, directions, now);
  if (mode === "basic") {
    const picked = pickDueCards(due, limit, rng).map(toRef);
    return [...picked, ...fresh.slice(0, limit - picked.length)];
  }
  const picked = fresh.slice(0, limit);
  return [...picked, ...pickDueCards(due, limit - picked.length, rng).map(toRef)];
}

/** 고른 카드들의 오늘 출제 횟수를 1 올린 새 단어 목록. 퀴즈를 시작할 때 한 번 부른다. */
export function markAsked(words: Word[], refs: CardRef[], now: Date): Word[] {
  const today = todayKst(now);
  const targets = new Map<string, Set<Direction>>();
  for (const ref of refs) {
    if (!targets.has(ref.wordId)) targets.set(ref.wordId, new Set());
    targets.get(ref.wordId)!.add(ref.direction);
  }
  return words.map((word) => {
    const dirs = targets.get(word.id);
    if (!dirs) return word;
    const cards = { ...word.cards };
    for (const direction of dirs) {
      const rec = cards[direction];
      cards[direction] = { ...rec, askedCount: askedToday(rec, today) + 1, askedDate: today };
    }
    return { ...word, cards };
  });
}

/**
 * 자기평가를 반영한 새 카드 기록. 신규 카드는 이때 처음으로 FSRS 카드가 생긴다.
 * 학습 1단계(신규, Again 직후)에서 Hard는 10분 뒤로 정한다.
 */
export function applyRating(rec: CardRecord, rating: Rating, now: Date): CardRecord {
  const before = rec.card ?? newCard(now);
  const firstStep = before.state === CardState.Learning && before.step === 0;
  const card = scheduler.reviewCard(before, rating, now);
  if (firstStep && rating === "hard") card.due = new Date(now.getTime() + FIRST_STEP_HARD_MS);
  return { ...rec, card, due: card.due, lastRating: rating };
}

/** 다음 복습 날짜(한국 날짜). 신규면 null. */
export function nextDueDate(rec: CardRecord): string | null {
  return rec.card ? todayKst(rec.card.due) : null;
}

function daysBetween(fromDay: string, toDay: string): number {
  return Math.round((Date.parse(toDay) - Date.parse(fromDay)) / DAY);
}

/** 학습 중 카드가 다시 나오기까지 남은 시간 '3분 뒤' / '2시간 뒤' (영어 단어장과 같음). */
function waitText(due: Date, now: Date): string {
  const minutes = Math.max(1, Math.ceil((due.getTime() - now.getTime()) / MINUTE));
  if (minutes < 60) return `${minutes}분 뒤`;
  return `${Math.ceil(minutes / 60)}시간 뒤`;
}

/**
 * 다음 출제까지의 쿨타임 문구 (영어 단어장 cooldown_text와 같음).
 * 5분 뒤 / 3일 뒤 (12/01) / 지금 가능 (1/3) / 오늘은 끝 (3/3)
 */
export function cooldownText(rec: CardRecord, now: Date): string {
  const today = todayKst(now);
  const asked = askedToday(rec, today);
  const card = rec.card;
  if (card && !isDue(rec, now)) {
    if (card.state === CardState.Review) {
      const day = todayKst(card.due);
      return `${daysBetween(today, day)}일 뒤 (${day.slice(5, 7)}/${day.slice(8, 10)})`;
    }
    if (asked >= MAX_PER_DAY) return `오늘은 끝 (${asked}/${MAX_PER_DAY})`;
    return waitText(card.due, now);
  }
  if (asked >= MAX_PER_DAY) return `오늘은 끝 (${asked}/${MAX_PER_DAY})`;
  return `지금 가능 (${asked}/${MAX_PER_DAY})`;
}

/** 남은 시간을 가장 큰 단위 하나로 반올림. 1시간 미만은 분, 1일 미만은 시간, 그 이상은 일. */
export function roundDuration(ms: number): string {
  if (ms < HOUR) return `${Math.max(1, Math.ceil(ms / MINUTE))}분`;
  if (ms < DAY) return `${Math.round(ms / HOUR)}시간`;
  return `${Math.round(ms / DAY)}일`;
}

/** 단어 표의 쿨 칸 (설계문서 7절). 신규 '-', 지금 가능 '지금', 오늘 한도를 채우면 '오늘은 끝'. */
export function cooldownCell(rec: CardRecord, now: Date): string {
  const asked = askedToday(rec, todayKst(now));
  const card = rec.card;
  const due = isDue(rec, now);
  if (card && !due && card.state === CardState.Review) return roundDuration(card.due.getTime() - now.getTime());
  if (asked >= MAX_PER_DAY) return "오늘은 끝";
  if (card === null) return "-";
  if (due) return "지금";
  return roundDuration(card.due.getTime() - now.getTime());
}

/** 결과 표의 다음 복습: 학습 중이면 '5분 뒤', 복습 단계면 날짜, 신규면 '-'. */
export function nextDueText(rec: CardRecord, now: Date): string {
  const card = rec.card;
  if (card === null) return "-";
  if (card.state === CardState.Review) {
    const day = todayKst(card.due);
    return day + (day === todayKst(now) ? " (오늘)" : "");
  }
  return card.due.getTime() > now.getTime() ? waitText(card.due, now) : "지금";
}

const DOTS: Record<Rating, string> = { again: "🔴", hard: "🟠", good: "🟢", easy: "🔵" };

/** 마지막 평가 색 동그라미. 평가가 없으면 ⚪. */
export function ratingDot(rec: CardRecord): string {
  return rec.lastRating ? DOTS[rec.lastRating] : "⚪";
}

/**
 * 요약 보기의 "가장 빠른 쿨" (7절): 단어의 모든 방향 카드 중 가장 먼저 다시 나올 카드의 쿨.
 * 지금 낼 수 있는 카드가 있으면 "지금", 모두 신규면 "-", 남은 카드가 모두 오늘 한도를 채웠으면 "오늘은 끝".
 */
export function earliestCooldown(word: Word, now: Date): string {
  const cells = DIRECTIONS.map((d) => ({ rec: word.cards[d], cell: cooldownCell(word.cards[d], now) }));
  const started = cells.filter((c) => c.rec.card !== null);
  if (started.length === 0) return "-";
  if (started.some((c) => c.cell === "지금")) return "지금";
  const waiting = started.filter((c) => c.cell !== "오늘은 끝").map((c) => c.rec.card!.due.getTime() - now.getTime());
  if (waiting.length === 0) return "오늘은 끝";
  return roundDuration(Math.min(...waiting));
}
