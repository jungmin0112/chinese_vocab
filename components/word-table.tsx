"use client";

/**
 * 단어 목록 (설계문서 7절, 12/2 카드형으로 바꿈). 단어마다 한 줄:
 * `[큰 간화자] [뜻 / 병음] [고른 방향마다 둥근 네모 칸]`
 * 칸 위쪽에 방향 아이콘, 아래에 쿨 문구(가능 / 1/3, 3일 뒤 / 12/04 …)를 두 줄로 쓰고,
 * 그 방향 카드의 마지막 평가 색으로 칠한다. 칸이 많으면 옆으로 밀어서 본다.
 * [단어 관리]의 수정·삭제 아이콘은 간화자 아래에 둔다.
 */
import { DirectionIcon } from "@/components/icons";
import { cooldownText } from "@/lib/review";
import type { Direction, Word } from "@/lib/types";

/** "가능 (1/3)" → ["가능", "1/3"], "5분 뒤" → ["5분 뒤", ""] */
export function splitCool(text: string): [string, string] {
  const m = text.match(/^(.*?) \((.*)\)$/);
  return m ? [m[1], m[2]] : [text, ""];
}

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
    <ul className="word-list">
      {words.map((w) => (
        <li key={w.id} className="word-row">
          <div className="word-hz">
            <span className="hanzi">{w.hanzi}</span>
            {actions && <div className="row-actions">{actions(w)}</div>}
          </div>
          <div className="word-meta">
            <span className="word-meaning">{w.meanings.join(", ")}</span>
            <span className="word-pinyin">{w.pinyin}</span>
          </div>
          {directions.length > 0 && (
            <div className="cools">
              {directions.map((d) => {
                const [main, sub] = splitCool(cooldownText(w.cards[d], now));
                return (
                  <div key={d} className={`cool-dot ${w.cards[d].lastRating ?? "new"}`}>
                    <DirectionIcon direction={d} />
                    <span className="cool-main">{main}</span>
                    {sub && <span className="cool-sub">{sub}</span>}
                  </div>
                );
              })}
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
