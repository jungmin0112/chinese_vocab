"use client";

/**
 * 퀴즈 방향 고르기: 위의 성분 3개 [뜻] [한어병음] [간화자]를 아래 [문제] ⇨ [정답] 칸으로 끌어다 넣는다.
 * 폰에서 끌기가 불편할 때를 위해 누르기도 된다: 성분을 누르면 다음 빈칸에, 이미 칸에 있으면 빠진다. 칸을 누르면 비운다.
 * 빈칸은 "랜덤" (둘 다 비면 6방향 섞기).
 */
import { useRef, useState } from "react";
import { SideIcon } from "@/components/icons";
import { SIDE_NAME } from "@/lib/quiz";
import { placeSide, type QuizSlots } from "@/lib/session-store";
import type { Side } from "@/lib/types";

const PALETTE: Side[] = ["meaning", "pinyin", "hanzi"]; // 사진 순서: 뜻, 한어병음, 간화자
type Slot = keyof QuizSlots;

interface Drag {
  side: Side;
  origin: Slot | null; // 칸에서 끌어냈으면 그 칸
  x0: number;
  y0: number;
  x: number;
  y: number;
  moved: boolean;
}

function Piece({ side }: { side: Side }) {
  return (
    <>
      <SideIcon side={side} />
      <span className="piece-name">{SIDE_NAME[side]}</span>
    </>
  );
}

export function slotsSummary(slots: QuizSlots, count: number): string {
  if (!slots.from && !slots.to) return "랜덤 → 랜덤 (6방향 섞기)";
  const a = slots.from ? SIDE_NAME[slots.from] : "랜덤";
  const b = slots.to ? SIDE_NAME[slots.to] : "랜덤";
  return count > 1 ? `${a} → ${b} (${count}방향 섞기)` : `${a} → ${b}`;
}

export default function DirectionSlots({
  slots,
  onChange,
  count,
}: {
  slots: QuizSlots;
  onChange: (slots: QuizSlots) => void;
  count: number;
}) {
  const [drag, setDrag] = useState<Drag | null>(null);
  const dragRef = useRef<Drag | null>(null);
  const [hover, setHover] = useState<Slot | null>(null);

  const slotAt = (x: number, y: number): Slot | null => {
    const el = document.elementFromPoint(x, y)?.closest("[data-slot]");
    return (el?.getAttribute("data-slot") as Slot | null) ?? null;
  };

  function tapPalette(side: Side) {
    if (slots.from === side) return onChange({ ...slots, from: null });
    if (slots.to === side) return onChange({ ...slots, to: null });
    onChange(placeSide(slots, side, !slots.from ? "from" : !slots.to ? "to" : "to"));
  }

  function down(e: React.PointerEvent, side: Side, origin: Slot | null) {
    if (e.button !== 0) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const d = { side, origin, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, moved: false };
    dragRef.current = d;
    setDrag(d);
  }

  function move(e: React.PointerEvent) {
    const d = dragRef.current;
    if (!d) return;
    const moved = d.moved || Math.hypot(e.clientX - d.x0, e.clientY - d.y0) > 8;
    const next = { ...d, x: e.clientX, y: e.clientY, moved };
    dragRef.current = next;
    setDrag(next);
    setHover(moved ? slotAt(e.clientX, e.clientY) : null);
  }

  function up(e: React.PointerEvent) {
    const d = dragRef.current;
    dragRef.current = null;
    setDrag(null);
    setHover(null);
    if (!d) return;
    if (!d.moved) {
      // 누르기
      if (d.origin) onChange({ ...slots, [d.origin]: null });
      else tapPalette(d.side);
      return;
    }
    const target = slotAt(e.clientX, e.clientY);
    if (target) onChange(placeSide(slots, d.side, target));
    else if (d.origin) onChange({ ...slots, [d.origin]: null }); // 칸 밖으로 끌어내면 비움
  }

  function cancel() {
    dragRef.current = null;
    setDrag(null);
    setHover(null);
  }

  const handlers = { onPointerMove: move, onPointerUp: up, onPointerCancel: cancel };
  // 키보드(Enter·Space)로 누르면 click만 오고(detail 0) 포인터 이벤트는 없다: 누르기와 똑같이 처리
  const keyClick = (e: React.MouseEvent, run: () => void) => {
    if (e.detail === 0) run();
  };

  const slotBox = (slot: Slot, label: string) => {
    const side = slots[slot];
    return (
      <div className={`slot ${side ? "filled" : ""} ${hover === slot ? "hover" : ""}`} data-slot={slot}>
        {side ? (
          <button
            type="button"
            className={`piece in-slot ${drag?.moved && drag.origin === slot ? "lifted" : ""}`}
            aria-label={`${label}: ${SIDE_NAME[side]} (누르면 비움)`}
            onPointerDown={(e) => down(e, side, slot)}
            onClick={(e) => keyClick(e, () => onChange({ ...slots, [slot]: null }))}
            {...handlers}
          >
            <Piece side={side} />
          </button>
        ) : (
          <span className="slot-empty">
            <span className="slot-label">{label}</span>
            랜덤
          </span>
        )}
      </div>
    );
  };

  return (
    <div className="dir-slots">
      <div className="palette">
        {PALETTE.map((side) => {
          const used = slots.from === side || slots.to === side;
          return (
            <button
              key={side}
              type="button"
              className={`piece ${used ? "used" : ""} ${drag?.moved && !drag.origin && drag.side === side ? "lifted" : ""}`}
              aria-pressed={used}
              onPointerDown={(e) => down(e, side, null)}
              onClick={(e) => keyClick(e, () => tapPalette(side))}
              {...handlers}
            >
              <Piece side={side} />
            </button>
          );
        })}
      </div>
      <p className="slots-title">퀴즈 방향 선택</p>
      <div className="slots">
        {slotBox("from", "문제")}
        <svg className="slots-arrow" viewBox="0 0 48 24" aria-hidden="true">
          <path d="M2 8h26V2l18 10-18 10v-6H2z" />
        </svg>
        {slotBox("to", "정답")}
      </div>
      <p className="muted small slots-summary">{slotsSummary(slots, count)}</p>
      {drag?.moved && (
        <div className="piece ghost" style={{ left: drag.x, top: drag.y }} aria-hidden="true">
          <Piece side={drag.side} />
        </div>
      )}
    </div>
  );
}
