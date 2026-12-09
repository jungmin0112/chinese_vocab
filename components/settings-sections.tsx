"use client";

/**
 * 설정 상세 화면들 (설계문서 17절). 설정 첫 화면의 줄을 누르면 /settings/<id>로 넘어가 여기 있는 위젯만 보여 준다.
 * 12/6 정민: 묶음은 홈 화면 · 퀴즈 · 단어 관리 셋, 상세 설정은 묶음 아래 여러 줄 버튼으로.
 */
import { useEffect, useState } from "react";
import DirectionSlots from "@/components/direction-slots";
import DirectionToggles, { useTableDirections } from "@/components/table-view-picker";
import { useSettings } from "@/components/use-settings";
import { directionsOfSlots } from "@/lib/session-store";
import { AUTO_RATINGS, RATIO, SPEECH_SPEED, THEMES, WRITE_PASS, WRITE_STROKES, type Settings, type Theme } from "@/lib/settings";
import { canVibrate, HAPTIC } from "@/lib/haptics";
import { speakChinese } from "@/lib/speech";
import { DIRECTION_LABELS } from "@/lib/quiz";
import { APP_VERSION, CREDITS, REPO_URL } from "@/lib/app-info";
import { PracticeWriteTry, QuizWriteTry } from "@/components/write-try";
import { HOME_BAR_LABELS, HOME_STAT_INFO, HOME_STAT_MAX, HOME_STATS, toggleHomeStat } from "@/lib/home-widget";

export type SectionId = "theme" | "home-quiz" | "home-widget" | "choices" | "formats" | "rating" | "write-sens" | "note-sens" | "haptics" | "word-table" | "note-table" | "speech" | "about";

const THEME_NAME: Record<Theme, string> = { light: "라이트", dark: "다크", system: "기기 설정 따르기" };
const strokeText = (v: number) => (v >= WRITE_STROKES.max ? "제한 없음" : `${v}획 이하`);

/** 첫 화면 줄 아이콘 (색 동그라미 안 흰 그림) */
/** 아이콘 색은 앱 색 두 가지만: 홈 화면·단어 관리는 초록, 퀴즈는 파랑. */
const GREEN = "#58cc02";
const BLUE = "#1cb0f6";
const GRAY = "#8e8e93";

const ICONS: Record<SectionId, { color: string; path: React.ReactNode }> = {
  theme: { color: GREEN, path: <><circle cx="12" cy="12" r="4" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4" /></> },
  "home-quiz": { color: GREEN, path: <path d="M4 11 12 4l8 7M6 10v9h12v-9" /> },
  "home-widget": { color: GREEN, path: <><rect x="4" y="5" width="16" height="14" rx="3" /><path d="M8 10h8M8 14h3M13 14h3" /></> },
  choices: { color: BLUE, path: <><rect x="4" y="5" width="16" height="4" rx="1.5" /><rect x="4" y="15" width="16" height="4" rx="1.5" /></> },
  formats: { color: BLUE, path: <path d="M5 19l1-4L16 5l3 3L9 18l-4 1zM14 7l3 3" /> },
  rating: { color: BLUE, path: <><path d="M4 7h16M4 12h16" /><path d="M8 16l4 4 4-4" /></> },
  "write-sens": { color: BLUE, path: <path d="M4 18c3-6 5-9 7-9s1 6 3 6 3-4 6-6M4 21h16" /> },
  "note-sens": { color: BLUE, path: <><rect x="6" y="3" width="12" height="18" rx="2" /><path d="M9.5 9.5l5 5M14.5 9.5l-5 5" /></> },
  haptics: { color: BLUE, path: <><rect x="8" y="4" width="8" height="16" rx="2" /><path d="M4 9v6M20 9v6" /></> },
  "word-table": { color: GREEN, path: <><rect x="4" y="5" width="16" height="14" rx="2" /><path d="M4 10h16M10 10v9" /></> },
  "note-table": { color: GREEN, path: <><rect x="4" y="5" width="16" height="14" rx="2" /><path d="M4 10h16M13 13l4 4M17 13l-4 4" /></> },
  about: { color: GRAY, path: <><circle cx="12" cy="12" r="8" /><path d="M12 11v5M12 8h.01" /></> },
  speech: { color: GREEN, path: <path d="M4 10v4h4l5 4V6L8 10H4zM16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11" /> },
};

export function SectionIcon({ id }: { id: SectionId }) {
  const { color, path } = ICONS[id];
  return (
    <span className="set-icon" style={{ background: color }} aria-hidden="true">
      <svg viewBox="0 0 24 24">{path}</svg>
    </span>
  );
}

export const GROUPS: { title: string; ids: SectionId[] }[] = [
  { title: "홈 화면", ids: ["theme", "home-quiz", "home-widget"] },
  { title: "퀴즈", ids: ["choices", "formats", "rating", "write-sens", "note-sens", "haptics"] },
  { title: "단어 관리", ids: ["word-table", "note-table", "speech"] },
];

const RATING_NAME = { hard: "Hard", good: "Good", easy: "Easy" } as const;

const dirList = (ds: readonly string[], all: number) =>
  ds.length === all ? "6방향 모두" : ds.length === 0 ? "고른 방향 없음" : `${ds.length}방향`;

export const SECTIONS: Record<SectionId, { title: string; summary: (s: Settings, tableDirs: string[]) => string; Body: () => React.ReactNode }> = {
  theme: { title: "화면 모드", summary: (s) => THEME_NAME[s.theme], Body: ThemeBody },
  "home-quiz": {
    title: "홈 퀴즈 방향",
    summary: (s) => {
      const ds = directionsOfSlots(s.homeSlots);
      return ds.length === 1 ? DIRECTION_LABELS[ds[0]] : `${ds.length}방향 섞기`;
    },
    Body: HomeQuizBody,
  },
  "home-widget": {
    title: "오늘의 학습 카드",
    summary: (s) =>
      [s.homeBar === "off" ? "막대 끔" : HOME_BAR_LABELS[s.homeBar], ...s.homeStats.map((x) => HOME_STAT_INFO[x].label)].join(" · "),
    Body: HomeWidgetBody,
  },
  choices: { title: "보기", summary: (s) => `가짜 보기 ${s.fakeChoices ? "켬" : "끔"}`, Body: ChoicesBody },
  formats: {
    title: "출제 관리",
    summary: (s) => `예문 빈칸 ${s.exampleRatio}% · 직접 쓰기 ${s.writeRatio}% · ${strokeText(s.writeMaxStrokes)}`,
    Body: FormatsBody,
  },
  rating: {
    title: "평가 버튼",
    summary: (s) => (s.quizDockHidden ? `숨김 · 맞히면 ${RATING_NAME[s.autoRating]}, 틀리면 Again` : "보임"),
    Body: RatingBody,
  },
  "note-sens": {
    title: "오답노트 민감도",
    summary: (s) => {
      const on = [s.noteSensitivity.again && "Again", s.noteSensitivity.hard && "Hard"].filter(Boolean);
      return on.length ? `${on.join("·")}도 오답으로` : "틀린 답·넘기기만";
    },
    Body: NoteSensBody,
  },
  "write-sens": { title: "손글씨 채점 기준", summary: (s) => `퀴즈 ${s.quizWritePass}% · 쓰기 연습 ${s.practicePartPass}%`, Body: WriteSensBody },
  haptics: { title: "진동 피드백", summary: (s) => (s.haptics ? "켬" : "끔"), Body: HapticsBody },
  "word-table": { title: "단어 표", summary: (_s, t) => dirList(t, 6), Body: WordTableBody },
  "note-table": { title: "오답노트 표", summary: (s) => dirList(s.noteDirections, 6), Body: NoteTableBody },
  speech: { title: "발음 읽기 속도", summary: (s) => `${s.speechSpeed.toFixed(1)}배`, Body: SpeechBody },
  about: { title: "앱 정보", summary: () => `버전 ${APP_VERSION} · 오픈소스 라이선스`, Body: AboutBody },
};

export function isSectionId(v: string): v is SectionId {
  return v in SECTIONS;
}

/* ---------- 상세 화면 내용 ---------- */

function ThemePreview({ theme }: { theme: Theme }) {
  const screen = (mode: "light" | "dark") => (
    <div className={`tp-screen tp-${mode}`}>
      <i className="tp-title" />
      <i className="tp-card" />
      <i className="tp-line" />
      <i className="tp-line short" />
      <i className="tp-button" />
    </div>
  );
  if (theme !== "system") return <div className="tp">{screen(theme)}</div>;
  return (
    <div className="tp tp-split">
      {screen("light")}
      {screen("dark")}
    </div>
  );
}

function Switch({ label, desc, on, onChange }: { label: string; desc?: string; on: boolean; onChange: (on: boolean) => void }) {
  return (
    <div className="setting-row">
      <span className="setting-text">
        <span>{label}</span>
        {desc && <span className="muted small">{desc}</span>}
      </span>
      <button role="switch" aria-checked={on} className={`switch ${on ? "on" : ""}`} onClick={() => onChange(!on)}>
        <i />
      </button>
    </div>
  );
}

/** 설정 슬라이더: 이름, 현재 값, 양 끝 글자 */
function Slider({
  label,
  min,
  max,
  step,
  value,
  format,
  ends,
  onChange,
}: {
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  format: (v: number) => string;
  ends: [string, string];
  onChange: (v: number) => void;
}) {
  return (
    <div className="slider">
      <div className="slider-head">
        <span>{label}</span>
        <b>{format(value)}</b>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number((Math.round(Number(e.target.value) / step) * step).toFixed(3)))}
        aria-label={label}
      />
      <div className="slider-ends muted small">
        <span>{ends[0]}</span>
        <span>{ends[1]}</span>
      </div>
    </div>
  );
}

function ThemeBody() {
  const [settings, update] = useSettings();
  return (
    <section className="settings-group">
      <p className="settings-desc">앱의 밝기를 정합니다. 기기 설정 따르기는 폰의 다크 모드를 그대로 따릅니다.</p>
      <div className="theme-picker" role="radiogroup" aria-label="화면 모드">
        {THEMES.map((t) => (
          <button
            key={t}
            role="radio"
            aria-checked={settings.theme === t}
            className={`theme-tile ${settings.theme === t ? "on" : ""}`}
            onClick={() => update({ theme: t })}
          >
            <ThemePreview theme={t} />
            <span>{THEME_NAME[t]}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

function HomeQuizBody() {
  const [settings, update] = useSettings();
  return (
    <section className="settings-group">
      <p className="settings-desc">홈 [기본 퀴즈]·[신규 단어 퀴즈]의 방향입니다. 빈칸은 랜덤이고, 퀴즈 탭의 방향과는 따로 저장합니다.</p>
      <DirectionSlots
        slots={settings.homeSlots}
        count={directionsOfSlots(settings.homeSlots).length}
        onChange={(homeSlots) => update({ homeSlots })}
      />
    </section>
  );
}

function HomeWidgetBody() {
  const [settings, update] = useSettings();
  const barOn = settings.homeBar !== "off";
  const picked = settings.homeStats;
  return (
    <>
      <section className="settings-group">
        <p className="settings-desc">홈 맨 위 오늘의 학습 카드에 보일 정보를 고릅니다.</p>
        <div className="setting-list">
          <Switch
            label="진행 막대"
            desc={settings.homeBar === "progress" ? "한 번 이상 배운 카드 / 전체 카드" : "오늘 푼 복습 카드 / 오늘 복습할 카드"}
            on={barOn}
            onChange={(on) => update({ homeBar: on ? "review" : "off" })}
          />
          {barOn && (
            <div className="seg-pick" role="radiogroup" aria-label="진행 막대 내용">
              {(["review", "progress"] as const).map((b) => (
                <button key={b} role="radio" aria-checked={settings.homeBar === b} className={settings.homeBar === b ? "on" : ""} onClick={() => update({ homeBar: b })}>
                  {HOME_BAR_LABELS[b]}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>
      <section className="settings-group">
        <p className="settings-desc">
          숫자 칸 <b className="pick-count">{picked.length}개 선택됨</b> · 최대 {HOME_STAT_MAX}개. 고른 순서대로 왼쪽부터 보입니다.
        </p>
        <div className="setting-list check-list">
          {HOME_STATS.map((st) => {
            const on = picked.includes(st);
            const full = !on && picked.length >= HOME_STAT_MAX;
            return (
              <button
                key={st}
                role="checkbox"
                aria-checked={on}
                disabled={full}
                className={`check-row${on ? " on" : ""}`}
                onClick={() => update({ homeStats: toggleHomeStat(picked, st) })}
              >
                <span className="setting-text">
                  <span>{HOME_STAT_INFO[st].label}</span>
                  <span className="muted small">{HOME_STAT_INFO[st].desc}</span>
                </span>
                <span className="check-box" aria-hidden="true">
                  {on && (
                    <svg viewBox="0 0 24 24">
                      <path d="M5 12l5 5 9-10" />
                    </svg>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </>
  );
}

function ChoicesBody() {
  const [settings, update] = useSettings();
  return (
    <section className="settings-group">
      <div className="setting-list">
        <Switch
          label="가짜 보기"
          desc="병음이 정답이면 성조만 바꾼 병음을, 간화자가 정답이면 글자 하나를 모양이 비슷한 한자로 바꾼 보기를 섞습니다. 익숙한 단어일수록 많아집니다."
          on={settings.fakeChoices}
          onChange={(fakeChoices) => update({ fakeChoices })}
        />
      </div>
      <p className="settings-desc">신규 단어는 0개, 학습 중 1개, 복습 단계 2개, 안정도 21일 이상이면 3개(보기 4개 중)입니다.</p>
    </section>
  );
}

/** 퀴즈 채점 뒤 평가 버튼 판 (12/9 정민: 손잡이를 내려 숨기면 자동 평가) */
function RatingBody() {
  const [settings, update] = useSettings();
  return (
    <section className="settings-group">
      <div className="setting-list">
        <Switch
          label="평가 버튼 숨기기"
          desc="퀴즈 중 판 위 손잡이를 내리거나 올려도 바뀝니다."
          on={settings.quizDockHidden}
          onChange={(quizDockHidden) => update({ quizDockHidden })}
        />
      </div>
      <p className="settings-desc">숨긴 동안 맞힌 문제의 평가</p>
      <div className="seg-row" role="radiogroup" aria-label="맞힌 문제의 평가">
        {AUTO_RATINGS.map((r) => (
          <button
            key={r}
            type="button"
            role="radio"
            aria-checked={settings.autoRating === r}
            className={`seg rate ${r}${settings.autoRating === r ? " on" : ""}`}
            onClick={() => update({ autoRating: r })}
          >
            {RATING_NAME[r]}
          </button>
        ))}
      </div>
      <p className="settings-desc">틀린 문제와 넘긴 문제는 Again으로 기록합니다. 오답노트 퀴즈는 지금처럼 맞히면 Hard입니다.</p>
    </section>
  );
}

function FormatsBody() {
  const [settings, update] = useSettings();
  return (
    <section className="settings-group">
      <p className="settings-desc">뜻·병음을 보고 간화자를 답하는 문제를 어떤 모습으로 낼지 정합니다. 두 비율은 따로 정해서 겹칠 수 있습니다.</p>
      <Slider
        label="예문 빈칸"
        min={RATIO.min}
        max={RATIO.max}
        step={RATIO.step}
        value={settings.exampleRatio}
        format={(v) => `${v}%`}
        ends={["안 냄", "항상"]}
        onChange={(exampleRatio) => update({ exampleRatio })}
      />
      <p className="settings-desc">초기 단계(신규·학습 중) 카드를 예문에서 그 단어를 빈칸으로 바꿔 냅니다. 뜻 → 간화자는 한국어 해석, 병음 → 간화자는 예문 병음을 함께 보여 줍니다.</p>
      <Slider
        label="간화자 직접 쓰기"
        min={RATIO.min}
        max={RATIO.max}
        step={RATIO.step}
        value={settings.writeRatio}
        format={(v) => `${v}%`}
        ends={["안 냄", "항상"]}
        onChange={(writeRatio) => update({ writeRatio })}
      />
      <p className="settings-desc">보기 대신 칸에 손으로 써서 답합니다. 4글자 이하 단어만이고, 인식 결과 상위 3개 안에 정답 글자가 있으면 맞힌 것으로 봅니다.</p>
      <Slider
        label="직접 쓰기 획수 제한"
        min={WRITE_STROKES.min}
        max={WRITE_STROKES.max}
        step={WRITE_STROKES.step}
        value={settings.writeMaxStrokes}
        format={strokeText}
        ends={[`${WRITE_STROKES.min}획`, "제한 없음"]}
        onChange={(writeMaxStrokes) => update({ writeMaxStrokes })}
      />
      <p className="settings-desc">단어 안에 이 획수보다 많은 글자가 하나라도 있으면 직접 쓰기로 내지 않고 보기로 냅니다.</p>
    </section>
  );
}

function NoteSensBody() {
  const [settings, update] = useSettings();
  const sens = settings.noteSensitivity;
  return (
    <section className="settings-group">
      <p className="settings-desc">틀린 답과 넘긴 문제는 언제나 오답노트에 들어갑니다. 맞힌 뒤 고른 평가 중 어느 것을 오답으로 볼지 정합니다.</p>
      <div className="setting-list">
        <Switch
          label="Again을 고르면 오답으로"
          desc="맞혔지만 Again을 고른 문제"
          on={sens.again}
          onChange={(again) => update({ noteSensitivity: { ...sens, again } })}
        />
        <Switch
          label="Hard를 고르면 오답으로"
          desc="맞혔지만 Hard를 고른 문제"
          on={sens.hard}
          onChange={(hard) => update({ noteSensitivity: { ...sens, hard } })}
        />
      </div>
      <p className="settings-desc">같은 방향에서 2번 연속 맞히면 오답노트에서 빠집니다.</p>
    </section>
  );
}

function WriteSensBody() {
  const [settings, update] = useSettings();
  return (
    <section className="settings-group">
      <p className="settings-desc">손으로 쓴 글씨가 정답 글자와 얼마나 닮아야 맞힌 것으로 볼지 정합니다. 퀴즈와 쓰기 연습을 따로 정할 수 있습니다.</p>
      <Slider
        label="퀴즈 정답 기준"
        min={WRITE_PASS.min}
        max={WRITE_PASS.max}
        step={WRITE_PASS.step}
        value={settings.quizWritePass}
        format={(v) => `${v}%`}
        ends={["너그럽게", "엄격하게"]}
        onChange={(quizWritePass) => update({ quizWritePass })}
      />
      <p className="settings-desc">직접 쓰기 문제에서 모든 글자의 유사도가 이 값 이상이면 정답입니다. 채점 뒤 유사도를 보여 줍니다.</p>
      <QuizWriteTry />
      <Slider
        label="쓰기 연습 정자 바꾸기 기준"
        min={WRITE_PASS.min}
        max={WRITE_PASS.max}
        step={WRITE_PASS.step}
        value={settings.practicePartPass}
        format={(v) => `${v}%`}
        ends={["너그럽게", "엄격하게"]}
        onChange={(practicePartPass) => update({ practicePartPass })}
      />
      <p className="settings-desc">단어 카드 쓰기 연습에서 부수 하나가 이 값 이상 닮으면 정자로 바뀝니다.</p>
      <PracticeWriteTry />
    </section>
  );
}

function HapticsBody() {
  const [settings, update] = useSettings();
  const [vibeOk, setVibeOk] = useState(true);
  useEffect(() => setVibeOk(canVibrate()), []);
  return (
    <section className="settings-group">
      <div className="setting-list">
        <Switch label="진동" desc="정답은 한 번, 오답·넘기기는 두 번" on={settings.haptics} onChange={(haptics) => update({ haptics })} />
      </div>
      <div className="btn-row haptic-test">
        <button disabled={!vibeOk} onClick={() => navigator.vibrate(HAPTIC.correct)}>
          정답 진동 시험
        </button>
        <button disabled={!vibeOk} onClick={() => navigator.vibrate([...HAPTIC.wrong])}>
          오답 진동 시험
        </button>
      </div>
      <p className="settings-desc haptic-note">
        {vibeOk
          ? "시험 버튼을 눌러도 진동이 없으면 폰의 소리 및 진동 설정에서 진동이 켜져 있는지, 무음 모드인지 확인해 주십시오."
          : "이 브라우저는 진동을 지원하지 않습니다."}
      </p>
    </section>
  );
}

function WordTableBody() {
  const [tableDirections, setTableDirections] = useTableDirections();
  return (
    <section className="settings-group">
      <p className="settings-desc">단어 탭과 홈 &quot;오늘의 단어&quot; 표에 보일 방향 칸입니다. 여러 개 고를 수 있습니다.</p>
      <DirectionToggles directions={tableDirections} onChange={setTableDirections} />
    </section>
  );
}

function NoteTableBody() {
  const [settings, update] = useSettings();
  return (
    <section className="settings-group">
      <p className="settings-desc">오답노트 표에 보일 방향 칸입니다. 단어 표와 따로 고릅니다.</p>
      <DirectionToggles directions={settings.noteDirections} onChange={(noteDirections) => update({ noteDirections })} />
    </section>
  );
}

function SpeechBody() {
  const [settings, update] = useSettings();
  return (
    <section className="settings-group">
      <p className="settings-desc">단어 카드의 🔊 버튼으로 읽어 줄 때의 속도입니다. 1.0배가 기본입니다.</p>
      <Slider
        label="발음 읽기 속도"
        min={SPEECH_SPEED.min}
        max={SPEECH_SPEED.max}
        step={SPEECH_SPEED.step}
        value={settings.speechSpeed}
        format={(v) => `${v.toFixed(1)}배`}
        ends={["0.5배", "2배"]}
        onChange={(speechSpeed) => update({ speechSpeed })}
      />
      <button className="rate-test" onClick={() => speakChinese("我喜欢学汉语。")}>
        들어 보기
      </button>
    </section>
  );
}

function AboutBody() {
  return (
    <>
      <section className="settings-group">
        <div className="setting-list about-list">
          <div className="setting-row">
            <span>버전</span>
            <b>{APP_VERSION}</b>
          </div>
          <a className="setting-row" href={REPO_URL} target="_blank" rel="noreferrer">
            <span className="setting-text">
              <span>GitHub 프로젝트</span>
              <span className="muted small">{REPO_URL.replace("https://", "")}</span>
            </span>
            <span aria-hidden="true">↗</span>
          </a>
        </div>
      </section>
      <section className="settings-group">
        <div className="credits">
          <p className="credits-title">오픈소스 라이선스</p>
          <p>이 앱은 아래 외부 구성 요소를 각 라이선스 조건에 따라 사용합니다. 라이선스 이름을 누르면 원문을 볼 수 있습니다.</p>
          {CREDITS.map((c) => (
            <p key={c.name}>
              <a href={c.source} target="_blank" rel="noreferrer">
                {c.name}
              </a>{" "}
              · {c.use}. {c.copyright.replace(/\.$/, "")}.{" "}
              <a href={c.licenseUrl} target="_blank" rel="noreferrer">
                {c.license}
              </a>
              {c.note && <>. {c.note}</>}
            </p>
          ))}
        </div>
      </section>
    </>
  );
}
