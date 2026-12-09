"use client";

/**
 * 설정 [손글씨 채점 기준] 아래의 시험 칸 (12/7 정민: 기준을 바꾸고 바로 써 보게).
 * 내 단어장(없으면 추천 단어)에서 4글자 이하 단어를 하나 골라 보여 준다. [다른 단어]로 바꾼다.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useApp } from "@/components/app-context";
import StrokeStage, { strokeChars } from "@/components/stroke-order";
import WritePad from "@/components/write-pad";
import PenTools from "@/components/pen-tools";
import type { PenTool } from "@/lib/erase";
import { writeBoxSize } from "@/lib/write-box";
import CellStrip from "@/components/cell-strip";
import { loadSettings } from "@/lib/settings";
import { handSimilarity } from "@/lib/stroke-data";
import { RECOMMENDED_WORDS } from "@/lib/recommended-words";
import type { Stroke } from "@/lib/handwriting";

type Sample = { hanzi: string; meaning: string };

function useRandomWord(): [Sample | null, () => void] {
  const { words } = useApp();
  const [pick, setPick] = useState<Sample | null>(null);
  const pool = useCallback((): Sample[] => {
    const mine = words.map((w) => ({ hanzi: w.hanzi, meaning: w.meanings.join(", ") }));
    const list = mine.length ? mine : RECOMMENDED_WORDS.map(([, hanzi, , m]) => ({ hanzi, meaning: m.join(", ") }));
    return list.filter((s) => {
      const n = strokeChars(s.hanzi).length;
      return n > 0 && n <= 4 && n === [...s.hanzi].length;
    });
  }, [words]);
  const next = useCallback(() => {
    const list = pool();
    if (!list.length) return setPick(null);
    setPick((cur) => {
      const others = list.length > 1 ? list.filter((s) => s.hanzi !== cur?.hanzi) : list;
      return others[Math.floor(Math.random() * others.length)];
    });
  }, [pool]);
  useEffect(() => {
    if (!pick) next();
  }, [pick, next]);
  return [pick, next];
}

function TryHead({ sample, onNext }: { sample: Sample; onNext: () => void }) {
  return (
    <div className="try-head">
      <span>
        <b className="try-hanzi">{sample.hanzi}</b>
        <span className="muted small"> {sample.meaning}</span>
      </span>
      <button type="button" className="small" onClick={onNext}>
        다른 단어
      </button>
    </div>
  );
}


/** 퀴즈 직접 쓰기와 같은 칸·같은 판정으로 써 본다 */
export function QuizWriteTry() {
  const [sample, next] = useRandomWord();
  const wrap = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(320);
  const chars = sample ? [...sample.hanzi] : [];
  const [strokes, setStrokes] = useState<Stroke[][]>([]);
  const [result, setResult] = useState<{ sims: (number | null)[]; pass: number } | null>(null);
  const [tools, setTools] = useState<Record<number, PenTool>>({});

  useLayoutEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    setStrokes(chars.map(() => []));
    setResult(null);
    setTools({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sample?.hanzi]);

  const size = writeBoxSize(typeof window === "undefined" ? 390 : window.innerWidth, width); // 한 줄에 두 칸, 모든 쓰기 칸과 같은 크기
  async function check() {
    const sims = await Promise.all(chars.map((c, i) => handSimilarity(c, strokes[i] ?? [], size)));
    setResult({ sims, pass: loadSettings().quizWritePass });
  }
  const known = result?.sims.filter((v): v is number => v !== null) ?? [];
  const correct = result ? result.sims.every((v) => v !== null && v >= result.pass) : false;

  return (
    <div className="write-try" ref={wrap}>
      <p className="try-title">써 보기</p>
      {sample ? <TryHead sample={sample} onNext={next} /> : <p className="muted small">써 볼 단어가 없습니다.</p>}
      {sample && (
        <>
          <CellStrip
            count={chars.length}
            size={size}
            cell={(i) => (
              <div key={`${sample.hanzi}-${i}`} className="write-cell" style={{ width: size }}>
                <WritePad
                  size={size}
                  strokes={strokes[i] ?? []}
                  label={`${i + 1}번째 글자 쓰는 칸`}
                  tool={tools[i] ?? "pen"}
                  onChange={(s) => {
                    setStrokes((all) => all.map((x, j) => (j === i ? s : x)));
                    setResult(null);
                  }}
                />
                <div className="cell-foot">
                  <PenTools tool={tools[i] ?? "pen"} onChange={(t) => setTools((all) => ({ ...all, [i]: t }))} />
                  <span className="practice-result">{result ? (result.sims[i] === null ? "–" : `${result.sims[i]}%`) : " "}</span>
                </div>
              </div>
            )}
          />
          <div className="practice-bar">
            <span className="small">
              {result && known.length > 0 && `${correct ? "정답" : "오답"} (기준 ${result.pass}%)`}
            </span>
            <div className="practice-actions">
              <button type="button" className="small primary-sm" disabled={strokes.some((s) => !s.length)} onClick={check}>
                확인
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

/** 단어 카드 쓰기 연습과 같은 칸에서 써 본다 (부수 정자 바꾸기·완성도) */
export function PracticeWriteTry() {
  const [sample, next] = useRandomWord();
  return (
    <div className="write-try">
      <p className="try-title">써 보기</p>
      {sample ? (
        <>
          <TryHead sample={sample} onNext={next} />
          <StrokeStage key={sample.hanzi} hanzi={sample.hanzi} initialMode="practice" />
        </>
      ) : (
        <p className="muted small">써 볼 단어가 없습니다.</p>
      )}
    </div>
  );
}
