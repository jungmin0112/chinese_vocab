"use client";

/** 설정 상세 화면: 첫 화면에서 고른 줄의 위젯만 보여 준다 (설계문서 17절). */
import Link from "next/link";
import { notFound, useParams, useRouter } from "next/navigation";
import { useApp } from "@/components/app-context";
import { isSectionId, SECTIONS } from "@/components/settings-sections";
import LogoutButton from "../../logout-button";
import DeleteAccountButton from "../../delete-account-button";

function AccountBody() {
  const { email } = useApp();
  return (
    <section className="settings-group">
      <p className="settings-desc">{email}(으)로 로그인되어 있습니다.</p>
      <div className="btn-row">
        <LogoutButton />
        <Link href="/reset-password" className="button">
          비밀번호 바꾸기
        </Link>
        <DeleteAccountButton />
      </div>
    </section>
  );
}

export default function SettingsSectionPage() {
  const router = useRouter();
  const { section } = useParams<{ section: string }>();
  if (section !== "account" && !isSectionId(section)) notFound();
  const title = section === "account" ? "내 계정" : SECTIONS[section as keyof typeof SECTIONS].title;
  const Body = section === "account" ? AccountBody : SECTIONS[section as keyof typeof SECTIONS].Body;
  return (
    <>
      <div className="settings-head">
        <button className="link" onClick={() => router.back()} aria-label="설정으로">
          ‹ 설정
        </button>
      </div>
      <h1 className="settings-sub-title">{title}</h1>
      <Body />
    </>
  );
}
