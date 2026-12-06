"use client";

/**
 * 획순 (설계문서 19절). Hanzi Writer(MIT)로 글자마다 한 획씩 그린다. 칸을 누르면 다시 그린다.
 * 자료는 public/strokes/<유니코드 16진수>.json(HSK 글자), 없으면 jsDelivr의 hanzi-writer-data.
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
export default function StrokeOrder({ hanzi }: { hanzi: string }) {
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
    <div className="stroke-row">
      {chars.map((c, i) => (
        <StrokeBox key={`${key}-${i}`} char={c} onReady={(w) => ready(i, w)} />
      ))}
    </div>
  );
}
