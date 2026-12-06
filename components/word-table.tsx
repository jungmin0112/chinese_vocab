"use client";

/**
 * 단어 목록 (설계문서 7절, 12/2 카드형으로 바꿈). 표 형식:
 * `간화자 | 뜻·병음 | 고른 방향마다 칸` — 방향 아이콘은 맨 위 열 제목에만 둔다.
 * 칸은 둥근 네모에 쿨 문구(가능 / 1/3, 3일 뒤 / 12/04 …) 두 줄, 그 방향 카드의 마지막 평가 색.
 * 간화자·뜻 칸은 고정하고 방향 칸이 많으면 옆으로 밀어서 본다.
 * [단어 관리]의 수정·삭제 아이콘은 간화자 아래에 둔다.
 * 간화자를 누르면 단어 카드(19절)가 열린다.
 */
import { useState } from "react";
import { DirectionIcon } from "@/components/icons";
import WordCard from "@/components/word-card";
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
  cell,
}: {
  words: Word[];
  now: Date;
  empty: string;
  directions: Direction[];
  actions?: (word: Word) => React.ReactNode;
  /** 방향 칸을 다르게 그릴 때 (오답노트). 없으면 쿨 칸. */
  cell?: (word: Word, direction: Direction) => React.ReactNode;
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  const open = words.find((w) => w.id === openId);
  if (words.length === 0) return <p className="empty">{empty}</p>;
  return (
    <div className="table-wrap word-list-wrap">
      {open && <WordCard word={open} onClose={() => setOpenId(null)} />}
      <table className="word-list">
        <thead>
          <tr>
            <th className="wl-hz">간화자</th>
            <th className="wl-meta">뜻 · 병음</th>
            {directions.map((d) => (
              <th key={d} className="wl-dir">
                <DirectionIcon direction={d} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {words.map((w) => (
            <tr key={w.id}>
              <td className="wl-hz">
                <button type="button" className="hanzi hanzi-open" onClick={() => setOpenId(w.id)}>
                  {w.hanzi}
                </button>
                {actions && <div className="row-actions">{actions(w)}</div>}
              </td>
              <td className="wl-meta">
                <span className="word-meaning">{w.meanings.join(", ")}</span>
                <span className="word-pinyin">{w.pinyin}</span>
              </td>
              {directions.map((d) => {
                if (cell) return <td key={d} className="wl-dir">{cell(w, d)}</td>;
                const [main, sub] = splitCool(cooldownText(w.cards[d], now));
                return (
                  <td key={d} className="wl-dir">
                    <div className={`cool-box ${w.cards[d].lastRating ?? "new"}`}>
                      <span className="cool-main">{main}</span>
                      {sub && <span className="cool-sub">{sub}</span>}
                    </div>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
