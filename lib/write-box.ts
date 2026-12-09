/**
 * 모든 쓰기 칸(획순·쓰기 연습·겹쳐 쓰기·퀴즈 직접 쓰기·설정 써 보기)의 크기 (12/7 정민).
 * 한 화면에 두 칸, 가장 좁은 단어 카드 팝업의 획순 영역 폭을 기준으로 한 크기를 모두 같이 쓴다.
 * 글자가 많으면 옆으로 이어지고(components/cell-strip), 양옆 WRITE_PEEK 만큼 다음 칸이 흐리게 보인다.
 * 12/9 정민: 칸이 작다 → 칸 사이·양옆 엿보기 폭을 줄여 칸을 키움.
 * 단어 카드 획순 영역 폭 = 화면 폭 − 68px (카드 여백), 최대 516px.
 */
export const WRITE_GAP = 8;
/** 양옆으로 이웃 칸이 살짝 보이는 폭 */
export const WRITE_PEEK = 12;
const CARD_OVERHEAD = 68;
const CARD_MAX = 516;

export function writeBoxSize(viewportWidth: number, ownWidth?: number): number {
  const card = Math.min(CARD_MAX, viewportWidth - CARD_OVERHEAD);
  const width = ownWidth === undefined ? card : Math.min(card, ownWidth);
  return Math.max(60, Math.floor((width - WRITE_GAP - 2 * WRITE_PEEK) / 2));
}
