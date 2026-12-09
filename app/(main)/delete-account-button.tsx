"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { clearSession } from "@/lib/session-store";
import { FAKE_MODE } from "@/lib/fake-mode";
import { useApp } from "@/components/app-context";
import { getProfileDb } from "@/lib/profile";

/** 탈퇴: 한 번 더 확인한 뒤 계정과 모든 기록을 지운다 (DB 함수 delete_my_account). */
export default function DeleteAccountButton() {
  const router = useRouter();
  const { userId, profile } = useApp();
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    setBusy(true);
    setError(null);
    try {
      if (!FAKE_MODE) {
        const supabase = createClient();
        // 프로필 사진 파일은 계정과 함께 지워지지 않으므로 먼저 지운다. 못 지우면 탈퇴하지 않는다.
        try {
          // 프로필이 있어야 사진 저장소도 있다(마이그레이션 전이면 건너뜀)
          if (profile) await getProfileDb().removePhotoFile();
        } catch {
          setError("프로필 사진을 지우지 못해 탈퇴하지 않았습니다. 다시 시도해 주십시오.");
          return;
        }
        const { error } = await supabase.rpc("delete_my_account");
        if (error) {
          setError("탈퇴하지 못했어요. 다시 시도해 주세요.");
          return;
        }
        await supabase.auth.signOut().catch(() => {});
      }
      clearSession(userId);
      router.replace("/login?deleted=1");
      router.refresh();
    } catch {
      setError("서버에 연결하지 못했어요. 다시 시도해 주세요.");
    } finally {
      setBusy(false);
    }
  }

  if (!asking) {
    return (
      <button type="button" className="danger" onClick={() => setAsking(true)}>
        탈퇴
      </button>
    );
  }
  return (
    <div className="confirm-box" role="alertdialog" aria-labelledby="delete-title">
      <p id="delete-title"><b>정말 탈퇴하시겠습니까?</b></p>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="btn-row">
        <button type="button" className="danger" disabled={busy} onClick={remove}>정말 탈퇴</button>
        <button type="button" disabled={busy} onClick={() => setAsking(false)}>취소</button>
      </div>
    </div>
  );
}
