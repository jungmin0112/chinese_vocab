/**
 * 모든 쓰기 칸(획순·쓰기 연습·겹쳐 쓰기·퀴즈 직접 쓰기·설정 써 보기)의 크기 (12/7 정민).
 * 한 줄에 두 칸이 꽉 차게, 가장 좁은 단어 카드 팝업의 획순 영역 폭을 기준으로 한 크기를 모두 같이 쓴다.
 * 단어 카드 획순 영역 폭 = 화면 폭 − 68px (카드 여백), 최대 516px (390px 폰에서 322px → 칸 156px).
 */
export const WRITE_GAP = 10;
const CARD_OVERHEAD = 68;
const CARD_MAX = 516;

export function writeBoxSize(viewportWidth: number, ownWidth?: number): number {
  const card = Math.min(CARD_MAX, viewportWidth - CARD_OVERHEAD);
  const width = ownWidth === undefined ? card : Math.min(card, ownWidth);
  return Math.max(60, Math.floor((width - WRITE_GAP) / 2));
}
