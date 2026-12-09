"use client";

/**
 * 간화자 직접 쓰기 답 (설계문서 20절). 글자 수만큼 칸을 가로로(최대 4개, 한 화면 두 칸, 옆으로 밀어 넘김) 두고, [확인]을 누르면
 * 칸마다 정답 글자와 모양 유사도(%)를 재서
 * 모든 글자가 설정의 퀴즈 정답 기준(기본 60%) 이상이면 맞힌 것으로 본다(12/7 정민). 쓴 글씨는 정답 글자의 자리·크기에 맞춰 비교한다.
 * 획 자료를 못 읽은 글자만 예전처럼 인식 결과 상위 3개로 판정한다. 인식된 글자는 화면에 보여 주기만 한다.
 */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import WritePad from "@/components/write-pad";
import PenTools from "@/components/pen-tools";
import type { PenTool } from "@/lib/erase";
import { writeBoxSize } from "@/lib/write-box";
import CellStrip from "@/components/cell-strip";
import { bestGuess, matchesTarget, recognize, warmRecognizer, type Stroke } from "@/lib/handwriting";
import { loadSettings } from "@/lib/settings";
import { handSimilarity } from "@/lib/stroke-data";


export default function WriteAnswer({
  chars,
  graded,
  onDone,
  onSkip,
}: {
  chars: string[];
  /** 채점이 끝났으면 인식된 글자 (칸은 잠근다) */
  graded: { answer: string } | null;
  onDone: (answer: string, correct: boolean) => void;
  onSkip: () => void;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(320);
  const [strokes, setStrokes] = useState<Stroke[][]>(() => chars.map(() => []));
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  /** 칸마다 고른 도구 (12/9 정민: 연필·지우개 아이콘) */
  const [tools, setTools] = useState<Record<number, PenTool>>({});
  const [similarity, setSimilarity] = useState<number | null>(null);
  const key = chars.join("");

  useEffect(() => {
    setStrokes(chars.map(() => []));
    setFailed(false);
    warmRecognizer();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useLayoutEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  const size = writeBoxSize(typeof window === "undefined" ? 390 : window.innerWidth, width); // 한 줄에 두 칸, 모든 쓰기 칸과 같은 크기
  const ready = strokes.every((s) => s.length > 0);

  async function check() {
    setBusy(true);
    try {
      const pass = loadSettings().quizWritePass;
      const sims = await Promise.all(chars.map((c, i) => handSimilarity(c, strokes[i] ?? [], size)));
      const needRecognize = sims.some((v) => v === null);
      const results = await Promise.all(strokes.map((s) => recognize(s).catch((e) => (needRecognize ? Promise.reject(e) : [] as string[]))));
      const correct = sims.every((v, i) => (v === null ? matchesTarget(results[i], chars[i]) : v >= pass));
      const known = sims.filter((v): v is number => v !== null);
      setSimilarity(known.length ? Math.round(known.reduce((a, b) => a + b, 0) / known.length) : null);
      const answer = results.map((r, i) => (r.length ? bestGuess(r, chars[i]) : "?")).join("");
      onDone(answer, correct);
    } catch {
      setFailed(true);
    }
    setBusy(false);
  }

  return (
    <div className="write-answer" ref={wrap}>
      <CellStrip
        count={chars.length}
        size={size}
        cell={(i) => (
          <div key={i} className="write-cell" style={{ width: size }}>
            <WritePad
              size={size}
              strokes={strokes[i] ?? []}
              disabled={!!graded || busy}
              label={`${i + 1}번째 글자 쓰는 칸`}
              tool={tools[i] ?? "pen"}
              onChange={(s) => setStrokes((all) => all.map((x, j) => (j === i ? s : x)))}
            />
            {!graded && (
              <PenTools disabled={busy} tool={tools[i] ?? "pen"} onChange={(t) => setTools((all) => ({ ...all, [i]: t }))} />
            )}
          </div>
        )}
      />
      {failed && <div className="error">글씨 인식을 불러오지 못했습니다. 다시 눌러 주십시오.</div>}
      {graded ? (
        <p className="write-guess muted">
          {similarity !== null && <>유사도 {similarity}% · </>}인식된 글자: {graded.answer || "-"}
        </p>
      ) : (
        <>
          <button type="button" className="primary" disabled={!ready || busy} onClick={check}>
            {busy ? "확인 중…" : "확인"}
          </button>
          <button type="button" className="skip" disabled={busy} onClick={onSkip}>
            넘기기
          </button>
        </>
      )}
    </div>
  );
}
