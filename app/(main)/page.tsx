"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useApp } from "@/components/app-context";
import { quizCounts } from "@/components/quiz-status";
import { useNow } from "@/components/use-now";
import { askedToday, isDue, todayKst } from "@/lib/review";
import type { Direction, Word } from "@/lib/types";
import LoadFailed from "@/components/load-failed";
import { directionsOfSlots, loadTableDirections } from "@/lib/session-store";
import { slotsSummary } from "@/components/direction-slots";
import { useSettings } from "@/components/use-settings";
import StreakBadge from "@/components/streak-badge";
import RankPreview from "@/components/rank-preview";
import Avatar from "@/components/avatar";
import { TodayCard, TodayWords } from "@/components/home-today";


/**
 * 오늘의 단어: 단어 탭에서 고른 방향 중 하나라도 카드가 신규가 아니고,
 * 지금 가능하거나 오늘 안에 다시 나오거나 오늘 이미 푼 단어.
 */
function todaysWords(words: Word[], directions: Direction[], now: Date): Word[] {
  const today = todayKst(now);
  return words.filter((w) =>
    directions.some((d) => {
      const rec = w.cards[d];
      if (!rec.card) return false;
      return isDue(rec, now) || todayKst(rec.card.due) === today || askedToday(rec, today) > 0;
    }),
  );
}

export default function Home() {
  const { words, loaded, loadError, reload, startQuiz, profile, studyDays } = useApp();
  const router = useRouter();
  const now = useNow();
  const [busy, setBusy] = useState(false);
  // 오늘의 단어 칸은 단어 탭에서 고른 방향을 그대로 쓴다 (12/2 정민)
  const [tableDirections, setTableDirections] = useState<Direction[]>(["pinyin_meaning"]);
  useEffect(() => setTableDirections(loadTableDirections()), []);
  // 홈 퀴즈 방향은 설정에서 고른다 (기본 6방향 섞기). 퀴즈 탭의 방향 선택과는 따로다.
  const [settings] = useSettings();
  const homeDirections = directionsOfSlots(settings.homeSlots);
  const counts = quizCounts(words, homeDirections, now);

  async function start(mode: "basic" | "new") {
    setBusy(true);
    const ok = await startQuiz({ mode, directions: homeDirections });
    setBusy(false);
    if (ok) router.push("/quiz");
  }

  const today = todaysWords(words, tableDirections, now);

  // 12/9 정민 최종 시안 F: 프로필·불꽃·톱니바퀴 줄, 오늘의 학습 카드, 친구 랭킹 단상, 오늘의 단어 카드
  return (
    <>
      <div className="home-top">
        {profile ? (
          <Link href="/profile" className="home-avatar" aria-label="내 프로필">
            <Avatar userId={profile.userId} profile={profile} size={40} />
          </Link>
        ) : (
          <span className="home-avatar" />
        )}
        <StreakBadge />
      </div>
      <h1 className="home-title">오늘의 학습</h1>
      {!loaded ? (
        <p className="muted">불러오는 중…</p>
      ) : loadError ? (
        <LoadFailed onRetry={reload} />
      ) : (
        <>
          <TodayCard
            bar={settings.homeBar}
            stats={settings.homeStats}
            words={words}
            directions={homeDirections}
            now={now}
            counts={counts}
            todayWords={today.length}
            studyDays={studyDays}
            summary={slotsSummary(settings.homeSlots, homeDirections.length)}
            busy={busy}
            onStart={() => start("basic")}
          />
          <RankPreview />
          <TodayWords
            words={today}
            directions={tableDirections}
            empty={words.length === 0 ? "아직 등록된 단어가 없어요. 단어 탭에서 등록해 주세요." : "오늘 복습할 단어가 없어요."}
          />
        </>
      )}
    </>
  );
}
