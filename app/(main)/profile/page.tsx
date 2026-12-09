"use client";

/** 프로필 화면 (설계문서 21절 ①): 사진·아이콘, 닉네임, 친구 코드, 연속 학습 일수, 맞힌 문제 수. */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { useApp } from "@/components/app-context";
import Avatar from "@/components/avatar";
import { NicknameField } from "@/components/nickname-field";
import { Flame } from "@/components/streak-badge";
import { useNow } from "@/components/use-now";
import { AVATAR_ICONS, correctSums, getProfileDb, nicknameError, shrinkPhoto, streakOf, type Profile } from "@/lib/profile";
import { todayKst } from "@/lib/review";
import { vibrate } from "@/lib/haptics";

export default function ProfilePage() {
  const router = useRouter();
  const { userId, email, profile, profileState, setProfile, studyDays } = useApp();
  const now = useNow();
  const fileRef = useRef<HTMLInputElement>(null);
  const [picking, setPicking] = useState(false);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function run(job: () => Promise<Profile>, failText = "저장하지 못했습니다. 다시 시도해 주십시오.") {
    setBusy(true);
    setError(null);
    try {
      setProfile(await job());
      return true;
    } catch {
      setError(failText);
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function onPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setPicking(false);
    await run(async () => getProfileDb().setPhoto(await shrinkPhoto(file)), "사진을 올리지 못했습니다. 다른 사진으로 다시 시도해 주십시오.");
  }

  async function saveName() {
    const problem = nicknameError(name);
    if (problem) return setError(problem);
    if (await run(() => getProfileDb().update({ nickname: name }))) setEditing(false);
  }

  async function copyCode(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      vibrate(40);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // 복사가 막힌 브라우저: 글자를 길게 눌러 복사할 수 있다
    }
  }

  const head = (
    <div className="settings-head">
      <button className="link" onClick={() => router.back()} aria-label="뒤로">
        ‹ 뒤로
      </button>
    </div>
  );

  if (profileState === "loading") return <>{head}<p className="muted">불러오는 중…</p></>;
  if (!profile) {
    return (
      <>
        {head}
        <h1 className="settings-sub-title">프로필</h1>
        <p className="muted">프로필 기능을 아직 쓸 수 없습니다. 잠시 뒤 다시 열어 주십시오.</p>
        <Link href="/settings/account" className="button">계정 관리</Link>
      </>
    );
  }

  const today = todayKst(now);
  const streak = streakOf(studyDays, today);
  const sums = correctSums(studyDays, today);

  return (
    <>
      {head}
      <section className="profile-hero">
        <Avatar userId={userId} profile={profile} size={104} />
        <div className="avatar-actions">
          <button type="button" disabled={busy} onClick={() => fileRef.current?.click()}>사진 올리기</button>
          <button type="button" disabled={busy} className={picking ? "on" : undefined} onClick={() => setPicking((v) => !v)}>
            아이콘 고르기
          </button>
          {profile.avatarKind !== "none" && (
            <button type="button" disabled={busy} onClick={() => run(() => getProfileDb().update({ avatarKind: "none" }))}>
              기본으로
            </button>
          )}
        </div>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={onPhoto} />
        {picking && (
          <div className="icon-grid" role="listbox" aria-label="아이콘">
            {AVATAR_ICONS.map((icon, i) => (
              <button
                key={i}
                type="button"
                role="option"
                aria-selected={profile.avatarKind === "icon" && profile.avatarIcon === i}
                aria-label={icon.label}
                className={profile.avatarKind === "icon" && profile.avatarIcon === i ? "icon-pick on" : "icon-pick"}
                style={{ background: icon.bg }}
                disabled={busy}
                onClick={async () => {
                  if (await run(() => getProfileDb().update({ avatarKind: "icon", avatarIcon: i }))) setPicking(false);
                }}
              >
                {icon.emoji}
              </button>
            ))}
          </div>
        )}

        {editing ? (
          <div className="nick-edit">
            <NicknameField value={name} onChange={setName} onEnter={saveName} />
            <div className="btn-row">
              <button className="primary" disabled={busy} onClick={saveName}>저장</button>
              <button disabled={busy} onClick={() => { setEditing(false); setError(null); }}>취소</button>
            </div>
          </div>
        ) : (
          <button type="button" className="nick-show" onClick={() => { setName(profile.nickname); setEditing(true); }}>
            <span>{profile.nickname}</span>
            <svg viewBox="0 0 24 24" aria-label="닉네임 바꾸기"><path d="M4 20h4L19 9l-4-4L4 16z" /></svg>
          </button>
        )}
        {error && <p className="error" role="alert">{error}</p>}

        <button type="button" className="friend-code" onClick={() => copyCode(profile.friendCode)}>
          <span className="muted small">친구 코드</span>
          <b>{profile.friendCode}</b>
          <span className="muted small" aria-live="polite">{copied ? "복사했습니다" : "눌러서 복사"}</span>
        </button>
      </section>

      <section className="streak-card">
        <Flame lit={streak.todayDone} size={44} />
        <div>
          <b>{streak.count}일 연속 학습</b>
          <p className="muted small">
            {streak.todayDone ? "오늘도 학습했습니다." : "오늘 퀴즈 한 판을 끝까지 풀면 이어집니다."}
          </p>
        </div>
      </section>

      <h2 className="profile-h2">맞힌 문제</h2>
      <div className="stat-tiles">
        <div className="stat-tile"><span>오늘</span><b>{sums.day}</b></div>
        <div className="stat-tile"><span>이번 주</span><b>{sums.week}</b></div>
        <div className="stat-tile"><span>이번 달</span><b>{sums.month}</b></div>
      </div>

      <Link href="/settings/account" className="set-row account-row">
        <span className="set-text">
          <span>계정 관리</span>
          <span className="set-sub">{email} · 로그아웃 · 비밀번호 · 탈퇴</span>
        </span>
      </Link>
    </>
  );
}
