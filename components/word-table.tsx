"use client";

/**
 * 단어 표 (설계문서 7절). `● 간화자 | ● 병음 | ● 한글 뜻 | 간화자 쿨 | 병음 쿨 | 간→병 쿨`
 * [단어 관리]의 [수정] [삭제]는 가로로 밀지 않아도 누를 수 있게 간화자 칸 아래에 둔다.
 */
import { cooldownCell, ratingDot } from "@/lib/review";
import type { Word } from "@/lib/types";

export default function WordTable({
  words,
  now,
  empty,
  actions,
}: {
  words: Word[];
  now: Date;
  empty: string;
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
            <th>간화자 쿨</th>
            <th>병음 쿨</th>
            <th>간→병 쿨</th>
          </tr>
        </thead>
        <tbody>
          {words.map((w) => (
            <tr key={w.id}>
              <td className="c1 hanzi">
                <span className="dot">{ratingDot(w.cards.hanzi_meaning)}</span>
                {w.hanzi}
                {actions && <div className="row-actions">{actions(w)}</div>}
              </td>
              <td className="c2">
                <span className="dot">{ratingDot(w.cards.pinyin_meaning)}</span>
                {w.pinyin}
              </td>
              <td className="c3">
                <span className="dot">{ratingDot(w.cards.hanzi_pinyin)}</span>
                {w.meanings.join(", ")}
              </td>
              <td>{cooldownCell(w.cards.hanzi_meaning, now)}</td>
              <td>{cooldownCell(w.cards.pinyin_meaning, now)}</td>
              <td>{cooldownCell(w.cards.hanzi_pinyin, now)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
