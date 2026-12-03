"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/client";
import { authErrorText, MIN_PASSWORD } from "@/lib/auth-errors";
import PrivacyNote from "@/components/privacy-note";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [mode, setMode] = useState<"login" | "signup" | "reset">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(
    params.get("error") === "confirm"
      ? "메일 인증을 마무리하지 못했어요. 인증이 끝났을 수 있으니 로그인해 보세요."
      : null,
  );
  const [notice, setNotice] = useState<string | null>(
    params.get("deleted") === "1" ? "탈퇴했어요. 계정과 모든 학습 기록을 지웠어요." : null,
  );
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    const local = mode === "reset"
      ? authErrorText.validateEmail(email)
      : authErrorText.validate(email, password, mode);
    if (local) return setError(local);
    setBusy(true);
    const supabase = createClient();
    try {
      if (mode === "reset") {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/auth/callback`,
        });
        if (error) return setError(authErrorText.fromSupabase(error));
        // 가입하지 않은 이메일이어도 같은 문구를 보여 준다 (가입 여부를 드러내지 않음)
        setNotice("가입된 이메일이면 비밀번호 재설정 메일을 보냈어요. 메일의 링크를 눌러 새 비밀번호를 정해 주세요.");
        setMode("login");
      } else if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) return setError(authErrorText.fromSupabase(error));
        router.replace("/");
        router.refresh();
      } else {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
        });
        if (error) return setError(authErrorText.fromSupabase(error));
        // 이메일 인증이 켜져 있으면 이미 가입된 이메일도 오류 없이 빈 identities로 돌아온다
        if (data.user && data.user.identities?.length === 0) {
          return setError("이미 가입된 이메일이에요. 로그인해 주세요.");
        }
        if (data.session) {
          router.replace("/");
          router.refresh();
          return;
        }
        setNotice("확인 메일을 보냈어요. 메일의 링크를 누른 뒤 로그인해 주세요.");
        setMode("login");
      }
    } catch {
      setError("서버에 연결하지 못했어요. 다시 시도해 주세요.");
    } finally {
      setBusy(false);
    }
  }

  function switchMode(next: "login" | "signup" | "reset") {
    setMode(next);
    setError(null);
    setNotice(null);
  }

  return (
    <main className="page">
      <h1>중국어 단어장</h1>
      <form onSubmit={submit} noValidate>
        {mode === "reset" && (
          <p className="muted small">가입한 이메일을 넣으면 비밀번호를 새로 정하는 링크를 보내 드려요.</p>
        )}
        <label htmlFor="email">이메일</label>
        <input id="email" type="email" autoComplete="email" inputMode="email"
          value={email} onChange={(e) => setEmail(e.target.value)} />
        {mode !== "reset" && (
          <>
            <label htmlFor="password">비밀번호</label>
            <input id="password" type="password"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              value={password} onChange={(e) => setPassword(e.target.value)} />
            {mode === "signup" && (
              <p className="muted small">{MIN_PASSWORD}자 이상. 다른 사이트에서 쓰는 비밀번호는 쓰지 마세요.</p>
            )}
          </>
        )}
        {error && <p className="error" role="alert">{error}</p>}
        {notice && <p className="notice" role="status">{notice}</p>}
        <button className="primary" type="submit" disabled={busy}>
          {mode === "login" ? "로그인" : mode === "signup" ? "가입" : "재설정 메일 보내기"}
        </button>
      </form>
      <div className="login-links">
        <button className="link" type="button"
          onClick={() => switchMode(mode === "login" ? "signup" : "login")}>
          {mode === "login" ? "계정이 없나요? 가입하기" : "로그인하기"}
        </button>
        {mode === "login" && (
          <button className="link" type="button" onClick={() => switchMode("reset")}>
            비밀번호를 잊었어요
          </button>
        )}
      </div>
      <PrivacyNote />
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
