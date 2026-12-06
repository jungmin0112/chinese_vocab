/**
 * 손글씨 인식 (설계문서 20절). hanzi_lookup(LGPL-3.0, WebAssembly)을 웹 워커에서 돌린다. 외부 서버·가입 없음.
 * 획 하나는 [x, y] 점들의 배열. 좌표는 칸 안의 화면 좌표(아래로 갈수록 y가 커짐) 그대로 넘긴다.
 */
import { COMMON_CHARS } from "./common-chars";

export type Point = [number, number];
export type Stroke = Point[];

/** 인식 결과 상위 몇 개 안에 정답이 있으면 정답으로 볼지 (12/6 추천안 A) */
export const WRITE_TOP_N = 3;

let worker: Worker | null = null;
let seq = 0;
const waiting = new Map<number, { resolve: (v: string[]) => void; reject: (e: Error) => void }>();

function getWorker(): Worker {
  if (worker) return worker;
  worker = new Worker("/hanzi-lookup/worker.js");
  worker.onmessage = (e: MessageEvent<{ id: number; matches?: { hanzi: string }[]; error?: string }>) => {
    const w = waiting.get(e.data.id);
    if (!w) return;
    waiting.delete(e.data.id);
    if (e.data.error) w.reject(new Error(e.data.error));
    else w.resolve((e.data.matches ?? []).map((m) => m.hanzi));
  };
  // 워커 파일을 못 불러오거나 워커 안에서 오류가 나면 기다리는 요청을 모두 실패로 끝내고, 다음에 새 워커를 만든다
  worker.onerror = (e) => {
    e.preventDefault();
    const err = new Error(e.message || "손글씨 인식기를 불러오지 못했습니다.");
    for (const w of waiting.values()) w.reject(err);
    waiting.clear();
    worker?.terminate();
    worker = null;
  };
  return worker;
}

/** 미리 불러 두기 (쓰기 문제가 나오기 전에). 실패해도 무시한다. */
export function warmRecognizer(): void {
  recognize([], 1).catch(() => {});
}

/** 쓴 글자를 비슷한 순으로 돌려준다. */
export function recognize(strokes: Stroke[], limit = 40): Promise<string[]> {
  const id = ++seq;
  return new Promise((resolve, reject) => {
    waiting.set(id, { resolve, reject });
    getWorker().postMessage({ id, strokes, limit });
  });
}

/**
 * 정답 글자가 인식 결과 상위 n개 안에 있는지. 인식기는 드문 글자(旒 旖 등)도 많이 내놓으므로
 * 자주 쓰는 글자(COMMON_CHARS)와 정답 글자만 남긴 뒤 순위를 센다.
 */
export function matchesTarget(candidates: string[], target: string, n = WRITE_TOP_N): boolean {
  return commonOnly(candidates, target).slice(0, n).includes(target);
}

/** 화면에 "인식: X"로 보여 줄 글자 (자주 쓰는 글자 중 1순위) */
export function bestGuess(candidates: string[], target: string): string {
  return commonOnly(candidates, target)[0] ?? candidates[0] ?? "?";
}

function commonOnly(candidates: string[], target: string): string[] {
  return candidates.filter((c) => c === target || COMMON_CHARS.has(c));
}
