"use client";

/**
 * 쓰기 칸 줄 (12/7 정민). 한 화면에 두 칸, 글자가 더 있으면 옆으로 이어져 밀어서 넘긴다.
 * - 칸마다 멈춘다(scroll-snap). 짧게 밀면 한 칸, 길게 밀면 여러 칸.
 * - 양옆에 이웃 칸이 살짝 보이고 흐리게(블러) 덮어서 옆에 칸이 더 있음을 알린다. 흐린 곳을 누르면 한 칸 넘긴다.
 * - 쓰는 칸 위에서는 손가락이 글씨를 쓰므로, 미는 것은 칸 사이·양옆·칸 아래(점수·지우기 줄)에서 한다.
 */
import { useEffect, useRef, useState } from "react";
import { WRITE_GAP, WRITE_PEEK } from "@/lib/write-box";

export default function CellStrip({
  count,
  size,
  cell,
  onFirstChange,
}: {
  count: number;
  size: number;
  /** i번째 칸 (너비 size인 칸 하나) */
  cell: (i: number) => React.ReactNode;
  /** 맨 왼쪽에 고정된 칸 번호가 바뀔 때 */
  onFirstChange?: (first: number) => void;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ left: false, right: count > 2 });
  const first = useRef(0);
  const changed = useRef(onFirstChange);
  changed.current = onFirstChange;
  const step = size + WRITE_GAP;

  function update() {
    const el = scroller.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setEdge({ left: el.scrollLeft > 2, right: el.scrollLeft < max - 2 });
    const f = Math.max(0, Math.min(count - 1, Math.round(el.scrollLeft / step)));
    if (f !== first.current) {
      first.current = f;
      changed.current?.(f);
    }
  }
  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollLeft = 0;
    first.current = 0;
    update();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, size]);

  const go = (dir: 1 | -1) => scroller.current?.scrollBy({ left: dir * step, behavior: "smooth" });
  const width = 2 * size + WRITE_GAP + 2 * WRITE_PEEK;

  if (count <= 2) {
    return (
      <div className="cell-strip still" style={{ gap: WRITE_GAP }}>
        {Array.from({ length: count }, (_, i) => cell(i))}
      </div>
    );
  }
  return (
    <div className="cell-strip" style={{ width, maxWidth: "100%" }}>
      <div
        ref={scroller}
        className="cell-scroller"
        style={{ gap: WRITE_GAP, paddingInline: WRITE_PEEK, scrollPaddingInline: WRITE_PEEK }}
        onScroll={update}
      >
        {Array.from({ length: count }, (_, i) => (
          <div key={i} className="cell-snap">
            {cell(i)}
          </div>
        ))}
      </div>
      <button type="button" className="cell-fade left" hidden={!edge.left} style={{ width: WRITE_PEEK }} onClick={() => go(-1)} aria-label="앞 칸" />
      <button type="button" className="cell-fade right" hidden={!edge.right} style={{ width: WRITE_PEEK }} onClick={() => go(1)} aria-label="다음 칸" />
    </div>
  );
}
