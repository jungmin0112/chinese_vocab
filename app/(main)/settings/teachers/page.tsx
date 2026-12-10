"use client";

/** 선생님 지정 (설계문서 21절 ③ 1단계): 관리자(정민)만. 이메일로 선생님을 넣고 뺀다. */
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { getBoardDb } from "@/lib/board";
import { getClassDb, SET_TEACHER_TEXT, type TeacherRow } from "@/lib/classes";
import { vibrate } from "@/lib/haptics";

export default function TeachersPage() {
  const router = useRouter();
  const [admin, setAdmin] = useState<boolean | null>(null);
  const [rows, setRows] = useState<TeacherRow[] | null>(null);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [armed, setArmed] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ text: string; error?: boolean } | null>(null);

  const load = useCallback(() => {
    getClassDb()
      .adminTeachers()
      .then(setRows)
      .catch(() => setMsg({ text: "목록을 불러오지 못했습니다.", error: true }));
  }, []);
  useEffect(() => {
    getBoardDb()
      .isAdmin()
      .then((a) => {
        setAdmin(a);
        if (a) load();
      })
      .catch(() => setAdmin(false));
  }, [load]);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(null), 4000);
    return () => clearTimeout(t);
  }, [armed]);

  async function set(target: string, on: boolean) {
    setBusy(true);
    setMsg(null);
    try {
      const r = await getClassDb().adminSetTeacher(target, on);
      setMsg({ text: SET_TEACHER_TEXT[r], error: r === "not_found" || r === "forbidden" });
      if (r === "added") setEmail("");
      vibrate(40);
      load();
    } catch {
      setMsg({ text: "처리하지 못했습니다. 다시 시도해 주십시오.", error: true });
    } finally {
      setBusy(false);
      setArmed(null);
    }
  }

  return (
    <>
      <div className="settings-head">
        <button className="link" onClick={() => router.back()} aria-label="설정으로">
          ‹ 설정
        </button>
      </div>
      <h1 className="settings-sub-title">선생님 지정</h1>
      {admin === null ? (
        <p className="muted">불러오는 중…</p>
      ) : !admin ? (
        <p className="muted">관리자만 볼 수 있는 화면입니다.</p>
      ) : (
        <>
          <p className="settings-desc">선생님으로 지정한 사람은 소셜 [반] 탭에서 수업반을 만들고 학생 명단을 볼 수 있습니다.</p>
          <form
            className="code-find"
            onSubmit={(e) => {
              e.preventDefault();
              if (email.trim()) set(email.trim(), true);
            }}
          >
            <input type="email" value={email} placeholder="선생님 이메일" aria-label="선생님 이메일" onChange={(e) => setEmail(e.target.value)} />
            <button type="submit" disabled={busy || !email.trim()}>
              지정
            </button>
          </form>
          {msg && (
            <p className={msg.error ? "error" : "ok-text"} role="status">
              {msg.text}
            </p>
          )}
          <h2>
            선생님 {rows && rows.length > 0 && <span className="muted small">{rows.length}명</span>}
          </h2>
          {!rows ? (
            <p className="muted">불러오는 중…</p>
          ) : rows.length === 0 ? (
            <p className="empty">아직 지정한 선생님이 없습니다.</p>
          ) : (
            <ul className="friend-list">
              {rows.map((t) => (
                <li key={t.userId} className="friend-row">
                  <span className="friend-name">
                    {t.nickname ?? "(프로필 없음)"}
                    <span className="muted small">
                      {" "}
                      · {t.email} · 반 {t.classCount}개
                    </span>
                  </span>
                  <button type="button" className={armed === t.userId ? "armed" : "link friend-del"} disabled={busy} onClick={() => (armed === t.userId ? set(t.email, false) : setArmed(t.userId))}>
                    {armed === t.userId ? "정말 해제" : "해제"}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </>
  );
}
