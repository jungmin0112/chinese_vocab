/**
 * 설정 (설계문서 17절). 이 기기의 localStorage `settings`에 JSON 하나로 둔다. 못 쓰면 기본값.
 */
import { DIRECTIONS, type Direction, type Side } from "./types";
import { DEFAULT_SENSITIVITY, type NoteSensitivity } from "./wrong-note";

export interface Settings {
  noteSensitivity: NoteSensitivity;
  /** 오답노트 표에 칸을 보여 줄 방향 */
  noteDirections: Direction[];
  /** 홈 [기본 퀴즈]·[신규 단어 퀴즈]의 방향 칸. 빈칸은 랜덤 (둘 다 비면 6방향 섞기) */
  homeSlots: { from: Side | null; to: Side | null };
  /** 화면 모드. system은 기기(갤럭시) 설정을 따른다 */
  theme: Theme;
  /** 정답·오답 진동 */
  haptics: boolean;
  /** 단어장에 없는 가짜 보기 (병음 성조 바꾸기, 비슷한 한자로 바꾸기, 18절) */
  fakeChoices: boolean;
  /** 발음 듣기 읽기 속도 (1이 기기 기본 속도, 19절) */
  speechRate: number;
}

export type Theme = "light" | "dark" | "system";
export const THEMES: Theme[] = ["light", "dark", "system"];

/** 읽기 속도 범위 (12/6 정민: 너무 빨라 설정에서 조절) */
export const SPEECH_RATE = { min: 0.4, max: 1.2, step: 0.1, default: 0.7 };
export function clampRate(v: unknown): number {
  const n = typeof v === "number" && Number.isFinite(v) ? v : SPEECH_RATE.default;
  return Math.round(Math.min(SPEECH_RATE.max, Math.max(SPEECH_RATE.min, n)) * 10) / 10;
}

export const DEFAULT_SETTINGS: Settings = {
  noteSensitivity: DEFAULT_SENSITIVITY,
  noteDirections: [...DIRECTIONS],
  homeSlots: { from: null, to: null },
  theme: "light",
  haptics: true,
  fakeChoices: true,
  speechRate: SPEECH_RATE.default,
};

const SIDES: Side[] = ["hanzi", "pinyin", "meaning"];
const side = (v: unknown): Side | null => (SIDES.includes(v as Side) ? (v as Side) : null);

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
      homeSlots: (() => {
        const from = side(s.homeSlots?.from);
        const to = side(s.homeSlots?.to);
        return from && from === to ? { from: null, to: null } : { from, to };
      })(),
      theme: THEMES.includes(s.theme) ? s.theme : DEFAULT_SETTINGS.theme,
      haptics: typeof s.haptics === "boolean" ? s.haptics : DEFAULT_SETTINGS.haptics,
      fakeChoices: typeof s.fakeChoices === "boolean" ? s.fakeChoices : DEFAULT_SETTINGS.fakeChoices,
      speechRate: clampRate(s.speechRate),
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
