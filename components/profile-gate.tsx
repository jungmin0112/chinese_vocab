"use client";

/** 프로필이 없는 계정은 앱을 열 때 한 번 닉네임을 정한다 (21절). 처음부터 랜덤 닉네임이 채워져 있다. */
import { useState } from "react";
import { useApp } from "@/components/app-context";
import { NicknameField } from "@/components/nickname-field";
import { getProfileDb, nicknameError, randomNickname } from "@/lib/profile";

export default function ProfileGate() {
  const { profileState, setProfile } = useApp();
  const [name, setName] = useState(() => randomNickname());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (profileState !== "missing") return null;

  async function save() {
    const problem = nicknameError(name);
    if (problem) return setError(problem);
    setBusy(true);
    setError(null);
    try {
      setProfile(await getProfileDb().create(name));
    } catch {
      setError("저장하지 못했습니다. 다시 시도해 주십시오.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="gate-backdrop">
      <div className="gate-sheet" role="dialog" aria-modal="true" aria-labelledby="gate-title">
        <h2 id="gate-title">닉네임을 정해 주십시오</h2>
        <p className="muted small">친구와 같은 반 사람에게는 이메일 대신 닉네임이 보입니다. 나중에 프로필에서 바꿀 수 있습니다.</p>
        <NicknameField value={name} onChange={setName} onEnter={save} />
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button className="primary gate-ok" disabled={busy} onClick={save}>
          시작하기
        </button>
      </div>
    </div>
  );
}
