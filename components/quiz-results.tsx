"use client";

/**
 * 결과 화면 (설계문서 14절). 단어 목록과 같은 표 모양(12/2 정민):
 * `간화자 | 뜻·병음 | 결과 칸` — 방향 열은 두지 않는다.
 * 결과 칸은 둥근 네모에 정답/오답과 다음 복습 두 줄, 이번 평가 색.
 */
import { useState } from "react";
import { useApp } from "@/components/app-context";
import WordCard, { type CardWord } from "@/components/word-card";
import { summarize, type Session } from "@/lib/quiz";

/** "2026-12-04" → "12/04", "2026-12-02 (오늘)" → "오늘", 나머지("5분 뒤", "지금", "-")는 그대로. */
export function shortDue(text: string): string {
  const m = text.match(/^\d{4}-(\d{2})-(\d{2})( \(오늘\))?$/);
  if (!m) return text;
  return m[3] ? "오늘" : `${m[1]}/${m[2]}`;
}

export default function QuizResults({ session }: { session: Session }) {
  const { setSession, words } = useApp();
  const [open, setOpen] = useState<CardWord | null>(null);
  const sum = summarize(session.results);
  return (
    <>
      {open && <WordCard word={open} onClose={() => setOpen(null)} />}
      <h1>결과</h1>
      <p>
        {sum.total}문제 중 <b>{sum.correct}</b>개 정답
      </p>
      <div className="table-wrap word-list-wrap">
        <table className="word-list">
          <thead>
            <tr>
              <th className="wl-hz">간화자</th>
              <th className="wl-meta">뜻 · 병음</th>
              <th className="wl-dir">결과</th>
            </tr>
          </thead>
          <tbody>
            {session.results.map((r, i) => (
              <tr key={i}>
                <td className="wl-hz">
                  <button
                    type="button"
                    className="hanzi hanzi-open"
                    onClick={() => setOpen(words.find((w) => w.id === r.ref.wordId) ?? r)}
                  >
                    {r.hanzi}
                  </button>
                </td>
                <td className="wl-meta">
                  <span className="word-meaning">{r.meanings.join(", ")}</span>
                  <span className="word-pinyin">{r.pinyin}</span>
                </td>
                <td className="wl-dir">
                  <div className={`cool-box ${r.rating}`}>
                    <span className="cool-main">{r.correct ? "정답" : "오답"}</span>
                    <span className="cool-sub">{shortDue(r.nextDue)}</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button className="primary" onClick={() => setSession(null)}>
        완료
      </button>
    </>
  );
}
