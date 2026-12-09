"use client";

import { useEffect, useState } from "react";
import { DEFAULT_SETTINGS, loadSettings, saveSettings, SETTINGS_EVENT, type Settings } from "@/lib/settings";
import { applyTheme } from "@/lib/theme";

/** 설정을 읽고, 바꾸면 바로 이 기기에 저장한다. */
export function useSettings(): [Settings, (patch: Partial<Settings>) => void] {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  useEffect(() => {
    setSettings(loadSettings());
    const sync = (e: Event) => setSettings((e as CustomEvent<Settings>).detail ?? loadSettings());
    window.addEventListener(SETTINGS_EVENT, sync);
    return () => window.removeEventListener(SETTINGS_EVENT, sync);
  }, []);
  return [
    settings,
    (patch) => {
      setSettings((prev) => {
        const next = { ...prev, ...patch };
        saveSettings(next);
        if (patch.theme) applyTheme(next.theme);
        return next;
      });
    },
  ];
}
