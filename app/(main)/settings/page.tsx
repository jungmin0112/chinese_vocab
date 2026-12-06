"use client";

/**
 * 설정 (설계문서 17절). 주제별 묶음, 켜고 끄는 것은 스위치. 이 기기에 저장한다.
 * 위쪽 탭(옆으로 넘겨서도 바뀜, 12/6 정민): 디스플레이(화면 모드·햅틱) · 퀴즈(홈 퀴즈·오답노트 민감도) · 단어(단어 표·오답노트 표·발음 읽기 속도).
 */
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import DirectionSlots from "@/components/direction-slots";
import DirectionToggles, { useTableDirections } from "@/components/table-view-picker";
import { useSettings } from "@/components/use-settings";
import { directionsOfSlots } from "@/lib/session-store";
import { RATIO, SPEECH_SPEED, THEMES, type Theme } from "@/lib/settings";
import { canVibrate, HAPTIC } from "@/lib/haptics";
import { speakChinese } from "@/lib/speech";

type TabId = "display" | "quiz" | "words";
const TABS: { id: TabId; label: string }[] = [
  { id: "display", label: "디스플레이" },
  { id: "quiz", label: "퀴즈" },
  { id: "words", label: "단어" },
];

const THEME_NAME: Record<Theme, string> = { light: "라이트", dark: "다크", system: "기기 설정 따르기" };

/** 화면 모드 칸 안의 작은 예시 화면 (제목, 초록 카드, 글줄 두 개, 파란 버튼) */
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

export default function SettingsPage() {
  const router = useRouter();
  const [settings, update] = useSettings();
  const [tableDirections, setTableDirections] = useTableDirections();
  const sens = settings.noteSensitivity;
  const [tab, setTab] = useState<TabId>("display");
  const [vibeOk, setVibeOk] = useState(true);
  useEffect(() => setVibeOk(canVibrate()), []);
  const pagerRef = useRef<HTMLDivElement>(null);
  function goTo(id: TabId) {
    setTab(id);
    const el = pagerRef.current;
    const i = TABS.findIndex((t) => t.id === id);
    el?.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
    history.replaceState(null, "", `#${id}`);
  }
  function onScroll() {
    const el = pagerRef.current;
    if (!el) return;
    const id = TABS[Math.round(el.scrollLeft / el.clientWidth)]?.id;
    if (id && id !== tab) {
      setTab(id);
      history.replaceState(null, "", `#${id}`);
    }
  }
  // 칸 높이를 지금 탭에 맞춘다 (짧은 탭에서 아래가 길게 비지 않게)
  useEffect(() => {
    const el = pagerRef.current;
    const pane = el?.children[TABS.findIndex((t) => t.id === tab)] as HTMLElement | undefined;
    if (!el || !pane) return;
    const fit = () => (el.style.height = `${pane.offsetHeight}px`);
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(pane);
    return () => ro.disconnect();
  }, [tab]);
  // 주소의 #display·#quiz·#words로 열면 그 탭부터
  useEffect(() => {
    const id = window.location.hash.slice(1) as TabId;
    const i = TABS.findIndex((t) => t.id === id);
    if (i > 0 && pagerRef.current) {
      setTab(id);
      pagerRef.current.scrollLeft = i * pagerRef.current.clientWidth;
    }
  }, []);
  const panes: { id: TabId; content: React.ReactNode }[] = [
    {
      id: "display",
      content: (
        <>
          <section className="settings-group">
            <h2>화면 모드</h2>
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
          <section className="settings-group">
            <h2>햅틱 피드백</h2>
            <div className="setting-list">
              <Switch
                label="진동"
                desc="정답은 한 번, 오답·넘기기는 두 번"
                on={settings.haptics}
                onChange={(haptics) => update({ haptics })}
              />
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
                ? "시험 버튼을 눌러도 진동이 없으면 폰의 소리 및 진동 설정에서 진동이 켜져 있는지, 무음 모드인지 확인해 주세요."
                : "이 브라우저는 진동을 지원하지 않습니다."}
            </p>
          </section>
        </>
      ),
    },
    {
      id: "quiz",
      content: (
        <>
          <section className="settings-group">
            <h2>홈 퀴즈</h2>
            <p className="settings-desc">홈 [기본 퀴즈]·[신규 단어 퀴즈]의 방향입니다. 빈칸은 랜덤이고, 퀴즈 탭의 방향과는 따로 저장합니다.</p>
            <DirectionSlots
              slots={settings.homeSlots}
              count={directionsOfSlots(settings.homeSlots).length}
              onChange={(homeSlots) => update({ homeSlots })}
            />
          </section>
          <section className="settings-group">
            <h2>보기</h2>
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
          <section className="settings-group">
            <h2>문제 형식</h2>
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
          </section>
          <section className="settings-group">
            <h2>오답노트 민감도</h2>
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
        </>
      ),
    },
    {
      id: "words",
      content: (
        <>
          <section className="settings-group">
            <h2>단어 표</h2>
            <p className="settings-desc">단어 탭과 홈 "오늘의 단어" 표에 보일 방향 칸입니다. 여러 개 고를 수 있습니다.</p>
            <DirectionToggles directions={tableDirections} onChange={setTableDirections} />
          </section>
          <section className="settings-group">
            <h2>오답노트 표</h2>
            <p className="settings-desc">오답노트 표에 보일 방향 칸입니다. 단어 표와 따로 고릅니다.</p>
            <DirectionToggles directions={settings.noteDirections} onChange={(noteDirections) => update({ noteDirections })} />
          </section>
          <section className="settings-group">
            <h2>발음 읽기 속도</h2>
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
        </>
      ),
    },
  ];

  return (
    <>
      <div className="settings-head">
        <button className="link" onClick={() => router.back()} aria-label="뒤로">
          ‹ 뒤로
        </button>
      </div>
      <h1>설정</h1>
      <div className="settings-tabs" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            className={`settings-tab ${tab === t.id ? "on" : ""}`}
            onClick={() => goTo(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>
      {/* 옆으로 넘겨서도 탭을 바꾼다 (scroll-snap) */}
      <div className="settings-pager" ref={pagerRef} onScroll={onScroll}>
        {panes.map((p) => (
          <div key={p.id} className="settings-pane" role="tabpanel" aria-hidden={tab !== p.id}>
            {p.content}
          </div>
        ))}
      </div>
    </>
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
