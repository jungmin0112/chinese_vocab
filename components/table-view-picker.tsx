"use client";

/**
 * 단어 표의 방향 선택 (설계문서 7절). [단어 관리] 안에 방향 버튼 6개, 눌러서 켜고 끄는 다중 선택.
 * 켠 방향마다 표에 쿨 칸이 하나씩 생긴다. 이 기기에 기억한다.
 */
import { useEffect, useState } from "react";
import { DirectionIcon } from "@/components/icons";
import { DIRECTION_LABELS } from "@/lib/quiz";
import { loadTableDirections, saveTableDirections } from "@/lib/session-store";
import { DIRECTIONS, type Direction } from "@/lib/types";

// 퀴즈 탭과 같은 순서 (문제 성분별)
const ORDER: Direction[] = ["pinyin_meaning", "pinyin_hanzi", "hanzi_meaning", "hanzi_pinyin", "meaning_hanzi", "meaning_pinyin"];

export function useTableDirections(): [Direction[], (directions: Direction[]) => void] {
  const [directions, setDirections] = useState<Direction[]>(["pinyin_meaning"]);
  useEffect(() => setDirections(loadTableDirections()), []);
  return [
    directions,
    (next) => {
      setDirections(next);
      saveTableDirections(next);
    },
  ];
}

export default function DirectionToggles({
  directions,
  onChange,
}: {
  directions: Direction[];
  onChange: (directions: Direction[]) => void;
}) {
  return (
    <div className="chips table-directions">
      {ORDER.map((d) => {
        const on = directions.includes(d);
        return (
          <button
            key={d}
            className={`chip dir-chip ${on ? "include" : ""}`}
            aria-pressed={on}
            aria-label={DIRECTION_LABELS[d]}
            title={DIRECTION_LABELS[d]}
            onClick={() => onChange(DIRECTIONS.filter((x) => (x === d ? !on : directions.includes(x))))}
          >
            <DirectionIcon direction={d} />
          </button>
        );
      })}
    </div>
  );
}
