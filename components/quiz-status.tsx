"use client";

/** 홈·퀴즈 탭의 안내 문구 (설계문서 14절). */
import { availableCards, MAX_QUESTIONS, upcomingCards } from "@/lib/review";
import type { Direction, Word } from "@/lib/types";

export function quizCounts(words: Word[], directions: Direction[], now: Date) {
  const { due, fresh } = availableCards(words, directions, now);
  return { total: due.length + fresh.length, fresh: fresh.length, upcoming: upcomingCards(words, directions, now).length };
}

export default function QuizStatus({ counts }: { counts: ReturnType<typeof quizCounts> }) {
  return (
    <div className="status">
      <p className="status-label">지금 풀 수 있는 단어</p>
      <p className="status-big">
        <b>{counts.total}</b>개
      </p>
      <p className="status-sub">
        신규 {counts.fresh}개{counts.upcoming > 0 && <> · 곧 가능 {counts.upcoming}개</>} · 한 번에 최대 {MAX_QUESTIONS}문제
      </p>
    </div>
  );
}
