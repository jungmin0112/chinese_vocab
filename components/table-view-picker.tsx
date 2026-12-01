"use client";

/** 단어 표 위의 [보기] 옵션 (설계문서 7절): 방향별 보기(방향 선택) / 요약 보기. 이 기기에 기억한다. */
import { useEffect, useState } from "react";
import { DIRECTION_LABELS } from "@/lib/quiz";
import { loadTableView, saveTableView, type TableView } from "@/lib/session-store";
import { DIRECTIONS, type Direction } from "@/lib/types";

// 퀴즈 탭과 같은 순서 (문제 성분별)
const ORDER: Direction[] = ["pinyin_meaning", "pinyin_hanzi", "hanzi_meaning", "hanzi_pinyin", "meaning_hanzi", "meaning_pinyin"];

export function useTableView(): [TableView, (view: TableView) => void] {
  const [view, setView] = useState<TableView>({ kind: "direction", direction: "pinyin_meaning" });
  useEffect(() => setView(loadTableView()), []);
  return [
    view,
    (next) => {
      setView(next);
      saveTableView(next);
    },
  ];
}

export default function TableViewPicker({ view, onChange }: { view: TableView; onChange: (view: TableView) => void }) {
  const value = view.kind === "summary" ? "summary" : view.direction;
  return (
    <label className="view-picker">
      보기
      <select
        value={value}
        onChange={(e) => {
          const v = e.target.value;
          if (v === "summary") onChange({ kind: "summary" });
          else if ((DIRECTIONS as readonly string[]).includes(v)) onChange({ kind: "direction", direction: v as Direction });
        }}
      >
        {ORDER.map((d) => (
          <option key={d} value={d}>
            방향별: {DIRECTION_LABELS[d]}
          </option>
        ))}
        <option value="summary">요약 (6방향 모아 보기)</option>
      </select>
    </label>
  );
}
