"use client";

/**
 * 설정 (설계문서 17절). 주제별 묶음, 켜고 끄는 것은 스위치. 이 기기에 저장한다.
 * 1단계(오답노트)에서는 오답노트 민감도만 둔다. 화면·방향·홈 방향, 다크 모드·진동은 다음 단계.
 */
import { useRouter } from "next/navigation";
import { useSettings } from "@/components/use-settings";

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
  const sens = settings.noteSensitivity;
  return (
    <>
      <div className="settings-head">
        <button className="link" onClick={() => router.back()} aria-label="뒤로">
          ‹ 뒤로
        </button>
      </div>
      <h1>설정</h1>

      <section className="settings-group">
        <h2>오답노트</h2>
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
