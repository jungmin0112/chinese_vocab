"use client";

/**
 * 설정 첫 화면 (설계문서 17절). 12/6 정민: 갤럭시 설정처럼 큰 "설정" 제목, 프로필 카드,
 * 묶음 이름(홈 화면 · 퀴즈 · 단어 관리) 아래 여러 줄 버튼. 줄을 누르면 그 위젯만 있는 상세 화면으로 간다.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { DEFAULT_SETTINGS } from "@/lib/settings";
import { getBoardDb } from "@/lib/board";
import { vibrate } from "@/lib/haptics";
import { useApp } from "@/components/app-context";
import Avatar from "@/components/avatar";
import { GROUPS, SECTIONS, SectionIcon } from "@/components/settings-sections";
import { useTableDirections } from "@/components/table-view-picker";
import { useSettings } from "@/components/use-settings";

export default function SettingsPage() {
  const router = useRouter();
  const { email, userId, profile } = useApp();
  const [settings, setSettings] = useSettings();
  const [tableDirections, setTableDirections] = useTableDirections();
  // 설정 초기화: 한 번 누르면 확인 문구, 4초 안에 한 번 더 누르면 처음 값으로 되돌린다.
  const [reset, setReset] = useState<"idle" | "armed" | "done">("idle");
  // 관리자(정민)에게만 [선생님 지정] 줄을 보인다
  const [admin, setAdmin] = useState(false);
  useEffect(() => {
    getBoardDb()
      .isAdmin()
      .then(setAdmin)
      .catch(() => setAdmin(false));
  }, []);
  useEffect(() => {
    if (reset === "idle") return;
    const t = setTimeout(() => setReset("idle"), 4000);
    return () => clearTimeout(t);
  }, [reset]);
  const onReset = () => {
    if (reset !== "armed") return setReset("armed");
    setSettings({ ...DEFAULT_SETTINGS });
    setTableDirections(["pinyin_meaning"]);
    vibrate(40);
    setReset("done");
  };
  return (
    <>
      <div className="settings-head">
        <button className="link" onClick={() => router.back()} aria-label="뒤로">
          ‹ 뒤로
        </button>
      </div>
      <h1 className="settings-title">설정</h1>

      <Link href={profile ? "/profile" : "/settings/account"} className="profile-card">
        <span className="profile-text">
          <b>{profile ? profile.nickname : "내 계정"}</b>
          <span className="muted">{profile ? `프로필 · ${email}` : email}</span>
        </span>
        <Avatar userId={userId} profile={profile} fallback={email.slice(0, 1).toUpperCase()} size={48} />
      </Link>

      {GROUPS.map((g) => (
        <section key={g.title} className="set-group">
          <h2>{g.title}</h2>
          <div className="set-list">
            {g.ids.map((id) => (
              <Link key={id} href={`/settings/${id}`} className="set-row">
                <SectionIcon id={id} />
                <span className="set-text">
                  <span>{SECTIONS[id].title}</span>
                  <span className="set-sub">{SECTIONS[id].summary(settings, tableDirections)}</span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      ))}

      <section className="set-group set-group-last">
        <div className="set-list">
          <button type="button" className="set-row" onClick={onReset}>
            <span className="set-icon" style={{ background: "#8e8e93" }} aria-hidden="true">
              <svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 2.3-5.6M4 4v4h4" /></svg>
            </span>
            <span className="set-text">
              <span>설정 초기화</span>
              <span className={reset === "armed" ? "set-sub warn" : "set-sub"} aria-live="polite">
                {reset === "armed"
                  ? "한 번 더 누르면 처음 값으로 되돌립니다."
                  : reset === "done"
                    ? "설정을 처음 값으로 되돌렸습니다."
                    : "단어와 학습 기록은 지우지 않습니다."}
              </span>
            </span>
          </button>
          {admin && (
            <Link href="/settings/teachers" className="set-row">
              <span className="set-icon" style={{ background: "#8e8e93" }} aria-hidden="true">
                <svg viewBox="0 0 24 24"><path d="M12 4 2 9l10 5 10-5z" /><path d="M6 11v5c3 2 9 2 12 0v-5" /></svg>
              </span>
              <span className="set-text">
                <span>선생님 지정</span>
                <span className="set-sub">관리자 전용 · 이메일로 선생님 지정</span>
              </span>
            </Link>
          )}
          <Link href="/board" className="set-row">
            <span className="set-icon" style={{ background: "#8e8e93" }} aria-hidden="true">
              <svg viewBox="0 0 24 24"><path d="M5 5h14v10H10l-4 4v-4H5z" /><path d="M9 9h6M9 12h4" /></svg>
            </span>
            <span className="set-text">
              <span>기능 수정 및 제안 요청</span>
              <span className="set-sub">버그 제보 · 기능 제안 게시판</span>
            </span>
          </Link>
          <Link href="/settings/about" className="set-row">
            <SectionIcon id="about" />
            <span className="set-text">
              <span>{SECTIONS.about.title}</span>
              <span className="set-sub">{SECTIONS.about.summary(settings, tableDirections)}</span>
            </span>
          </Link>
        </div>
      </section>
    </>
  );
}
