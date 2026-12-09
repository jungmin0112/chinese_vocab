"use client";

/** 연필·지우개 아이콘 (12/9 정민: 버튼 대신 아이콘. 칸마다 두지 않고 한곳에 모아 모든 칸에 같이 쓴다) */
import { EraserIcon, PencilIcon } from "@/components/icons";
import type { PenTool } from "@/lib/erase";

export default function PenTools({
  tool,
  onChange,
  disabled,
}: {
  tool: PenTool;
  onChange: (tool: PenTool) => void;
  disabled?: boolean;
}) {
  return (
    <div className="pen-tools" role="group" aria-label="쓰기 도구">
      <button
        type="button"
        className={`icon-btn pen-tool${tool === "pen" ? " on" : ""}`}
        aria-label="연필"
        aria-pressed={tool === "pen"}
        disabled={disabled}
        onClick={() => onChange("pen")}
      >
        <PencilIcon />
      </button>
      <button
        type="button"
        className={`icon-btn pen-tool${tool === "eraser" ? " on" : ""}`}
        aria-label="지우개 (닿은 획을 지웁니다)"
        aria-pressed={tool === "eraser"}
        disabled={disabled}
        onClick={() => onChange("eraser")}
      >
        <EraserIcon />
      </button>
    </div>
  );
}
