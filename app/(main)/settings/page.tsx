"use client";

/**
 * 설정 첫 화면 (설계문서 17절). 12/6 정민: 갤럭시 설정처럼 큰 "설정" 제목, 프로필 카드,
 * 묶음 이름(홈 화면 · 퀴즈 · 단어 관리) 아래 여러 줄 버튼. 줄을 누르면 그 위젯만 있는 상세 화면으로 간다.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useApp } from "@/components/app-context";
import { GROUPS, SECTIONS, SectionIcon } from "@/components/settings-sections";
import { useTableDirections } from "@/components/table-view-picker";
import { useSettings } from "@/components/use-settings";

export default function SettingsPage() {
  const router = useRouter();
  const { email } = useApp();
  const [settings] = useSettings();
  const [tableDirections] = useTableDirections();
  return (
    <>
      <div className="settings-head">
        <button className="link" onClick={() => router.back()} aria-label="뒤로">
          ‹ 뒤로
        </button>
      </div>
      <h1 className="settings-title">설정</h1>

      <Link href="/settings/account" className="profile-card">
        <span className="profile-text">
          <b>내 계정</b>
          <span className="muted">{email}</span>
        </span>
        <span className="profile-avatar" aria-hidden="true">
          {email.slice(0, 1).toUpperCase()}
        </span>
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
