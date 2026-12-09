"use client";

import { useEffect, useState } from "react";
import { getProfileDb, type PublicProfile } from "@/lib/profile";

/** 여러 사람의 공개 프로필(닉네임·사진)을 한 번에 읽는다. 읽지 못하면 빈 표(글자 아바타로 보인다). */
export function usePublicProfiles(ids: string[]): Map<string, PublicProfile> {
  const [map, setMap] = useState<Map<string, PublicProfile>>(new Map());
  const key = [...new Set(ids.filter(Boolean))].sort().join(",");
  useEffect(() => {
    if (!key) return;
    let alive = true;
    getProfileDb()
      .publicProfiles(key.split(","))
      .then((m) => alive && setMap(m))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [key]);
  return map;
}
