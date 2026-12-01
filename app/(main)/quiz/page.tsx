"use client";

import { useEffect, useState } from "react";
import { useApp } from "@/components/app-context";
import LoadFailed from "@/components/load-failed";
import QuizStatus, { quizCounts } from "@/components/quiz-status";
import QuizRunner from "@/components/quiz-runner";
import QuizResults from "@/components/quiz-results";
import { useNow } from "@/components/use-now";
import { cycleFilter, dropDeleted, filterWords, isFinished } from "@/lib/quiz";
import {
  directionsOf,
  loadDirectionChoice,
  saveDirectionChoice,
  type DirectionChoice,
} from "@/lib/session-store";
import type { UnitFilter } from "@/lib/types";

// 문제 성분별로 한 줄씩 (2열), 마지막 줄은 섞기
const CHOICES: { value: DirectionChoice; label: string }[] = [
  { value: "pinyin_meaning", label: "병음→뜻" },
  { value: "pinyin_hanzi", label: "병음→간화자" },
  { value: "hanzi_meaning", label: "간화자→뜻" },
  { value: "hanzi_pinyin", label: "간화자→병음" },
  { value: "meaning_hanzi", label: "뜻→간화자" },
  { value: "meaning_pinyin", label: "뜻→병음" },
  { value: "mix", label: "섞기 (6방향)" },
];

export default function QuizPage() {
  const app = useApp();
  const { session, resumable, words, units, loaded, loadError, reload } = app;

  if (session) {
    return isFinished(session) ? <QuizResults session={session} /> : <QuizRunner session={session} />;
  }
  if (!loaded) return <p className="muted">불러오는 중…</p>;
  if (loadError) return <LoadFailed onRetry={reload} />;
  if (resumable) {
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
  const [choice, setChoice] = useState<DirectionChoice>("pinyin_meaning");
  const [filter, setFilter] = useState<UnitFilter>({});
  const [filterOpen, setFilterOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => setChoice(loadDirectionChoice()), []);

  const directions = directionsOf(choice);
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
      <div className="segmented dirs">
        {CHOICES.map((c) => (
          <button
            key={c.value}
            className={c.value === choice ? "on" : ""}
            onClick={() => {
              setChoice(c.value);
              saveDirectionChoice(c.value);
            }}
          >
            {c.label}
          </button>
        ))}
      </div>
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
