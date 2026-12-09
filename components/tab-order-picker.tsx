"use client";

/**
 * 설정 > 아래 탭 배치 (12/9 정민): 퀴즈 방향 칸처럼 탭을 끌어서 다른 자리에 놓으면 서로 바뀐다.
 * 누르기만 하면 고른 상태가 되고, 다른 탭을 누르면 둘이 바뀐다. 홈은 늘 가운데라 움직이지 않는다.
 */
import { useRef, useState } from "react";
import { TAB_INFO } from "@/components/tab-bar";
import type { TabId } from "@/lib/settings";

interface Drag {
  index: number;
  x0: number;
  y0: number;
  x: number;
  y: number;
  moved: boolean;
}

/** i번과 j번 자리를 바꾼 새 순서 */
export function swapTabs(order: TabId[], i: number, j: number): TabId[] {
  const next = [...order];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

function TabFace({ id }: { id: string }) {
  const t = TAB_INFO.find((x) => x.id === id)!;
  return (
    <>
      <svg className="tab-icon" viewBox="0 0 24 24" aria-hidden="true">
        <path d={t.icon} />
      </svg>
      <span>{t.label}</span>
    </>
  );
}

export default function TabOrderPicker({ order, onChange }: { order: TabId[]; onChange: (order: TabId[]) => void }) {
  const [drag, setDrag] = useState<Drag | null>(null);
  const dragRef = useRef<Drag | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [picked, setPicked] = useState<number | null>(null);

  const slotAt = (x: number, y: number): number | null => {
    const el = document.elementFromPoint(x, y)?.closest("[data-tab-slot]");
    const v = el?.getAttribute("data-tab-slot");
    return v == null ? null : Number(v);
  };

  function tap(i: number) {
    if (picked === null) return setPicked(i);
    if (picked !== i) onChange(swapTabs(order, picked, i));
    setPicked(null);
  }

  function down(e: React.PointerEvent, index: number) {
    if (e.button !== 0) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const d = { index, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, moved: false };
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
    if (!d.moved) return tap(d.index);
    const target = slotAt(e.clientX, e.clientY);
    setPicked(null);
    if (target !== null && target !== d.index) onChange(swapTabs(order, d.index, target));
  }
  function cancel() {
    dragRef.current = null;
    setDrag(null);
    setHover(null);
  }

  // 자리 0·1 | 홈 | 자리 2·3
  const slot = (i: number) => (
    <div key={i} className={`to-slot${hover === i ? " hover" : ""}`} data-tab-slot={i}>
      <button
        type="button"
        className={`to-piece${picked === i ? " picked" : ""}${drag?.moved && drag.index === i ? " lifted" : ""}`}
        aria-pressed={picked === i}
        onPointerDown={(e) => down(e, i)}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={cancel}
        onClick={(e) => {
          if (e.detail === 0) tap(i); // 키보드
        }}
      >
        <TabFace id={order[i]} />
      </button>
    </div>
  );

  return (
    <div className="tab-order">
      <div className="to-bar">
        {slot(0)}
        {slot(1)}
        <div className="to-home" aria-label="홈 (가운데 고정)">
          <span className="home-circle">
            <svg className="tab-icon" viewBox="0 0 24 24" aria-hidden="true">
              <path d={TAB_INFO.find((t) => t.id === "home")!.icon} />
            </svg>
          </span>
        </div>
        {slot(2)}
        {slot(3)}
      </div>
      {drag?.moved && (
        <div className="to-piece to-ghost" style={{ left: drag.x, top: drag.y }} aria-hidden="true">
          <TabFace id={order[drag.index]} />
        </div>
      )}
    </div>
  );
}
