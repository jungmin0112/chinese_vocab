"use client";

/**
 * 단어 카드의 획순·쓰기 (설계문서 19·20절). Hanzi Writer(MIT).
 * 자료는 public/strokes/<유니코드 16진수>.json(HSK 글자), 없으면 jsDelivr의 hanzi-writer-data.
 *
 * 세 가지 보기가 같은 크기의 칸을 쓴다 (12/6 정민: 넘어갈 때마다 크기가 달라 불편).
 * - 획순: 글자마다 한 획씩 그린다. 칸을 누르면 다시 그린다.
 * - 쓰기 연습: 한 획씩 맞춰 쓴다(틀린 획은 받지 않고 3번 틀리면 그 획을 보여 줌).
 * - 겹쳐 쓰기: 흐린 글자 위에 다음 획이 그려지는 것을 보며 따라 쓴다.
 * 바꾸기는 꾹 누르기: 획순 ⇄ 쓰기 연습(0.55초), 쓰기 연습에서 더 오래(1.6초) 누르면 점점 세지는 진동과 함께 겹쳐 쓰기.
 * 겹쳐 쓰기에서 꾹 누르면 쓰기 연습으로 돌아간다. 보기를 바꿔도 쓰던 글씨는 그대로 남는다.
 */
import { useEffect, useRef, useState } from "react";
import type HanziWriterType from "hanzi-writer";
import { vibrate } from "@/lib/haptics";

const CDN = "https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0.1/";
const PER_PAGE = 4;
const GAP = 10;
const MAX_SIZE = 120;

/** 꾹 누르기 시간 (ms) */
const HOLD_SWITCH = 550;
const HOLD_TRACE = 1600;
/** 겹쳐 쓰기로 가는 동안 점점 세지는 진동: [누른 뒤 시간, 길이] */
const RAMP: [number, number][] = [
  [HOLD_SWITCH, 40],
  [850, 55],
  [1100, 75],
  [1350, 100],
];
const TRACE_BUZZ = [160, 60, 160];
/** 겹쳐 쓰기에서 다음 획을 다시 그려 보이는 간격 (ms) */
const TRACE_REPEAT = 2000;

export type StrokeMode = "order" | "practice" | "trace";

/** 획순을 그릴 수 있는 글자(한자)만 */
export function strokeChars(hanzi: string): string[] {
  return [...hanzi].filter((c) => /\p{Script=Han}/u.test(c));
}

async function loadChar(char: string) {
  const local = await fetch(`/strokes/${char.codePointAt(0)!.toString(16)}.json`);
  if (local.ok) return local.json();
  const remote = await fetch(`${CDN}${encodeURIComponent(char)}.json`);
  if (!remote.ok) throw new Error(`no stroke data: ${char}`);
  return remote.json();
}

function cssVar(name: string, fallback: string): string {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || fallback;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const loader = (c: string, onLoad: (d: any) => void, onError: (e?: unknown) => void) => {
  loadChar(c).then(onLoad, onError);
};

/* ---------- 획순 칸 ---------- */

function OrderBox({ char, size, onReady }: { char: string; size: number; onReady: (writer: HanziWriterType | null) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const writer = useRef<HanziWriterType | null>(null);
  const ready = useRef(onReady);
  ready.current = onReady;
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    import("hanzi-writer").then(({ default: HanziWriter }) => {
      if (!alive || !box.current) return;
      box.current.innerHTML = "";
      const w = HanziWriter.create(box.current, char, {
        width: size,
        height: size,
        padding: 6,
        showCharacter: false,
        showOutline: true,
        strokeColor: cssVar("--fg", "#1a1a1a"),
        radicalColor: cssVar("--ok", "#58cc02"),
        outlineColor: cssVar("--line", "#e5e7eb"),
        strokeAnimationSpeed: 1.2,
        delayBetweenStrokes: 180,
        charDataLoader: loader,
        onLoadCharDataError: () => {
          if (!alive) return;
          setFailed(true);
          ready.current(null);
        },
        onLoadCharDataSuccess: () => alive && ready.current(w),
      });
      writer.current = w;
    });
    return () => {
      alive = false;
      writer.current = null;
    };
  }, [char, size]);

  if (failed) return <div className="stroke-box stroke-missing" style={{ width: size, height: size }}>{char}</div>;
  return (
    <button
      type="button"
      className="stroke-box"
      style={{ width: size, height: size }}
      aria-label={`${char} 획순 다시 보기`}
      onClick={() => writer.current?.animateCharacter()}
    >
      <div ref={box} />
    </button>
  );
}

/* ---------- 쓰기 칸 (쓰기 연습 / 겹쳐 쓰기) ---------- */

function WriteBox({
  char,
  size,
  round,
  trace,
  onDone,
}: {
  char: string;
  size: number;
  round: number;
  trace: boolean;
  onDone: (mistakes: number) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const done = useRef(onDone);
  done.current = onDone;
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    let writer: HanziWriterType | null = null;
    let hintTimer: ReturnType<typeof setTimeout> | null = null;
    // 겹쳐 쓰기: 다음에 쓸 획을 그려 보이고, 쓸 때까지 2초마다 다시 그린다
    const showNext = (i: number, delay: number) => {
      if (hintTimer) clearTimeout(hintTimer);
      hintTimer = setTimeout(() => {
        if (!alive || !writer) return;
        writer.highlightStroke(i);
        showNext(i, TRACE_REPEAT);
      }, delay);
    };
    const stopHint = () => {
      if (hintTimer) clearTimeout(hintTimer);
      hintTimer = null;
    };
    import("hanzi-writer").then(({ default: HanziWriter }) => {
      if (!alive || !box.current) return;
      box.current.innerHTML = "";
      writer = HanziWriter.create(box.current, char, {
        width: size,
        height: size,
        padding: 6,
        showCharacter: false,
        showOutline: trace,
        showHintAfterMisses: trace ? 1 : 3,
        highlightOnComplete: true,
        strokeColor: cssVar("--fg", "#1a1a1a"),
        drawingColor: cssVar("--fg", "#1a1a1a"),
        highlightColor: trace ? cssVar("--accent", "#1cb0f6") : cssVar("--ok", "#58cc02"),
        outlineColor: cssVar("--line", "#e5e7eb"),
        strokeHighlightSpeed: trace ? 0.5 : 2, // 겹쳐 쓰기는 획이 그려지는 게 보이도록 천천히
        drawingWidth: Math.max(4, Math.round(size / 18)),
        charDataLoader: loader,
        onLoadCharDataError: () => alive && setFailed(true),
      });
      writer.quiz({
        onCorrectStroke: ({ strokeNum, strokesRemaining }) => {
          if (!trace) return;
          if (strokesRemaining > 0) showNext(strokeNum + 1, 250);
          else stopHint();
        },
        onComplete: ({ totalMistakes }) => {
          stopHint();
          if (alive) done.current(totalMistakes);
        },
      });
      if (trace) showNext(0, 300);
    });
    return () => {
      alive = false;
      if (hintTimer) clearTimeout(hintTimer);
      writer?.cancelQuiz();
    };
  }, [char, size, round, trace]);

  if (failed) return <div className="stroke-box stroke-missing" style={{ width: size, height: size }}>{char}</div>;
  return <div ref={box} className={`practice-box${trace ? " trace" : ""}`} style={{ width: size, height: size }} aria-label={`${char} 쓰기 칸`} />;
}

/* ---------- 꾹 누르기 ---------- */

/**
 * 획순·겹쳐 쓰기에서는 0.55초가 되면 바로 바꾼다.
 * 쓰기 연습에서는 0.55초부터 점점 세게 진동하고, 그 사이에 손을 떼면 획순으로, 1.6초까지 누르면 겹쳐 쓰기로.
 * 손가락이 움직이면(쓰는 중) 취소. 바꾼 뒤의 클릭은 막는다.
 */
function useModePress(mode: StrokeMode, setMode: (m: StrokeMode) => void) {
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const start = useRef<[number, number] | null>(null);
  const armed = useRef(false);
  const fired = useRef(false);
  const clear = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  const cancel = () => {
    clear();
    armed.current = false;
    start.current = null;
  };
  const later = (ms: number, fn: () => void) => timers.current.push(setTimeout(fn, ms));

  return {
    onPointerDown: (e: React.PointerEvent) => {
      cancel();
      fired.current = false;
      start.current = [e.clientX, e.clientY];
      if (mode === "practice") {
        later(HOLD_SWITCH, () => (armed.current = true));
        for (const [at, ms] of RAMP) later(at, () => vibrate(ms));
        later(HOLD_TRACE, () => {
          clear();
          armed.current = false;
          fired.current = true;
          vibrate(TRACE_BUZZ);
          setMode("trace");
        });
      } else {
        later(HOLD_SWITCH, () => {
          clear();
          fired.current = true;
          vibrate(50);
          setMode("practice");
        });
      }
    },
    onPointerMove: (e: React.PointerEvent) => {
      const s = start.current;
      if (s && Math.abs(e.clientX - s[0]) + Math.abs(e.clientY - s[1]) > 12) cancel();
    },
    onPointerUp: () => {
      const toOrder = armed.current && !fired.current;
      cancel();
      if (toOrder) {
        fired.current = true;
        setMode("order");
      }
    },
    onPointerLeave: cancel, // 줄 밖으로 끌고 나가면 바꾸지 않는다
    onPointerCancel: cancel,
    onClickCapture: (e: React.MouseEvent) => {
      if (fired.current) {
        e.stopPropagation();
        e.preventDefault();
        fired.current = false;
      }
    },
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  };
}

/* ---------- 전체 ---------- */

const HINT: Record<StrokeMode, string> = {
  order: "글자를 누르면 다시 그립니다. 꾹 누르면 쓰기 연습으로 바뀝니다.",
  practice: "획순대로 한 획씩 써 보십시오. 꾹 누르면 획순 보기로, 더 오래 누르면 겹쳐 쓰기로 바뀝니다.",
  trace: "파랗게 그려지는 획을 따라 써 보십시오. 꾹 누르면 쓰기 연습으로 돌아갑니다.",
};

export const MODE_TITLE: Record<StrokeMode, string> = { order: "획순", practice: "쓰기 연습", trace: "겹쳐 쓰기" };

export default function StrokeStage({ hanzi, onModeChange }: { hanzi: string; onModeChange?: (m: StrokeMode) => void }) {
  const chars = strokeChars(hanzi);
  const key = chars.join("");
  const wrap = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState<number | null>(null);
  const [mode, setModeState] = useState<StrokeMode>("order");
  const [mounted, setMounted] = useState<Record<StrokeMode, boolean>>({ order: true, practice: false, trace: false });
  const [page, setPage] = useState(0);
  const [rounds, setRounds] = useState({ practice: 0, trace: 0 });
  const [mistakes, setMistakes] = useState<Record<"practice" | "trace", Record<number, number>>>({ practice: {}, trace: {} });
  const writers = useRef<(HanziWriterType | null | undefined)[]>([]);
  const played = useRef(-1);

  function setMode(m: StrokeMode) {
    setModeState(m);
    setMounted((all) => ({ ...all, [m]: true }));
    onModeChange?.(m);
  }
  const press = useModePress(mode, setMode);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    writers.current = chars.map(() => undefined);
    played.current = -1;
    setPage(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const pages = Math.max(1, Math.ceil(chars.length / PER_PAGE));
  const first = page * PER_PAGE;
  const shownCount = Math.min(PER_PAGE, chars.length - first);
  const n = Math.max(1, Math.min(PER_PAGE, chars.length));
  const size = width === null ? 0 : Math.min(MAX_SIZE, Math.floor((width - GAP * (n - 1)) / n));
  const onPage = (i: number) => i >= first && i < first + PER_PAGE;

  /** 지금 쪽의 획순을 앞 글자부터 차례로 한 번 그린다 */
  async function playPage(p: number) {
    for (let i = p * PER_PAGE; i < Math.min(chars.length, (p + 1) * PER_PAGE); i++) {
      const w = writers.current[i];
      if (!w) continue;
      await new Promise<void>((resolve) => w.animateCharacter({ onComplete: () => resolve() }));
    }
  }
  function maybePlay() {
    const idx = [...Array(shownCount)].map((_, k) => first + k);
    if (played.current !== page && idx.every((i) => writers.current[i] !== undefined)) {
      played.current = page;
      playPage(page);
    }
  }
  useEffect(() => {
    if (mode === "order") maybePlay();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, mode]);

  function restart() {
    if (mode === "order") {
      playPage(page);
      return;
    }
    const m = mode;
    setRounds((r) => ({ ...r, [m]: r[m] + 1 }));
    setMistakes((all) => ({ ...all, [m]: {} }));
  }

  if (chars.length === 0) return null;

  const layer = (m: StrokeMode) => (
    <div className="stroke-layer" hidden={mode !== m} style={{ gap: GAP }}>
      {chars.map((c, i) => {
        const result = m === "order" ? undefined : mistakes[m][i];
        return (
          <div key={`${key}-${i}`} className="practice-cell" style={{ width: size, display: onPage(i) ? undefined : "none" }}>
            {m === "order" ? (
              <OrderBox
                char={c}
                size={size}
                onReady={(w) => {
                  writers.current[i] = w;
                  if (mode === "order") maybePlay();
                }}
              />
            ) : (
              <WriteBox
                char={c}
                size={size}
                round={rounds[m]}
                trace={m === "trace"}
                onDone={(k) => setMistakes((all) => ({ ...all, [m]: { ...all[m], [i]: k } }))}
              />
            )}
            <span className={`practice-result${result === undefined ? "" : result === 0 ? " ok" : " some"}`}>
              {result === undefined ? " " : result === 0 ? "완벽" : `틀린 획 ${result}`}
            </span>
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="stroke-stage" ref={wrap}>
      {size > 0 && (
        <div className={`stroke-row mode-${mode}`} {...press}>
          {layer("order")}
          {mounted.practice && layer("practice")}
          {mounted.trace && layer("trace")}
        </div>
      )}
      <p className="muted small stroke-hint">{HINT[mode]}</p>
      {(pages > 1 || mode !== "order") && (
        <div className="practice-bar">
          {pages > 1 ? (
            <div className="practice-pages">
              <button type="button" className="small" disabled={page === 0} onClick={() => setPage(page - 1)} aria-label="앞 글자">
                ‹
              </button>
              <span className="muted small">
                {first + 1}–{first + shownCount} / {chars.length}글자
              </span>
              <button type="button" className="small" disabled={page >= pages - 1} onClick={() => setPage(page + 1)} aria-label="다음 글자">
                ›
              </button>
            </div>
          ) : (
            <span />
          )}
          {mode !== "order" && (
            <button type="button" className="small" onClick={restart}>
              다시 쓰기
            </button>
          )}
        </div>
      )}
    </div>
  );
}
