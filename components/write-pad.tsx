"use client";

/**
 * 손글씨 칸 (설계문서 20절). 손가락이나 펜으로 쓰면 획을 모아 둔다. 인식은 부모가 한다.
 */
import { useEffect, useRef } from "react";
import type { Stroke } from "@/lib/handwriting";
import { eraserRadius, hitStrokes, type PenTool } from "@/lib/erase";

export default function WritePad({
  size,
  strokes,
  disabled,
  onChange,
  label,
  tool = "pen",
}: {
  size: number;
  strokes: Stroke[];
  disabled?: boolean;
  onChange: (strokes: Stroke[]) => void;
  label: string;
  /** 연필이면 쓰고, 지우개면 닿은 획을 지운다 */
  tool?: PenTool;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawing = useRef<Stroke | null>(null);
  const erasing = useRef(false);
  const latest = useRef(strokes);
  latest.current = strokes;

  // 획을 다시 그린다 (지우기·크기 변경·다크모드 대응)
  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const dpr = window.devicePixelRatio || 1;
    c.width = size * dpr;
    c.height = size * dpr;
    const ctx = c.getContext("2d")!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);
    ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue("--fg").trim() || "#1a1a1a";
    ctx.lineWidth = Math.max(4, size / 22);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const s of strokes) {
      ctx.beginPath();
      s.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      if (s.length === 1) ctx.lineTo(s[0][0] + 0.1, s[0][1]);
      ctx.stroke();
    }
  }, [strokes, size]);

  function point(e: React.PointerEvent): [number, number] {
    const r = canvas.current!.getBoundingClientRect();
    return [Math.round(e.clientX - r.left), Math.round(e.clientY - r.top)];
  }

  function down(e: React.PointerEvent) {
    if (disabled) return;
    e.preventDefault();
    canvas.current!.setPointerCapture(e.pointerId);
    if (tool === "eraser") {
      erasing.current = true;
      erase(point(e));
      return;
    }
    drawing.current = [point(e)];
  }

  function erase(p: [number, number]) {
    const hits = hitStrokes(latest.current, p, eraserRadius(size));
    if (hits.length) {
      const left = latest.current.filter((_, i) => !hits.includes(i));
      latest.current = left;
      onChange(left);
    }
  }

  function move(e: React.PointerEvent) {
    if (erasing.current) {
      erase(point(e));
      return;
    }
    const s = drawing.current;
    if (!s) return;
    const p = point(e);
    const last = s[s.length - 1];
    if (Math.abs(p[0] - last[0]) + Math.abs(p[1] - last[1]) < 2) return;
    s.push(p);
    // 쓰는 중인 획은 바로 그린다
    const ctx = canvas.current!.getContext("2d")!;
    ctx.beginPath();
    ctx.moveTo(last[0], last[1]);
    ctx.lineTo(p[0], p[1]);
    ctx.stroke();
  }

  function up() {
    erasing.current = false;
    const s = drawing.current;
    drawing.current = null;
    if (s) onChange([...latest.current, s]);
  }

  return (
    <canvas
      ref={canvas}
      className={`write-pad${disabled ? " disabled" : ""}${tool === "eraser" ? " erasing" : ""}`}
      style={{ width: size, height: size }}
      aria-label={label}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
    />
  );
}
