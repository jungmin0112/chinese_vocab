"use client";

/** 홈 오늘의 단어 목록 (12/9 정민 시안 C): 간화자 | 뜻·병음 | 최근 평가. 누르면 단어 카드. */
import Link from "next/link";
import { useState } from "react";
import WordCard from "@/components/word-card";
import type { Direction, Rating, Word } from "@/lib/types";

const RATING_NAME: Record<Rating, string> = { again: "Again", hard: "Hard", good: "Good", easy: "Easy" };

/** 고른 방향 중 가장 최근에 평가한 방향의 평가. 하나도 없으면 null */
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
        words.map((w) => {
          const r = latestRating(w, directions);
          return (
            <button key={w.id} type="button" className="today-row" onClick={() => setOpenId(w.id)}>
              <span className="tr-hz">{w.hanzi}</span>
              <span className="tr-meta">
                <span className="tr-mean">{w.meanings.join(", ")}</span>
                <span className="tr-py">{w.pinyin}</span>
              </span>
              {r && <span className={`tw-rate ${r}`}>{RATING_NAME[r]}</span>}
            </button>
          );
        })
      )}
    </section>
  );
}
