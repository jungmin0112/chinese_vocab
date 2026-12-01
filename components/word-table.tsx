"use client";

/**
 * 단어 표 (설계문서 7절). `간화자 | 병음 | 한글 뜻 | 고른 방향마다 쿨 칸`
 * 쿨 칸은 영어 단어장과 같은 쿨 문구(5분 뒤 / 3일 뒤 (12/01) / 지금 가능 (1/3) / 오늘은 끝 (3/3))를 쓰고, 칸을 그 방향 카드의 마지막 평가 색으로 칠한다.
 * [단어 관리]의 [수정] [삭제]는 가로로 밀지 않아도 누를 수 있게 간화자 칸 아래에 둔다.
 */
import { DirectionIcon } from "@/components/icons";
import { DIRECTION_LABELS } from "@/lib/quiz";
import { cooldownText } from "@/lib/review";
import type { Direction, Word } from "@/lib/types";

export default function WordTable({
  words,
  now,
  empty,
  directions,
  actions,
}: {
  words: Word[];
  now: Date;
  empty: string;
  directions: Direction[];
  actions?: (word: Word) => React.ReactNode;
}) {
  if (words.length === 0) return <p className="empty">{empty}</p>;
  return (
    <div className="table-wrap">
      <table className="word-table">
        <thead>
          <tr>
            <th className="c1">간화자</th>
            <th className="c2">병음</th>
            <th className="c3">한글 뜻</th>
            {directions.map((d) => (
              <th key={d}>
                <DirectionIcon direction={d} />
              </th>
            ))}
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
              {directions.map((d) => (
                <td key={d}>
                  <span className={`cool ${w.cards[d].lastRating ?? "new"}`}>{cooldownText(w.cards[d], now)}</span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
