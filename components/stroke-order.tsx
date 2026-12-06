"use client";

/**
 * 단어 카드의 획순·쓰기 (설계문서 19·20절). Hanzi Writer(MIT).
 * 자료는 public/strokes/<유니코드 16진수>.json(HSK 글자), 없으면 jsDelivr의 hanzi-writer-data.
 *
 * 세 가지 보기가 같은 크기의 칸을 쓴다 (12/6 정민: 넘어갈 때마다 크기가 달라 불편).
 * - 획순: 글자마다 한 획씩 그린다. 칸을 누르면 다시 그린다.
 * - 쓰기 연습: 빈 칸에 자유롭게 쓴다. 부수(부분) 하나를 다 쓰면 닮았을 때 그 부분이 정자로 바뀐다. [채점]을 누르면 글자마다 완성도를 퍼센트로 보여 준다(lib/stroke-score).
 * - 겹쳐 쓰기: 흐린 글자 위에 다음 획이 그려지는 것을 보며 자유롭게 따라 쓴다. 채점은 같다.
 * 바꾸기는 꾹 누르기: 획순 ⇄ 쓰기 연습(0.55초), 쓰기 연습에서 더 오래(1.6초) 누르면 점점 세지는 진동과 함께 겹쳐 쓰기.
 * 겹쳐 쓰기에서 꾹 누르면 쓰기 연습으로 돌아간다. 보기를 바꿔도 쓰던 글씨는 그대로 남는다.
 */
import { useEffect, useRef, useState } from "react";
import type HanziWriterType from "hanzi-writer";
import { vibrate } from "@/lib/haptics";
import { scoreCharacter, type Pt } from "@/lib/stroke-score";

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

/** strokes: 획 모양(SVG path), medians: 획 가운데 선, parts: 부분이 끝나는 획 번호(scripts/add-stroke-parts.py, CDN 자료엔 없음) */
type CharData = { strokes: string[]; medians: Pt[][]; parts?: number[] };
const charCache = new Map<string, Promise<CharData>>();
function loadChar(char: string) {
  let p = charCache.get(char);
  if (!p) {
    p = fetchChar(char);
    p.catch(() => charCache.delete(char));
    charCache.set(char, p);
  }
  return p;
}

async function fetchChar(char: string): Promise<CharData> {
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

const PAD = 6;
/** 꾹 눌러 보기를 바꿀 때 찍힌 점은 획으로 치지 않는다 */
const TAP_MOVE = 12;
const TAP_HOLD = 400;
/** 부분 하나를 다 썼을 때 이 점수 이상이면 정자로 바꾼다 (한 손으로 써도 되게 너그럽게) */
const PART_PASS = 40;

/** 부분 [시작, 끝) 목록. 자료에 없으면 글자 전체가 한 부분. */
function partRanges(data: CharData): [number, number][] {
  const ends = data.parts?.length ? data.parts : [data.medians.length];
  return ends.map((end, k) => [k === 0 ? 0 : ends[k - 1], end]);
}

/** 화면 좌표 → 자료 좌표(1024 칸). Hanzi Writer의 Positioner와 같은 계산. */
function toData(size: number, [px, py]: Pt): Pt {
  const scale = (size - 2 * PAD) / 1024;
  const yOffset = 124 * scale + PAD;
  return [(px - PAD) / scale, (size - yOffset - py) / scale];
}

const pathOf = (pts: Pt[]) =>
  pts.length === 1 ? `M${pts[0][0]} ${pts[0][1]}h0.01` : "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L");

/**
 * 자유롭게 쓰는 칸 (12/6 정민: 획마다 맞고 틀림을 따지지 않고, 다 쓴 뒤 완성도만 본다).
 * 12/7 정민: 획마다 멈추지 않고 쭉 쓰되, 부수(부분) 하나의 획 수만큼 쓰면 그 부분을 비교해
 * 닮았으면 정자로 바꿔 보여 준다. 안 닮았으면 쓴 글씨를 그대로 둔다(막지 않음). 채점은 쓴 글씨 그대로.
 * 겹쳐 쓰기는 흐린 글자를 깔고, 지금까지 쓴 획 수 다음 순번의 획을 파랗게 그려 보인다.
 */
function WriteBox({
  char,
  size,
  trace,
  onChange,
}: {
  char: string;
  size: number;
  trace: boolean;
  onChange: (strokes: Pt[][]) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const writer = useRef<HanziWriterType | null>(null);
  const changed = useRef(onChange);
  changed.current = onChange;
  const [strokes, setStrokes] = useState<Pt[][]>([]);
  const [drawing, setDrawing] = useState<Pt[] | null>(null);
  const live = useRef<{ pts: Pt[]; at: number; id: number } | null>(null);
  const width = Math.max(4, Math.round(size / 18));
  const [data, setData] = useState<CharData | null>(null);
  /** 정자로 바뀐 부분 [시작, 끝) */
  const [neat, setNeat] = useState<[number, number][]>([]);

  useEffect(() => {
    let alive = true;
    loadChar(char).then((d) => alive && setData(d), () => {});
    return () => {
      alive = false;
    };
  }, [char]);

  // 부분 하나의 끝 획까지 쓰면 그 부분을 비교한다
  useEffect(() => {
    if (!data) return;
    const n = strokes.length;
    const range = partRanges(data).find(([, end]) => end === n);
    if (!range || neat.some(([a]) => a === range[0])) return;
    const [a, b] = range;
    const mine = strokes.slice(a, b).map((st) => st.map((p) => toData(size, p)));
    if (scoreCharacter(mine, data.medians.slice(a, b)) >= PART_PASS) setNeat((all) => [...all, range]);
  }, [strokes, data, size, neat]);
  const isNeat = (i: number) => neat.some(([a, b]) => i >= a && i < b);
  const scale = (size - 2 * PAD) / 1024;

  // 겹쳐 쓰기: 흐린 글자와 다음 획 그려 보이기
  useEffect(() => {
    if (!trace) return;
    let alive = true;
    import("hanzi-writer").then(({ default: HanziWriter }) => {
      if (!alive || !box.current) return;
      box.current.innerHTML = "";
      writer.current = HanziWriter.create(box.current, char, {
        width: size,
        height: size,
        padding: PAD,
        showCharacter: false,
        showOutline: true,
        highlightColor: cssVar("--accent", "#1cb0f6"),
        outlineColor: cssVar("--line", "#e5e7eb"),
        strokeHighlightSpeed: 0.5,
        charDataLoader: loader,
      });
    });
    return () => {
      alive = false;
      writer.current = null;
    };
  }, [char, size, trace]);

  const next = strokes.length;
  useEffect(() => {
    if (!trace) return;
    let timer: ReturnType<typeof setTimeout>;
    const show = (delay: number) => {
      timer = setTimeout(() => {
        const w = writer.current;
        // 자료 획 수보다 많이 쓰면 더 보이지 않는다(highlightStroke는 없는 번호를 무시)
        if (w) w.highlightStroke(next);
        show(TRACE_REPEAT);
      }, delay);
    };
    show(next === 0 ? 300 : 250);
    return () => clearTimeout(timer);
  }, [trace, next]);

  const point = (e: React.PointerEvent): Pt => {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  const finish = () => {
    const l = live.current;
    live.current = null;
    setDrawing(null);
    if (!l) return;
    const [x0, y0] = l.pts[0];
    const moved = l.pts.some(([x, y]) => Math.abs(x - x0) + Math.abs(y - y0) > TAP_MOVE);
    if (!moved && Date.now() - l.at > TAP_HOLD) return;
    const all = [...strokes, l.pts];
    setStrokes(all);
    changed.current(all.map((st) => st.map((p) => toData(size, p))));
  };

  return (
    <div className={`practice-box${trace ? " trace" : ""}`} style={{ width: size, height: size }} aria-label={`${char} 쓰기 칸`}>
      {trace && <div ref={box} className="practice-guide" />}
      <svg
        className="practice-ink"
        width={size}
        height={size}
        onPointerDown={(e) => {
          if (live.current) return;
          (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
          live.current = { pts: [point(e)], at: Date.now(), id: e.pointerId };
          setDrawing(live.current.pts);
        }}
        onPointerMove={(e) => {
          const l = live.current;
          if (!l || l.id !== e.pointerId) return;
          l.pts = [...l.pts, point(e)];
          setDrawing(l.pts);
        }}
        onPointerUp={finish}
        onPointerCancel={finish}
      >
        {data && neat.length > 0 && (
          <g transform={`translate(${PAD}, ${size - (124 * scale + PAD)}) scale(${scale}, ${-scale})`} className="practice-neat">
            {neat.flatMap(([a, b]) => data.strokes.slice(a, b).map((d, k) => <path key={a + k} d={d} fill="var(--fg)" />))}
          </g>
        )}
        {[...strokes, ...(drawing ? [drawing] : [])].map((st, i) =>
          isNeat(i) ? null : (
            <path key={i} d={pathOf(st)} fill="none" stroke="var(--fg)" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
          ),
        )}
      </svg>
    </div>
  );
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
  practice: "자유롭게 써 보고 [채점]을 누르십시오. 부수 하나를 다 쓰면 정자로 바뀝니다. 꾹 누르면 획순 보기로, 더 오래 누르면 겹쳐 쓰기로 바뀝니다.",
  trace: "파랗게 그려지는 획을 따라 쓰고 [채점]을 누르십시오. 부수 하나를 다 쓰면 정자로 바뀝니다. 꾹 누르면 쓰기 연습으로 돌아갑니다.",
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
  type WriteMode = "practice" | "trace";
  const ink = useRef<Record<WriteMode, Record<number, Pt[][]>>>({ practice: {}, trace: {} });
  const [scores, setScores] = useState<Record<WriteMode, Record<number, number | null> | null>>({ practice: null, trace: null });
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
    ink.current[m] = {};
    setRounds((r) => ({ ...r, [m]: r[m] + 1 }));
    setScores((all) => ({ ...all, [m]: null }));
  }

  /** 다 쓴 뒤 글자마다 완성도. 자료를 못 읽은 글자는 null. */
  async function grade() {
    if (mode === "order") return;
    const m = mode;
    const result: Record<number, number | null> = {};
    await Promise.all(
      chars.map(async (c, i) => {
        try {
          const { medians } = await loadChar(c);
          result[i] = scoreCharacter(ink.current[m][i] ?? [], medians);
        } catch {
          result[i] = null;
        }
      }),
    );
    setScores((all) => ({ ...all, [m]: result }));
  }

  if (chars.length === 0) return null;

  const layer = (m: StrokeMode) => (
    <div className="stroke-layer" hidden={mode !== m} style={{ gap: GAP }}>
      {chars.map((c, i) => {
        const score = m === "order" ? undefined : scores[m]?.[i];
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
                key={rounds[m]}
                char={c}
                size={size}
                trace={m === "trace"}
                onChange={(st) => {
                  ink.current[m][i] = st;
                  // 채점 뒤 다시 쓰면 그 글자 점수는 지운다
                  setScores((all) => (all[m]?.[i] === undefined ? all : { ...all, [m]: { ...all[m], [i]: undefined } }));
                }}
              />
            )}
            {m !== "order" && <span className="practice-result">{score === undefined ? " " : score === null ? "–" : `${score}%`}</span>}
          </div>
        );
      })}
    </div>
  );

  const shownScores = mode === "order" ? null : scores[mode];
  const graded = shownScores ? Object.values(shownScores).filter((v): v is number => typeof v === "number") : [];
  const average = graded.length === chars.length && graded.length > 0 ? Math.round(graded.reduce((a, b) => a + b, 0) / graded.length) : null;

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
            <div className="practice-actions">
              {average !== null && chars.length > 1 && <span className="small">평균 {average}%</span>}
              <button type="button" className="small" onClick={restart}>
                다시 쓰기
              </button>
              <button type="button" className="small primary-sm" onClick={grade}>
                채점
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
