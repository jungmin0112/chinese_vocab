/**
 * 홈 "오늘의 학습" 카드 (12/9 정민 최종 시안 F). 진행 막대 하나와 숫자 칸 최대 3개를 설정에서 고른다.
 */
import { correctSums, streakOf, type StudyDay } from "./profile";
import { askedToday, isDue, todayKst } from "./review";
import type { Direction, Word } from "./types";

export type HomeBar = "review" | "progress" | "off";
export const HOME_BARS: HomeBar[] = ["review", "progress", "off"];
export const HOME_BAR_LABELS: Record<Exclude<HomeBar, "off">, string> = { review: "오늘 복습", progress: "전체 진도" };

export type HomeStat = "available" | "correct" | "fresh" | "streak" | "today" | "accuracy" | "week";
export const HOME_STATS: HomeStat[] = ["available", "correct", "fresh", "streak", "today", "accuracy", "week"];
export const HOME_STAT_MAX = 3;
export const DEFAULT_HOME_STATS: HomeStat[] = ["available", "correct", "fresh"];

export const HOME_STAT_INFO: Record<HomeStat, { label: string; desc: string }> = {
  available: { label: "지금 풀 단어", desc: "지금 풀 수 있는 카드 (신규 포함)" },
  correct: { label: "오늘 맞힘", desc: "오늘 맞힌 문제 수" },
  fresh: { label: "신규 단어", desc: "아직 한 번도 풀지 않은 카드" },
  streak: { label: "연속 학습", desc: "며칠째 이어서 공부했는지" },
  today: { label: "오늘의 단어", desc: "오늘 복습 대상 단어 수" },
  accuracy: { label: "오늘 정답률", desc: "오늘 푼 문제 중 맞힌 비율" },
  week: { label: "이번 주 맞힘", desc: "친구 랭킹과 같은 값" },
};

/** 저장된 숫자 칸 목록을 고친다: 모르는 값·중복을 빼고 최대 3개 */
export function cleanHomeStats(v: unknown): HomeStat[] {
  if (!Array.isArray(v)) return DEFAULT_HOME_STATS;
  const out: HomeStat[] = [];
  for (const s of v) if (HOME_STATS.includes(s) && !out.includes(s)) out.push(s);
  return out.slice(0, HOME_STAT_MAX);
}

/** 숫자 칸을 켜고 끈다. 켤 때 이미 3개면 그대로 둔다(고른 순서 유지). */
export function toggleHomeStat(list: HomeStat[], stat: HomeStat): HomeStat[] {
  if (list.includes(stat)) return list.filter((s) => s !== stat);
  return list.length >= HOME_STAT_MAX ? list : [...list, stat];
}

/**
 * 진행 막대 값.
 * 오늘 복습: 신규가 아닌 카드 중 오늘 이미 푼 카드(done) / 오늘 푼 카드 + 아직 안 푼 복습할 때가 된 카드(total).
 * 전체 진도: 한 번 이상 배운 카드 / 전체 카드. 둘 다 홈 퀴즈 방향만 센다.
 */
export function barValue(kind: Exclude<HomeBar, "off">, words: Word[], directions: readonly Direction[], now: Date) {
  const today = todayKst(now);
  let done = 0;
  let total = 0;
  for (const w of words) {
    for (const d of directions) {
      const rec = w.cards[d];
      if (kind === "progress") {
        total++;
        if (rec.card) done++;
        continue;
      }
      if (!rec.card) continue;
      const asked = askedToday(rec, today) > 0;
      if (asked) done++;
      if (asked || isDue(rec, now)) total++;
    }
  }
  return { done, total };
}

/** 숫자 칸 값 (화면에 그대로 쓸 글자) */
export function statValue(
  stat: HomeStat,
  ctx: { available: number; fresh: number; todayWords: number; studyDays: StudyDay[]; now: Date },
): string {
  const today = todayKst(ctx.now);
  const day = ctx.studyDays.find((d) => d.day === today);
  switch (stat) {
    case "available":
      return String(ctx.available);
    case "fresh":
      return String(ctx.fresh);
    case "today":
      return String(ctx.todayWords);
    case "correct":
      return String(day?.correct ?? 0);
    case "accuracy":
      return day && day.answered > 0 ? `${Math.round((day.correct / day.answered) * 100)}%` : "-";
    case "streak":
      return `${streakOf(ctx.studyDays, today).count}일`;
    case "week":
      return String(correctSums(ctx.studyDays, today).week);
  }
}
