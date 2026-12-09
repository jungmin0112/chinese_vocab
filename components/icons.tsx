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

/** 지우개 (쓰기 칸 도구) */
export function EraserIcon() {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M8.5 20H20" />
      <path d="M3.8 14.7l9.9-9.9a2 2 0 0 1 2.8 0l3.7 3.7a2 2 0 0 1 0 2.8L12 19.5a2 2 0 0 1-1.4.5H8.9a2 2 0 0 1-1.4-.6l-3.7-3.7a1 1 0 0 1 0-1z" />
      <path d="M9 9.5l6.5 6.5" />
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

export function SpeakerIcon() {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 9.5h4l5-4v13l-5-4H4z" />
      <path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a7.5 7.5 0 0 1 0 11" />
    </svg>
  );
}

/** 성분 아이콘: 간화자(字), 한글 뜻(가), 한어병음(A). 정민이 준 참고 사진(가 A あ 文 아이콘)처럼 굵은 고딕 글자. 테두리 있는 네모 안에 그린다. */
export function SideIcon({ side }: { side: Side }) {
  return (
    <svg className="side-icon" viewBox="0 0 24 24" role="img" aria-label={SIDE_NAME[side]}>
      <rect x="1.5" y="1.5" width="21" height="21" rx="5" className="frame" />
      {side === "hanzi" && (
        <text x="12" y="17" textAnchor="middle" className="glyph hz">
          字
        </text>
      )}
      {side === "meaning" && (
        <text x="12" y="16.8" textAnchor="middle" className="glyph ko">
          가
        </text>
      )}
      {side === "pinyin" && (
        <text x="12" y="16.8" textAnchor="middle" className="glyph lat">
          A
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
