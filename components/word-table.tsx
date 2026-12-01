"use client";

/**
 * 단어 표 (설계문서 7절). 보기 방식 두 가지:
 * - 방향별 보기: `간화자 | 병음 | 한글 뜻 | ● 평가 | 쿨` (고른 방향 카드의 기록만)
 * - 요약 보기:   `간화자 | 병음 | 한글 뜻 | 방향별 점 6개 | 가장 빠른 쿨`
 * [단어 관리]의 [수정] [삭제]는 가로로 밀지 않아도 누를 수 있게 간화자 칸 아래에 둔다.
 */
import { DIRECTION_LABELS } from "@/lib/quiz";
import { cooldownCell, earliestCooldown, ratingDot } from "@/lib/review";
import { DIRECTIONS, type Word } from "@/lib/types";
import type { TableView } from "@/lib/session-store";

export default function WordTable({
  words,
  now,
  empty,
  view,
  actions,
}: {
  words: Word[];
  now: Date;
  empty: string;
  view: TableView;
  actions?: (word: Word) => React.ReactNode;
}) {
  if (words.length === 0) return <p className="empty">{empty}</p>;
  const summary = view.kind === "summary";
  return (
    <div className="table-wrap">
      <table className="word-table">
        <thead>
          <tr>
            <th className="c1">간화자</th>
            <th className="c2">병음</th>
            <th className="c3">한글 뜻</th>
            <th>{summary ? "방향별" : "평가"}</th>
            <th>{summary ? "가장 빠른 쿨" : "쿨"}</th>
          </tr>
        </thead>
        <tbody>
          {words.map((w) => (
            <tr key={w.id}>
              <td className="c1 hanzi">
                {w.hanzi}
                {actions && <div className="row-actions">{actions(w)}</div>}
              </td>
              <td className="c2">{w.pinyin}</td>
              <td className="c3">{w.meanings.join(", ")}</td>
              {view.kind === "summary" ? (
                <>
                  <td className="dots">
                    {DIRECTIONS.map((d) => (
                      <span
                        key={d}
                        className="dot"
                        title={`${DIRECTION_LABELS[d]} · ${cooldownCell(w.cards[d], now)}`}
                        onClick={(e) => {
                          const el = e.currentTarget;
                          el.dataset.open = el.dataset.open ? "" : "1";
                        }}
                        data-label={`${DIRECTION_LABELS[d]} · ${cooldownCell(w.cards[d], now)}`}
                      >
                        {ratingDot(w.cards[d])}
                      </span>
                    ))}
                  </td>
                  <td>{earliestCooldown(w, now)}</td>
                </>
              ) : (
                <>
                  <td className="dot-cell">{ratingDot(w.cards[view.direction])}</td>
                  <td>{cooldownCell(w.cards[view.direction], now)}</td>
                </>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
