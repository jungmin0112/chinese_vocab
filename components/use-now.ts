"use client";

import { useEffect, useState } from "react";

/** 쿨 표시가 시간이 지나며 바뀌도록 30초마다 새 시각을 준다. */
export function useNow(intervalMs = 30_000): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}
