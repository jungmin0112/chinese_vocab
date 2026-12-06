"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { authErrorText, PASSWORD_RULE } from "@/lib/auth-errors";
import { FAKE_MODE } from "@/lib/fake-mode";

/** 새 비밀번호 정하기. 재설정 메일 링크로 오거나, 설정 > 내 계정의 [비밀번호 바꾸기]로 온다(로그인 상태). */
export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const local = authErrorText.validateNewPassword(password, confirm);
    if (local) return setError(local);
    setBusy(true);
    try {
      if (!FAKE_MODE) {
        const { error } = await createClient().auth.updateUser({ password });
        if (error) return setError(authErrorText.fromSupabase(error));
      }
      setDone(true);
    } catch {
      setError("서버에 연결하지 못했어요. 다시 시도해 주세요.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="page">
      <h1>새 비밀번호</h1>
      {done ? (
        <>
          <p className="notice" role="status">비밀번호를 바꿨어요.</p>
          <button className="primary" type="button" onClick={() => { router.replace("/"); router.refresh(); }}>
            홈으로
          </button>
        </>
      ) : (
        <form onSubmit={submit} noValidate>
          <label htmlFor="new-password">새 비밀번호</label>
          <input id="new-password" type="password" autoComplete="new-password"
            value={password} onChange={(e) => setPassword(e.target.value)} />
          <label htmlFor="confirm-password">새 비밀번호 확인</label>
          <input id="confirm-password" type="password" autoComplete="new-password"
            value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          <p className="muted small">{PASSWORD_RULE} 다른 사이트에서 쓰는 비밀번호는 쓰지 마세요.</p>
          {error && <p className="error" role="alert">{error}</p>}
          <div className="btn-row">
            <button className="primary" type="submit" disabled={busy}>바꾸기</button>
            <button type="button" onClick={() => router.replace("/")}>취소</button>
          </div>
        </form>
      )}
    </main>
  );
}
