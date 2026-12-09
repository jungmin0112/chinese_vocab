"use client";

import Link from "next/link";
import { useApp } from "@/components/app-context";
import { useNow } from "@/components/use-now";
import { streakOf } from "@/lib/profile";
import { todayKst } from "@/lib/review";

/** 불꽃 + 연속 학습 일수 (21절). 오늘 아직 인정되지 않았으면 흐리게. */
export function Flame({ lit, size = 22 }: { lit: boolean; size?: number }) {
  return (
    <svg className={lit ? "flame lit" : "flame"} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2.5c.6 3.2 4.3 5.4 5.6 8.8 1.6 4.3-1.3 9.2-5.6 9.2s-7.4-3.5-6.2-7.6c.5-1.8 1.7-3 2.6-3.9.2 1.6.9 2.7 2 3.2-.6-3.8.4-7 1.6-9.7z" />
      <path className="flame-core" d="M12 12.5c1.6 1.6 2.8 3 2.4 4.9-.3 1.4-1.3 2.3-2.4 2.3s-2.2-.9-2.4-2.3c-.2-1.6.9-3.1 2.4-4.9z" />
    </svg>
  );
}

export default function StreakBadge() {
  const { studyDays, profileState } = useApp();
  const now = useNow();
  if (profileState === "unavailable" || profileState === "loading") return null;
  const { count, todayDone } = streakOf(studyDays, todayKst(now));
  return (
    <Link
      href="/profile"
      className={todayDone ? "streak-badge" : "streak-badge dim"}
      aria-label={`연속 학습 ${count}일${todayDone ? "" : ", 오늘은 아직 퀴즈 한 판을 끝까지 풀지 않았습니다"}`}
    >
      <Flame lit={todayDone} />
      <b>{count}</b>
    </Link>
  );
}
