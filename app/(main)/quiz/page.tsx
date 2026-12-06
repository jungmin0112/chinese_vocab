"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useApp } from "@/components/app-context";
import LoadFailed from "@/components/load-failed";
import QuizStatus, { quizCounts } from "@/components/quiz-status";
import QuizRunner from "@/components/quiz-runner";
import QuizResults from "@/components/quiz-results";
import { useNow } from "@/components/use-now";
import { cycleFilter, dropDeleted, filterWords, isFinished } from "@/lib/quiz";
import DirectionSlots from "@/components/direction-slots";
import { directionsOfSlots, loadQuizFilter, loadQuizSlots, saveQuizFilter, saveQuizSlots, type QuizSlots } from "@/lib/session-store";
import type { UnitFilter } from "@/lib/types";

export default function QuizPage() {
  const app = useApp();
  const { session, resumable, words, units, loaded, loadError, reload } = app;

  // 오답노트 퀴즈는 오답노트 탭에서만 푼다
  if (session?.kind === "note" && !isFinished(session)) {
    return (
      <>
        <h1>퀴즈</h1>
        <p>오답노트 퀴즈를 푸는 중입니다.</p>
        <div className="btn-row">
          <Link className="button primary" href="/notes">
            오답노트로 가기
          </Link>
          <button onClick={() => app.setSession(null)}>그만두기</button>
        </div>
      </>
    );
  }
  if (session && session.kind !== "note") {
    return isFinished(session) ? <QuizResults session={session} /> : <QuizRunner session={session} />;
  }
  if (!loaded) return <p className="muted">불러오는 중…</p>;
  if (loadError) return <LoadFailed onRetry={reload} />;
  if (resumable && resumable.kind !== "note") {
    return (
      <>
        <h1>퀴즈</h1>
        <p>
          풀던 퀴즈가 있어요. ({resumable.index} / {resumable.questions.length})
        </p>
        <div className="btn-row">
          <button
            className="primary"
            onClick={() => {
              app.setResumable(null);
              app.setSession(dropDeleted(resumable, words));
            }}
          >
            이어서 풀기
          </button>
          <button
            onClick={() => {
              app.setResumable(null);
              app.setSession(null);
            }}
          >
            새로 시작
          </button>
        </div>
      </>
    );
  }
  return <QuizStart words={words} units={units} />;
}

function QuizStart({ words, units }: { words: ReturnType<typeof useApp>["words"]; units: ReturnType<typeof useApp>["units"] }) {
  const { startQuiz } = useApp();
  const now = useNow();
  // 고른 방향은 이 기기에 기억해서 퀴즈를 마치고 돌아와도 그대로다
  const [slots, setSlots] = useState<QuizSlots>({ from: "pinyin", to: "meaning" });
  // 단원 필터도 이 기기에 기억한다 (새로고침·탭 이동 뒤에도 유지)
  const [filter, setFilterState] = useState<UnitFilter>({});
  const [filterLoaded, setFilterLoaded] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => setSlots(loadQuizSlots()), []);
  const unitKey = units.map((u) => u.id).join(",");
  useEffect(() => {
    setFilterState(loadQuizFilter(units.map((u) => u.id)));
    setFilterLoaded(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unitKey]);
  function setFilter(next: UnitFilter) {
    setFilterState(next);
    if (filterLoaded) saveQuizFilter(next);
  }

  const directions = directionsOfSlots(slots);
  const candidates = filterWords(words, filter);
  const counts = quizCounts(candidates, directions, now);
  const activeFilters = Object.keys(filter).length;

  async function start(mode: "basic" | "new") {
    setBusy(true);
    await startQuiz({ mode, directions, candidates });
    setBusy(false);
  }

  return (
    <>
      <h1>퀴즈</h1>
      <DirectionSlots
        slots={slots}
        count={directions.length}
        onChange={(next) => {
          setSlots(next);
          saveQuizSlots(next);
        }}
      />
      <button className="filter-toggle" onClick={() => setFilterOpen(!filterOpen)}>
        필터{activeFilters > 0 ? ` (${activeFilters})` : ""} {filterOpen ? "▴" : "▾"}
      </button>
      {filterOpen && (
        <div className="filter-panel">
          {units.length === 0 ? (
            <p className="muted small">단원이 없어요. 단어 탭의 [단어 관리]에서 만들 수 있어요.</p>
          ) : (
            <div className="chips">
              {units.map((u) => (
                <button key={u.id} className={`chip ${filter[u.id] ?? ""}`} onClick={() => setFilter(cycleFilter(filter, u.id))}>
                  {filter[u.id] === "include" ? "포함 " : filter[u.id] === "exclude" ? "제외 " : ""}
                  {u.name}
                </button>
              ))}
            </div>
          )}
          <button className="link" onClick={() => setFilter({})}>
            초기화
          </button>
        </div>
      )}
      <QuizStatus counts={counts} />
      <div className="btn-row">
        <button className="primary" disabled={busy || counts.total === 0} onClick={() => start("basic")}>
          기본 퀴즈
        </button>
        <button disabled={busy || counts.fresh === 0} onClick={() => start("new")}>
          신규 단어 퀴즈
        </button>
      </div>
    </>
  );
}
