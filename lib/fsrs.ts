/**
 * 파이썬 fsrs 6.3.2 (fsrs/scheduler.py)의 Scheduler.review_card를 그대로 옮긴 것.
 * 영어 단어장과 결과를 같게 하려고 외부 FSRS 패키지 대신 직접 쓴다. (설계문서 6절)
 * fuzzing은 쓰지 않으므로 옮기지 않았다.
 */
import { CardState, type FsrsCard, type Rating } from "./types";

export const DEFAULT_PARAMETERS = [
  0.212, 1.2931, 2.3065, 8.2956, 6.4133, 0.8334, 3.0194, 0.001, 1.8722, 0.1666, 0.796, 1.4835, 0.0614, 0.2629,
  1.6483, 0.6014, 1.8729, 0.5425, 0.0912, 0.0658, 0.1542,
] as const;

const STABILITY_MIN = 0.001;
const MIN_DIFFICULTY = 1.0;
const MAX_DIFFICULTY = 10.0;
const MINUTE = 60_000;
const DAY = 86_400_000;

const RATING_VALUE: Record<Rating, number> = { again: 1, hard: 2, good: 3, easy: 4 };

export interface SchedulerOptions {
  parameters?: readonly number[];
  desiredRetention?: number;
  learningStepsMinutes?: readonly number[];
  relearningStepsMinutes?: readonly number[];
  maximumInterval?: number;
}

/** 파이썬 round()와 같은 반올림 (0.5는 짝수 쪽으로). */
export function pyRound(x: number): number {
  const floor = Math.floor(x);
  const diff = x - floor;
  if (diff > 0.5) return floor + 1;
  if (diff < 0.5) return floor;
  return floor % 2 === 0 ? floor : floor + 1;
}

/** 파이썬 timedelta.days처럼 경과 일수를 내림으로 센다. */
function elapsedDays(from: Date, to: Date): number {
  return Math.floor((to.getTime() - from.getTime()) / DAY);
}

const ePow = (x: number) => Math.pow(Math.E, x);

/** 새 카드 (파이썬 Card()와 같음: 학습 1단계, 안정도·난이도 없음). */
export function newCard(now: Date): FsrsCard {
  return { state: CardState.Learning, step: 0, stability: null, difficulty: null, due: now, lastReview: null };
}

export class Scheduler {
  readonly w: readonly number[];
  readonly desiredRetention: number;
  readonly learningSteps: readonly number[]; // 밀리초
  readonly relearningSteps: readonly number[];
  readonly maximumInterval: number;
  private readonly decay: number;
  private readonly factor: number;

  constructor(options: SchedulerOptions = {}) {
    this.w = options.parameters ?? DEFAULT_PARAMETERS;
    this.desiredRetention = options.desiredRetention ?? 0.9;
    this.learningSteps = (options.learningStepsMinutes ?? [1, 10]).map((m) => m * MINUTE);
    this.relearningSteps = (options.relearningStepsMinutes ?? [10]).map((m) => m * MINUTE);
    this.maximumInterval = options.maximumInterval ?? 36500;
    this.decay = -this.w[20];
    this.factor = Math.pow(0.9, 1 / this.decay) - 1;
  }

  retrievability(card: FsrsCard, now: Date): number {
    if (card.lastReview === null || card.stability === null) return 0;
    const days = Math.max(0, elapsedDays(card.lastReview, now));
    return Math.pow(1 + (this.factor * days) / card.stability, this.decay);
  }

  /** 한 번 평가한 뒤의 새 카드. 원본은 바꾸지 않는다. */
  reviewCard(input: FsrsCard, rating: Rating, now: Date): FsrsCard {
    const card: FsrsCard = { ...input };
    const r = RATING_VALUE[rating];
    const days = card.lastReview ? elapsedDays(card.lastReview, now) : null;
    let interval: number; // 밀리초

    const updateMemory = () => {
      const s = card.stability!;
      const d = card.difficulty!;
      if (days !== null && days < 1) {
        card.stability = this.shortTermStability(s, r);
      } else {
        card.stability = this.nextStability(d, s, this.retrievability(card, now), r);
      }
      card.difficulty = this.nextDifficulty(d, r);
    };

    const toReview = () => {
      card.state = CardState.Review;
      card.step = null;
      return this.nextInterval(card.stability!) * DAY;
    };

    const stepInterval = (steps: readonly number[]): number => {
      const step = card.step!;
      if (steps.length === 0 || (step >= steps.length && r !== 1)) return toReview();
      switch (rating) {
        case "again":
          card.step = 0;
          return steps[0];
        case "hard":
          if (step === 0 && steps.length === 1) return steps[0] * 1.5;
          if (step === 0 && steps.length >= 2) return (steps[0] + steps[1]) / 2;
          return steps[step];
        case "good":
          if (step + 1 === steps.length) return toReview();
          card.step = step + 1;
          return steps[card.step];
        case "easy":
          return toReview();
      }
    };

    switch (card.state) {
      case CardState.Learning:
        if (card.stability === null || card.difficulty === null) {
          card.stability = this.initialStability(r);
          card.difficulty = this.clampDifficulty(this.initialDifficulty(r));
        } else {
          updateMemory();
        }
        interval = stepInterval(this.learningSteps);
        break;
      case CardState.Review:
        if (days !== null && days < 1) {
          card.stability = this.shortTermStability(card.stability!, r);
        } else {
          card.stability = this.nextStability(card.difficulty!, card.stability!, this.retrievability(card, now), r);
        }
        card.difficulty = this.nextDifficulty(card.difficulty!, r);
        if (rating === "again" && this.relearningSteps.length > 0) {
          card.state = CardState.Relearning;
          card.step = 0;
          interval = this.relearningSteps[0];
        } else {
          interval = this.nextInterval(card.stability) * DAY;
        }
        break;
      case CardState.Relearning:
        updateMemory();
        interval = stepInterval(this.relearningSteps);
        break;
    }

    card.due = new Date(now.getTime() + interval);
    card.lastReview = now;
    return card;
  }

  private clampDifficulty(d: number): number {
    return Math.min(Math.max(d, MIN_DIFFICULTY), MAX_DIFFICULTY);
  }

  private clampStability(s: number): number {
    return Math.max(s, STABILITY_MIN);
  }

  private initialStability(r: number): number {
    return this.clampStability(this.w[r - 1]);
  }

  private initialDifficulty(r: number): number {
    return this.w[4] - ePow(this.w[5] * (r - 1)) + 1;
  }

  nextInterval(stability: number): number {
    let days = (stability / this.factor) * (Math.pow(this.desiredRetention, 1 / this.decay) - 1);
    days = pyRound(days);
    days = Math.max(days, 1);
    return Math.min(days, this.maximumInterval);
  }

  private shortTermStability(s: number, r: number): number {
    let inc = ePow(this.w[17] * (r - 3 + this.w[18])) * Math.pow(s, -this.w[19]);
    if (r >= 2) inc = Math.max(inc, 1.0);
    return this.clampStability(s * inc);
  }

  private nextDifficulty(d: number, r: number): number {
    const arg1 = this.initialDifficulty(4);
    const delta = -(this.w[6] * (r - 3));
    const arg2 = d + ((10.0 - d) * delta) / 9.0;
    return this.clampDifficulty(this.w[7] * arg1 + (1 - this.w[7]) * arg2);
  }

  private nextStability(d: number, s: number, retr: number, r: number): number {
    const next = r === 1 ? this.nextForgetStability(d, s, retr) : this.nextRecallStability(d, s, retr, r);
    return this.clampStability(next);
  }

  private nextForgetStability(d: number, s: number, retr: number): number {
    const longTerm =
      this.w[11] * Math.pow(d, -this.w[12]) * (Math.pow(s + 1, this.w[13]) - 1) * ePow((1 - retr) * this.w[14]);
    const shortTerm = s / ePow(this.w[17] * this.w[18]);
    return Math.min(longTerm, shortTerm);
  }

  private nextRecallStability(d: number, s: number, retr: number, r: number): number {
    const hardPenalty = r === 2 ? this.w[15] : 1;
    const easyBonus = r === 4 ? this.w[16] : 1;
    return (
      s *
      (1 +
        ePow(this.w[8]) * (11 - d) * Math.pow(s, -this.w[9]) * (ePow((1 - retr) * this.w[10]) - 1) * hardPenalty * easyBonus)
    );
  }
}

/** DB 저장용 JSON (파이썬 Card.to_dict와 같은 칸 이름). */
export interface FsrsCardJson {
  state: number;
  step: number | null;
  stability: number | null;
  difficulty: number | null;
  due: string;
  last_review: string | null;
}

export function cardToJson(card: FsrsCard): FsrsCardJson {
  return {
    state: card.state,
    step: card.step,
    stability: card.stability,
    difficulty: card.difficulty,
    due: card.due.toISOString(),
    last_review: card.lastReview ? card.lastReview.toISOString() : null,
  };
}

export function cardFromJson(json: FsrsCardJson): FsrsCard {
  return {
    state: json.state as CardState,
    step: json.step,
    stability: json.stability,
    difficulty: json.difficulty,
    due: new Date(json.due),
    lastReview: json.last_review ? new Date(json.last_review) : null,
  };
}
