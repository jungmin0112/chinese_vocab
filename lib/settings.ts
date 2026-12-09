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
  /** 발음 읽기 속도 (화면에 보이는 배율 0.5~2.0, 1.0이 기본. 실제 음성 속도는 speechRateOf로 바꾼다, 19절) */
  speechSpeed: number;
  /** 예문 빈칸으로 낼 비율 % (뜻·병음 → 간화자 카드가 초기 단계일 때, 20절) */
  exampleRatio: number;
  /** 간화자를 손으로 써서 답할 비율 % (뜻·병음 → 간화자, 4글자 이하, 20절) */
  writeRatio: number;
  /** 직접 쓰기로 낼 글자 하나의 최대 획수. WRITE_STROKES.max면 제한 없음 (12/6 정민: 획수 많은 글자는 서술형에 잘 안 나옴) */
  writeMaxStrokes: number;
  /** 퀴즈 직접 쓰기: 정답 글자와 모양 유사도가 이 % 이상이면 정답 (12/7 정민: 퀴즈와 쓰기 연습 기준을 따로) */
  quizWritePass: number;
  /** 단어 카드 쓰기 연습: 부수(부분) 하나가 이 % 이상 닮으면 정자로 바꾼다 */
  practicePartPass: number;
  /** 퀴즈 채점 뒤 평가 버튼 판을 내려 숨김 (12/9 정민: 손잡이를 내려 숨기면 다음 문제에서도 숨긴 채로) */
  quizDockHidden: boolean;
  /** 평가 판을 숨겼을 때 맞힌 문제에 자동으로 매길 평가. 틀린 문제는 늘 Again (12/9 정민: 기본 Good) */
  autoRating: AutoRating;
  /** 아래 탭 순서: 홈(가운데)을 뺀 4개를 왼쪽부터. 끌어서 바꾼다 (12/9 정민: 기본은 퀴즈·오답노트 오른쪽) */
  tabOrder: TabId[];
}

export type TabId = "quiz" | "notes" | "words" | "social";
export const TAB_IDS: TabId[] = ["quiz", "notes", "words", "social"];
export const DEFAULT_TAB_ORDER: TabId[] = ["words", "social", "quiz", "notes"];

/** 저장된 탭 순서를 고친다: 4개가 한 번씩 다 있어야 하고, 아니면 기본 순서 */
export function cleanTabOrder(v: unknown): TabId[] {
  if (!Array.isArray(v) || v.length !== TAB_IDS.length) return DEFAULT_TAB_ORDER;
  return TAB_IDS.every((id) => v.includes(id)) ? (v as TabId[]) : DEFAULT_TAB_ORDER;
}

export type AutoRating = "hard" | "good" | "easy";
export const AUTO_RATINGS: AutoRating[] = ["hard", "good", "easy"];

/** 손글씨 기준 % 슬라이더 범위 */
export const WRITE_PASS = { min: 20, max: 90, step: 5 };
export const DEFAULT_QUIZ_WRITE_PASS = 60;
export const DEFAULT_PRACTICE_PART_PASS = 40;

export type Theme = "light" | "dark" | "system";
export const THEMES: Theme[] = ["light", "dark", "system"];

/**
 * 읽기 속도 (12/6 정민: 너무 빨라 설정에서 조절, 표시는 0.5~2배로).
 * 화면 배율 0.5~1.0~2.0을 실제 음성 속도 0.4~0.7~1.2로 바꾼다 (1.0배 = 전에 고른 기본 0.7).
 */
export const SPEECH_SPEED = { min: 0.5, max: 2, step: 0.1, default: 1 };
export function speechRateOf(speed: number): number {
  const s = clampNumber(speed, SPEECH_SPEED.min, SPEECH_SPEED.max, SPEECH_SPEED.default);
  return s <= 1 ? 0.4 + (s - 0.5) * 0.6 : 0.7 + (s - 1) * 0.5;
}

/** 전에 저장한 실제 속도 speechRate(0.4~1.2, PR #32)를 화면 배율로 되돌린다. 없으면 undefined */
function legacySpeed(rate: unknown): number | undefined {
  if (typeof rate !== "number" || !Number.isFinite(rate)) return undefined;
  return rate <= 0.7 ? 0.5 + (rate - 0.4) / 0.6 : 1 + (rate - 0.7) / 0.5;
}

/** 예문 빈칸·직접 쓰기 비율 (%) */
export const RATIO = { min: 0, max: 100, step: 10 };
export const DEFAULT_EXAMPLE_RATIO = 40; // 12/6 정민: 너무 자주 나오지 않게 40%
export const DEFAULT_WRITE_RATIO = 30;
/** 직접 쓰기 획수 제한. max(21)는 "제한 없음" (표의 글자는 1~23획, 21획 이상은 8자뿐) */
export const WRITE_STROKES = { min: 5, max: 21, step: 1 };
/** 설정값을 퀴즈에 넘길 최대 획수로. 제한 없음이면 Infinity */
export function strokeLimitOf(v: number): number {
  return v >= WRITE_STROKES.max ? Infinity : v;
}

function clampNumber(v: unknown, min: number, max: number, fallback: number, step = 0.1): number {
  const n = typeof v === "number" && Number.isFinite(v) ? v : fallback;
  const c = Math.min(max, Math.max(min, n));
  return Number((Math.round(c / step) * step).toFixed(3));
}

export const DEFAULT_SETTINGS: Settings = {
  noteSensitivity: DEFAULT_SENSITIVITY,
  noteDirections: [...DIRECTIONS],
  homeSlots: { from: null, to: null },
  theme: "light",
  haptics: true,
  fakeChoices: true,
  speechSpeed: SPEECH_SPEED.default,
  exampleRatio: DEFAULT_EXAMPLE_RATIO,
  writeRatio: DEFAULT_WRITE_RATIO,
  writeMaxStrokes: WRITE_STROKES.max,
  quizWritePass: DEFAULT_QUIZ_WRITE_PASS,
  practicePartPass: DEFAULT_PRACTICE_PART_PASS,
  quizDockHidden: false,
  autoRating: "good",
  tabOrder: DEFAULT_TAB_ORDER,
};

const SIDES: Side[] = ["hanzi", "pinyin", "meaning"];
const side = (v: unknown): Side | null => (SIDES.includes(v as Side) ? (v as Side) : null);

const KEY = "settings";
export const SETTINGS_EVENT = "settings-change";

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
      speechSpeed: clampNumber(s.speechSpeed ?? legacySpeed(s.speechRate), SPEECH_SPEED.min, SPEECH_SPEED.max, SPEECH_SPEED.default),
      exampleRatio: clampNumber(s.exampleRatio, RATIO.min, RATIO.max, DEFAULT_EXAMPLE_RATIO, RATIO.step),
      writeRatio: clampNumber(s.writeRatio, RATIO.min, RATIO.max, DEFAULT_WRITE_RATIO, RATIO.step),
      writeMaxStrokes: clampNumber(s.writeMaxStrokes, WRITE_STROKES.min, WRITE_STROKES.max, WRITE_STROKES.max, WRITE_STROKES.step),
      quizWritePass: clampNumber(s.quizWritePass, WRITE_PASS.min, WRITE_PASS.max, DEFAULT_QUIZ_WRITE_PASS, WRITE_PASS.step),
      practicePartPass: clampNumber(s.practicePartPass, WRITE_PASS.min, WRITE_PASS.max, DEFAULT_PRACTICE_PART_PASS, WRITE_PASS.step),
      quizDockHidden: typeof s.quizDockHidden === "boolean" ? s.quizDockHidden : DEFAULT_SETTINGS.quizDockHidden,
      autoRating: AUTO_RATINGS.includes(s.autoRating) ? s.autoRating : DEFAULT_SETTINGS.autoRating,
      tabOrder: cleanTabOrder(s.tabOrder),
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
  // 같은 화면의 다른 부분(아래 탭 등)도 바로 바뀌도록 새 값을 함께 알린다. 저장에 실패해도 이번 실행에서는 맞춘다
  if (typeof window !== "undefined") queueMicrotask(() => window.dispatchEvent(new CustomEvent<Settings>(SETTINGS_EVENT, { detail: settings })));
}
