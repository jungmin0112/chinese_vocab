/**
 * 글자 획 자료 읽기 (설계문서 19·20절). public/strokes/<유니코드 16진수>.json(HSK 글자), 없으면 jsDelivr의 hanzi-writer-data.
 * strokes: 획 모양(SVG path), medians: 획 가운데 선(1024 칸, y는 위가 +),
 * parts: 부분이 끝나는 획 번호(scripts/add-stroke-parts.py, CDN 자료엔 없음)
 */
import { fitTo, scoreCharacter, type Pt } from "./stroke-score";

export const STROKE_CDN = "https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0.1/";

export type CharData = { strokes: string[]; medians: Pt[][]; parts?: number[] };

const cache = new Map<string, Promise<CharData>>();

export function loadChar(char: string): Promise<CharData> {
  let p = cache.get(char);
  if (!p) {
    p = fetchChar(char);
    p.catch(() => cache.delete(char));
    cache.set(char, p);
  }
  return p;
}

async function fetchChar(char: string): Promise<CharData> {
  const local = await fetch(`/strokes/${char.codePointAt(0)!.toString(16)}.json`);
  if (local.ok) return local.json();
  const remote = await fetch(`${STROKE_CDN}${encodeURIComponent(char)}.json`);
  if (!remote.ok) throw new Error(`no stroke data: ${char}`);
  return remote.json();
}

/** 칸(가로세로 size, 안쪽 여백 pad)의 화면 좌표 → 자료 좌표(1024 칸). Hanzi Writer의 Positioner와 같은 계산. */
export function toData(size: number, pad: number, [px, py]: Pt): Pt {
  const scale = (size - 2 * pad) / 1024;
  const yOffset = 124 * scale + pad;
  return [(px - pad) / scale, (size - yOffset - py) / scale];
}

/**
 * 손글씨 칸(여백 없음, 가로세로 size)에 쓴 글씨와 정답 글자의 모양 유사도 %.
 * 쓴 글씨를 정답 글자의 자리·크기에 맞춘 뒤 비교한다(퀴즈 직접 쓰기, 20절 12). 자료를 못 읽으면 null.
 */
export async function handSimilarity(char: string, strokes: Pt[][], size: number): Promise<number | null> {
  try {
    const { medians } = await loadChar(char);
    const mine = strokes.map((st) => st.map((p) => toData(size, 0, p)));
    return scoreCharacter(fitTo(mine, medians), medians);
  } catch {
    return null;
  }
}
