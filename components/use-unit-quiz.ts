"use client";

import { useRouter } from "next/navigation";
import { useApp } from "@/components/app-context";
import { quizCounts } from "@/components/quiz-status";
import { directionsOf, loadDirectionChoice } from "@/lib/session-store";
import type { Word } from "@/lib/types";

/** 단원의 [퀴즈]: 필터를 무시하고 그 단원 단어만, 퀴즈 탭에서 마지막으로 고른 방향으로 바로 시작 (14절). */
export function useUnitQuiz() {
  const { words, startQuiz } = useApp();
  const router = useRouter();
  const unitWords = (unitId: string): Word[] => words.filter((w) => w.unitIds.includes(unitId));
  return {
    unitWords,
    canStart: (unitId: string, now: Date) =>
      quizCounts(unitWords(unitId), directionsOf(loadDirectionChoice()), now).total > 0,
    start: async (unitId: string) => {
      const ok = await startQuiz({
        mode: "basic",
        directions: directionsOf(loadDirectionChoice()),
        candidates: unitWords(unitId),
      });
      if (ok) router.push("/quiz");
    },
  };
}
