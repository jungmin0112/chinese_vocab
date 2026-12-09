"use client";

/** 홈 "오늘의 학습" 카드와 오늘의 단어 카드 줄 (12/9 정민 최종 시안 F). */
import Link from "next/link";
import { useState } from "react";
import WordCard from "@/components/word-card";
import { barValue, HOME_BAR_LABELS, HOME_STAT_INFO, statValue, type HomeBar, type HomeStat } from "@/lib/home-widget";
import type { StudyDay } from "@/lib/profile";
import type { Direction, Rating, Word } from "@/lib/types";

const RATING_NAME: Record<Rating, string> = { again: "Again", hard: "Hard", good: "Good", easy: "Easy" };

export function TodayCard({
  bar,
  stats,
  words,
  directions,
  now,
  counts,
  todayWords,
  studyDays,
  summary,
  busy,
  onStart,
}: {
  bar: HomeBar;
  stats: HomeStat[];
  words: Word[];
  directions: Direction[];
  now: Date;
  counts: { total: number; fresh: number };
  todayWords: number;
  studyDays: StudyDay[];
  summary: string;
  busy: boolean;
  onStart: () => void;
}) {
  const bv = bar === "off" ? null : barValue(bar, words, directions, now);
  const pct = bv && bv.total > 0 ? Math.round((bv.done / bv.total) * 100) : 0;
  const ctx = { available: counts.total, fresh: counts.fresh, todayWords, studyDays, now };
  return (
    <section className="today-card">
      {bv && bar !== "off" && (
        <>
          <div className="today-bar-head">
            <span>{HOME_BAR_LABELS[bar]}</span>
            <b>
              {bv.done} / {bv.total}
            </b>
          </div>
          <div className="today-bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={HOME_BAR_LABELS[bar]}>
            <i style={{ width: `${pct}%` }} />
          </div>
        </>
      )}
      {stats.length > 0 && (
        <div className="today-stats" style={{ gridTemplateColumns: `repeat(${stats.length}, minmax(0, 1fr))` }}>
          {stats.map((s) => (
            <div key={s} className={`today-stat stat-${s}`}>
              <b>{statValue(s, ctx)}</b>
              <span>{HOME_STAT_INFO[s].label}</span>
            </div>
          ))}
        </div>
      )}
      <button className="today-start" disabled={busy || counts.total === 0} onClick={onStart}>
        시작<span>{summary}</span>
      </button>
    </section>
  );
}

/** 최근에 평가한 방향의 평가. 하나도 없으면 null */
function latestRating(w: Word, directions: Direction[]): Rating | null {
  let best: { at: number; r: Rating } | null = null;
  for (const d of directions) {
    const rec = w.cards[d];
    const at = rec.card?.lastReview?.getTime();
    if (rec.lastRating && at !== undefined && (!best || at > best.at)) best = { at, r: rec.lastRating };
  }
  return best?.r ?? null;
}

export function TodayWords({ words, directions, empty }: { words: Word[]; directions: Direction[]; empty: string }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const open = words.find((w) => w.id === openId);
  return (
    <section className="today-words">
      <div className="today-words-head">
        <h2>
          오늘의 단어 <span className="muted">{words.length}개</span>
        </h2>
        <Link href="/words">전체 보기 ›</Link>
      </div>
      {open && <WordCard word={open} onClose={() => setOpenId(null)} />}
      {words.length === 0 ? (
        <p className="empty">{empty}</p>
      ) : (
        <div className="today-strip">
          {words.map((w) => {
            const r = latestRating(w, directions);
            return (
              <button key={w.id} type="button" className="today-word" onClick={() => setOpenId(w.id)}>
                <span className="tw-hz">{w.hanzi}</span>
                <span className="tw-py">{w.pinyin}</span>
                <span className="tw-mean">{w.meanings.join(", ")}</span>
                {r && <span className={`tw-rate ${r}`}>{RATING_NAME[r]}</span>}
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
