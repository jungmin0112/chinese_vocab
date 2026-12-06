"use client";

/**
 * 획순 (설계문서 19절). Hanzi Writer(MIT)로 글자마다 한 획씩 그린다. 칸을 누르면 다시 그린다.
 * 자료는 public/strokes/<유니코드 16진수>.json(HSK 글자), 없으면 jsDelivr의 hanzi-writer-data.
 * 획순 칸을 꾹 누르면 쓰기 연습(StrokePractice, 20절)으로 바뀐다.
 */
import { useEffect, useRef, useState } from "react";
import type HanziWriterType from "hanzi-writer";

const CDN = "https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0.1/";
const SIZE = 96;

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

function StrokeBox({ char, onReady }: { char: string; onReady: (writer: HanziWriterType | null) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const writer = useRef<HanziWriterType | null>(null);
  const ready = useRef(onReady);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    import("hanzi-writer").then(({ default: HanziWriter }) => {
      if (!alive || !box.current) return;
      box.current.innerHTML = "";
      const w = HanziWriter.create(box.current, char, {
        width: SIZE,
        height: SIZE,
        padding: 6,
        showCharacter: false,
        showOutline: true,
        strokeColor: cssVar("--fg", "#1a1a1a"),
        radicalColor: cssVar("--ok", "#58cc02"),
        outlineColor: cssVar("--line", "#e5e7eb"),
        strokeAnimationSpeed: 1.2,
        delayBetweenStrokes: 180,
        charDataLoader: (c, onLoad, onError) => {
          loadChar(c).then(onLoad, onError);
        },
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
  }, [char]);

  if (failed) return <div className="stroke-box stroke-missing">{char}</div>;
  return (
    <button type="button" className="stroke-box" aria-label={`${char} 획순 다시 보기`} onClick={() => writer.current?.animateCharacter()}>
      <div ref={box} />
    </button>
  );
}

/** 글자마다 칸을 두고, 모두 불러오면 앞 글자부터 차례로 한 번 그린다. */
/** 꾹 누르기 (0.55초). 손가락이 움직이면 취소. 꾹 누른 뒤의 클릭은 막는다. */
function useLongPress(onLongPress?: () => void) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const start = useRef<[number, number] | null>(null);
  const fired = useRef(false);
  const cancel = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  if (!onLongPress) return {};
  return {
    onPointerDown: (e: React.PointerEvent) => {
      fired.current = false;
      start.current = [e.clientX, e.clientY];
      cancel();
      timer.current = setTimeout(() => {
        fired.current = true;
        navigator.vibrate?.(30);
        onLongPress();
      }, 550);
    },
    onPointerMove: (e: React.PointerEvent) => {
      const s = start.current;
      if (s && Math.abs(e.clientX - s[0]) + Math.abs(e.clientY - s[1]) > 12) cancel();
    },
    onPointerUp: cancel,
    onPointerLeave: cancel,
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

export default function StrokeOrder({ hanzi, onLongPress }: { hanzi: string; onLongPress?: () => void }) {
  const press = useLongPress(onLongPress);
  const chars = strokeChars(hanzi);
  const key = chars.join("");
  const writers = useRef<(HanziWriterType | null | undefined)[]>([]);
  const played = useRef(false);

  useEffect(() => {
    writers.current = chars.map(() => undefined);
    played.current = false;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  async function playAll() {
    for (const w of writers.current) {
      if (!w) continue;
      await new Promise<void>((resolve) => w.animateCharacter({ onComplete: () => resolve() }));
    }
  }

  function ready(i: number, w: HanziWriterType | null) {
    writers.current[i] = w;
    if (!played.current && writers.current.length === chars.length && writers.current.every((x) => x !== undefined)) {
      played.current = true;
      playAll();
    }
  }

  if (chars.length === 0) return null;
  return (
    <div className="stroke-row" {...press}>
      {chars.map((c, i) => (
        <StrokeBox key={`${key}-${i}`} char={c} onReady={(w) => ready(i, w)} />
      ))}
    </div>
  );
}

/* ===== 쓰기 연습 (20절, 정민 12/6: 단어 카드에서 획순을 꾹 누르면, 한 획씩 맞춰 쓰기) ===== */

const PRACTICE_PER_PAGE = 4;
const PRACTICE_GAP = 10;
const PRACTICE_MAX = 150;

function PracticeBox({ char, size, round, onDone }: { char: string; size: number; round: number; onDone: (mistakes: number) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const done = useRef(onDone);
  done.current = onDone;
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    let writer: HanziWriterType | null = null;
    import("hanzi-writer").then(({ default: HanziWriter }) => {
      if (!alive || !box.current) return;
      box.current.innerHTML = "";
      writer = HanziWriter.create(box.current, char, {
        width: size,
        height: size,
        padding: 6,
        showCharacter: false,
        showOutline: false,
        showHintAfterMisses: 3,
        highlightOnComplete: true,
        strokeColor: cssVar("--fg", "#1a1a1a"),
        drawingColor: cssVar("--fg", "#1a1a1a"),
        highlightColor: cssVar("--ok", "#58cc02"),
        outlineColor: cssVar("--line", "#e5e7eb"),
        drawingWidth: Math.max(4, Math.round(size / 18)),
        charDataLoader: (c, onLoad, onError) => {
          loadChar(c).then(onLoad, onError);
        },
        onLoadCharDataError: () => alive && setFailed(true),
      });
      writer.quiz({ onComplete: ({ totalMistakes }) => alive && done.current(totalMistakes) });
    });
    return () => {
      alive = false;
      writer?.cancelQuiz();
    };
  }, [char, size, round]);

  if (failed) return <div className="stroke-box stroke-missing" style={{ width: size, height: size }}>{char}</div>;
  return <div ref={box} className="practice-box" style={{ width: size, height: size }} aria-label={`${char} 쓰기 칸`} />;
}

/** 한 획씩 맞춰 쓰기. 틀린 획은 받아 주지 않고, 같은 획을 3번 틀리면 그 획을 보여 준다. 4글자씩 나눠 쓴다. */
export function StrokePractice({ hanzi }: { hanzi: string }) {
  const chars = strokeChars(hanzi);
  const wrap = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(320);
  const [page, setPage] = useState(0);
  const [round, setRound] = useState(0);
  const [mistakes, setMistakes] = useState<Record<number, number>>({});
  const pages = Math.max(1, Math.ceil(chars.length / PRACTICE_PER_PAGE));
  const shown = chars.slice(page * PRACTICE_PER_PAGE, (page + 1) * PRACTICE_PER_PAGE);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  const n = Math.max(1, shown.length);
  const size = Math.min(PRACTICE_MAX, Math.floor((width - PRACTICE_GAP * (n - 1)) / n));
  const doneCount = shown.filter((_, i) => mistakes[page * PRACTICE_PER_PAGE + i] !== undefined).length;

  function go(p: number) {
    setPage(p);
    setMistakes({});
    setRound((r) => r + 1);
  }

  return (
    <div className="practice" ref={wrap}>
      <div className="practice-row" style={{ gap: PRACTICE_GAP }}>
        {shown.map((c, i) => {
          const idx = page * PRACTICE_PER_PAGE + i;
          const m = mistakes[idx];
          return (
            <div key={`${round}-${idx}`} className="practice-cell" style={{ width: size }}>
              <PracticeBox char={c} size={size} round={round} onDone={(k) => setMistakes((all) => ({ ...all, [idx]: k }))} />
              <span className={`practice-result${m === undefined ? "" : m === 0 ? " ok" : " some"}`}>
                {m === undefined ? " " : m === 0 ? "완벽" : `틀린 획 ${m}`}
              </span>
            </div>
          );
        })}
      </div>
      <div className="practice-bar">
        {pages > 1 ? (
          <div className="practice-pages">
            <button type="button" className="small" disabled={page === 0} onClick={() => go(page - 1)} aria-label="앞 글자">
              ‹
            </button>
            <span className="muted small">
              {page * PRACTICE_PER_PAGE + 1}–{page * PRACTICE_PER_PAGE + shown.length} / {chars.length}글자
            </span>
            <button type="button" className="small" disabled={page >= pages - 1} onClick={() => go(page + 1)} aria-label="다음 글자">
              ›
            </button>
          </div>
        ) : (
          <span className="muted small">{doneCount === shown.length ? "다 썼습니다." : "획순대로 한 획씩 써 보십시오."}</span>
        )}
        <button type="button" className="small" onClick={() => go(page)}>
          다시 쓰기
        </button>
      </div>
    </div>
  );
}
