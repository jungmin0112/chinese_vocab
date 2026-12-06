/**
 * 설정 (설계문서 17절). 이 기기의 localStorage `settings`에 JSON 하나로 둔다. 못 쓰면 기본값.
 */
import { DIRECTIONS, type Direction } from "./types";
import { DEFAULT_SENSITIVITY, type NoteSensitivity } from "./wrong-note";

export interface Settings {
  noteSensitivity: NoteSensitivity;
  /** 오답노트 표에 칸을 보여 줄 방향 */
  noteDirections: Direction[];
}

export const DEFAULT_SETTINGS: Settings = {
  noteSensitivity: DEFAULT_SENSITIVITY,
  noteDirections: [...DIRECTIONS],
};

const KEY = "settings";

interface Store {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function defaultStore(): Store | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

/** 저장된 설정. 빠지거나 잘못된 값은 기본값으로 채운다. */
export function loadSettings(store = defaultStore()): Settings {
  try {
    const raw = store?.getItem(KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const s = JSON.parse(raw) ?? {};
    const sens = s.noteSensitivity ?? {};
    return {
      noteSensitivity: {
        again: typeof sens.again === "boolean" ? sens.again : DEFAULT_SENSITIVITY.again,
        hard: typeof sens.hard === "boolean" ? sens.hard : DEFAULT_SENSITIVITY.hard,
      },
      noteDirections: Array.isArray(s.noteDirections)
        ? DIRECTIONS.filter((d) => s.noteDirections.includes(d))
        : DEFAULT_SETTINGS.noteDirections,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: Settings, store = defaultStore()): void {
  try {
    store?.setItem(KEY, JSON.stringify(settings));
  } catch {
    // 무시
  }
}
