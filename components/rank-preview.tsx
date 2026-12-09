"use client";

/** 홈 친구 랭킹 미리보기 (21절 ②): 이번 주 1~3등 단상만(12/9 정민). 누르면 소셜 랭킹. */
import Link from "next/link";
import { useEffect, useState } from "react";
import { useApp } from "@/components/app-context";
import RankingBoard from "@/components/ranking-board";
import { getSocialDb, rankEntries, type RankedEntry } from "@/lib/social";

export default function RankPreview() {
  const { userId, profile, studyDays } = useApp();
  const [rows, setRows] = useState<RankedEntry[] | null>(null);
  useEffect(() => {
    if (!profile) return;
    let alive = true;
    getSocialDb()
      .ranking("friends", "week")
      .then((r) => alive && setRows(rankEntries(r, userId)))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [profile, userId, studyDays]);
  if (!profile || !rows) return null;
  if (rows.length <= 1) {
    return (
      <Link href="/social" className="rank-preview empty-pre">
        <span>친구를 추가하고 이번 주 랭킹을 겨뤄 보십시오</span>
        <span aria-hidden="true">›</span>
      </Link>
    );
  }
  return (
    <Link href="/social" className="rank-preview">
      <span className="rp-title">
        친구 랭킹 <span className="muted small">이번 주</span>
      </span>
      <RankingBoard rows={rows} period="week" podiumOnly small />
    </Link>
  );
}
