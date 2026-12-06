"use client";

/**
 * 설정 (설계문서 17절). 주제별 묶음, 켜고 끄는 것은 스위치. 이 기기에 저장한다.
 * 묶음: 화면(모드·진동) → 홈 퀴즈 방향 → 단어 표 방향 → 오답노트 표 방향 → 오답노트 민감도. 다크 모드·진동은 3단계.
 */
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import DirectionSlots from "@/components/direction-slots";
import DirectionToggles, { useTableDirections } from "@/components/table-view-picker";
import { useSettings } from "@/components/use-settings";
import { directionsOfSlots } from "@/lib/session-store";
import { THEMES, type Theme } from "@/lib/settings";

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
  // 바로가기로 왔으면 그 묶음으로 스크롤
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id) document.getElementById(id)?.scrollIntoView({ block: "start" });
  }, []);
  return (
    <>
      <div className="settings-head">
        <button className="link" onClick={() => router.back()} aria-label="뒤로">
          ‹ 뒤로
        </button>
      </div>
      <h1>설정</h1>

      <section className="settings-group" id="screen">
        <h2>화면</h2>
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
        <div className="setting-list">
          <Switch
            label="진동"
            desc="정답은 짧게 한 번, 오답·넘기기는 두 번"
            on={settings.haptics}
            onChange={(haptics) => update({ haptics })}
          />
        </div>
      </section>

      <section className="settings-group" id="home">
        <h2>홈 퀴즈</h2>
        <p className="muted small">홈 [기본 퀴즈]·[신규 단어 퀴즈]의 방향입니다. 빈칸은 랜덤입니다. 퀴즈 탭의 방향과는 따로 저장합니다.</p>
        <DirectionSlots
          slots={settings.homeSlots}
          count={directionsOfSlots(settings.homeSlots).length}
          onChange={(homeSlots) => update({ homeSlots })}
        />
      </section>

      <section className="settings-group" id="table">
        <h2>단어 표</h2>
        <p className="muted small">단어 탭과 홈 "오늘의 단어" 표에 보일 방향 칸입니다. 여러 개 고를 수 있습니다.</p>
        <DirectionToggles directions={tableDirections} onChange={setTableDirections} />
      </section>

      <section className="settings-group" id="note-table">
        <h2>오답노트 표</h2>
        <p className="muted small">오답노트 표에 보일 방향 칸입니다. 단어 표와 따로 고릅니다.</p>
        <DirectionToggles directions={settings.noteDirections} onChange={(noteDirections) => update({ noteDirections })} />
      </section>

      <section className="settings-group" id="note">
        <h2>오답노트 민감도</h2>
        <p className="muted small">틀린 답과 넘긴 문제는 언제나 오답노트에 들어갑니다. 맞힌 뒤 고른 평가 중 어느 것을 오답으로 볼지 정합니다.</p>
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
        <p className="muted small">같은 방향에서 2번 연속 맞히면 오답노트에서 빠집니다.</p>
      </section>
    </>
  );
}
