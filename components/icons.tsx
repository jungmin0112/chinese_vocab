import { DIRECTION_LABELS, SIDE_NAME } from "@/lib/quiz";
import { DIRECTION_SIDES, type Direction, type Side } from "@/lib/types";

/** 작은 선 아이콘 (수정·삭제). 글자 대신 쓰고, 화면 읽기용 이름은 aria-label로 준다. */
export function PencilIcon() {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4z" />
      <path d="M13.5 6.5l4 4" />
    </svg>
  );
}

export function TrashIcon() {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 7h16" />
      <path d="M9 7V4.5h6V7" />
      <path d="M6 7l1 13h10l1-13" />
      <path d="M10 11v6M14 11v6" />
    </svg>
  );
}

/** 성분 아이콘: 간화자(字), 한글 뜻(ㄱ과 ㄴ을 합친 모양), 한어병음(Aa). 테두리 있는 네모 안에 그린다. */
export function SideIcon({ side }: { side: Side }) {
  return (
    <svg className="side-icon" viewBox="0 0 24 24" role="img" aria-label={SIDE_NAME[side]}>
      <rect x="1.5" y="1.5" width="21" height="21" rx="5" className="frame" />
      {side === "hanzi" && (
        <text x="12" y="17" textAnchor="middle" className="glyph hz">
          字
        </text>
      )}
      {side === "meaning" && <path className="stroke" d="M6 6.5h6v5.5M12 12.5v5h6.5" />}
      {side === "pinyin" && (
        <text x="12" y="16.5" textAnchor="middle" className="glyph">
          Aa
        </text>
      )}
    </svg>
  );
}

/** 방향 아이콘: [문제 아이콘] → [정답 아이콘]. */
export function DirectionIcon({ direction }: { direction: Direction }) {
  const [from, to] = DIRECTION_SIDES[direction];
  return (
    <span className="dir-icon" title={DIRECTION_LABELS[direction]} aria-label={DIRECTION_LABELS[direction]} role="img">
      <SideIcon side={from} />
      <svg className="dir-arrow" viewBox="0 0 12 12" aria-hidden="true">
        <path d="M1 6h9M6.5 2.5L10 6l-3.5 3.5" />
      </svg>
      <SideIcon side={to} />
    </span>
  );
}
