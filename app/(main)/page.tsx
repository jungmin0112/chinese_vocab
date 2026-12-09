"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useApp } from "@/components/app-context";
import { quizCounts } from "@/components/quiz-status";
import { DIRECTION_LABELS } from "@/lib/quiz";
import { useNow } from "@/components/use-now";
import { askedToday, isDue, MAX_QUESTIONS, todayKst } from "@/lib/review";
import type { Direction, Word } from "@/lib/types";
import LoadFailed from "@/components/load-failed";
import { directionsOfSlots, loadTableDirections } from "@/lib/session-store";
import { useSettings } from "@/components/use-settings";
import StreakBadge from "@/components/streak-badge";
import RankPreview from "@/components/rank-preview";
import Avatar from "@/components/avatar";
import { TodayWords } from "@/components/home-today";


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
  const { words, loaded, loadError, reload, startQuiz, profile } = useApp();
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

  // 12/9 정민 시안 C: 프로필·제목·불꽃·톱니 한 줄, 초록 카드, 버튼 3개 한 줄, 친구 랭킹 단상, 오늘의 단어 목록
  return (
    <>
      <div className="home-top">
        {profile && (
          <Link href="/profile" className="home-avatar" aria-label="내 프로필">
            <Avatar userId={profile.userId} profile={profile} size={38} />
          </Link>
        )}
        <h1 className="home-title">중국어 단어장</h1>
        <StreakBadge />
      </div>
      {!loaded ? (
        <p className="muted">불러오는 중…</p>
      ) : loadError ? (
        <LoadFailed onRetry={reload} />
      ) : (
        <>
          <div className="home-card">
            <div className="home-card-main">
              <span className="home-card-label">지금 풀 수 있는 단어</span>
              <span className="home-card-big">
                <b>{counts.total}</b>개
              </span>
            </div>
            <span className="home-card-side">
              신규 {counts.fresh}개{counts.upcoming > 0 && <> · 곧 {counts.upcoming}개</>}
              <br />
              {homeDirections.length === 1 ? DIRECTION_LABELS[homeDirections[0]] : `${homeDirections.length}방향 섞기`} · 최대 {MAX_QUESTIONS}문제
            </span>
          </div>
          <div className="home-actions">
            <button className="primary" disabled={busy || counts.total === 0} onClick={() => start("basic")}>
              기본 퀴즈
            </button>
            <button disabled={busy || counts.fresh === 0} onClick={() => start("new")}>
              신규 단어
            </button>
            <Link href="/words" className="button">
              단어 보기
            </Link>
          </div>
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
