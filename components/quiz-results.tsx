"use client";

/** 결과 화면 (설계문서 14절). */
import { useApp } from "@/components/app-context";
import { DIRECTION_LABELS, summarize, type Session } from "@/lib/quiz";
import type { Rating } from "@/lib/types";

const RATING_TEXT: Record<Rating, string> = { again: "🔴 Again", hard: "🟠 Hard", good: "🟢 Good", easy: "🔵 Easy" };

export default function QuizResults({ session }: { session: Session }) {
  const { setSession } = useApp();
  const sum = summarize(session.results);
  return (
    <>
      <h1>결과</h1>
      <p>
        {sum.total}문제 중 <b>{sum.correct}</b>개 정답
      </p>
      <div className="table-wrap">
        <table className="result-table">
          <thead>
            <tr>
              <th>간화자</th>
              <th>병음</th>
              <th>뜻</th>
              <th>방향</th>
              <th>정답</th>
              <th>평가</th>
              <th>다음 복습</th>
            </tr>
          </thead>
          <tbody>
            {session.results.map((r, i) => (
              <tr key={i}>
                <td className="hanzi">{r.hanzi}</td>
                <td>{r.pinyin}</td>
                <td>{r.meanings.join(", ")}</td>
                <td>{DIRECTION_LABELS[r.ref.direction]}</td>
                <td className={r.correct ? "ok-text" : "ng-text"}>{r.correct ? "정답" : "오답"}</td>
                <td>{RATING_TEXT[r.rating]}</td>
                <td>{r.nextDue}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button className="primary" onClick={() => setSession(null)}>
        처음 화면으로
      </button>
    </>
  );
}
