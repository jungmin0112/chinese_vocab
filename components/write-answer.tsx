"use client";

/**
 * 간화자 직접 쓰기 답 (설계문서 20절). 글자 수만큼 칸을 가로로(최대 4개) 두고, [확인]을 누르면
 * 칸마다 정답 글자와 모양 유사도(%)를 재서
 * 모든 글자가 설정의 퀴즈 정답 기준(기본 60%) 이상이면 맞힌 것으로 본다(12/7 정민). 쓴 글씨는 정답 글자의 자리·크기에 맞춰 비교한다.
 * 획 자료를 못 읽은 글자만 예전처럼 인식 결과 상위 3개로 판정한다. 인식된 글자는 화면에 보여 주기만 한다.
 */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import WritePad from "@/components/write-pad";
import { bestGuess, matchesTarget, recognize, warmRecognizer, type Stroke } from "@/lib/handwriting";
import { loadSettings } from "@/lib/settings";
import { loadChar, toData } from "@/lib/stroke-data";
import { fitTo, scoreCharacter } from "@/lib/stroke-score";

const GAP = 10;
const MAX_SIZE = 150;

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

  const size = Math.min(MAX_SIZE, Math.floor((width - GAP * (chars.length - 1)) / chars.length));
  const ready = strokes.every((s) => s.length > 0);

  /** 글자 하나의 모양 유사도 %. 자료를 못 읽으면 null */
  async function similarityOf(i: number): Promise<number | null> {
    try {
      const { medians } = await loadChar(chars[i]);
      const mine = (strokes[i] ?? []).map((st) => st.map((p) => toData(size, 0, p)));
      return scoreCharacter(fitTo(mine, medians), medians);
    } catch {
      return null;
    }
  }

  async function check() {
    setBusy(true);
    try {
      const pass = loadSettings().quizWritePass;
      const sims = await Promise.all(chars.map((_, i) => similarityOf(i)));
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
      <div className="write-row" style={{ gap: GAP }}>
        {chars.map((c, i) => (
          <div key={i} className="write-cell" style={{ width: size }}>
            <WritePad
              size={size}
              strokes={strokes[i] ?? []}
              disabled={!!graded || busy}
              label={`${i + 1}번째 글자 쓰는 칸`}
              onChange={(s) => setStrokes((all) => all.map((x, j) => (j === i ? s : x)))}
            />
            {!graded && (
              <button
                type="button"
                className="small write-clear"
                disabled={busy || !strokes[i]?.length}
                onClick={() => setStrokes((all) => all.map((x, j) => (j === i ? [] : x)))}
              >
                지우기
              </button>
            )}
          </div>
        ))}
      </div>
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
