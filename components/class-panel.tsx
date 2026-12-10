"use client";

/**
 * 소셜 [반] 탭 (설계문서 21절 ③ 1단계).
 * 학생: 입장 코드·비밀번호·학번·이름으로 등록, 등록 뒤에는 내 반 카드.
 * 선생님: 반 만들기, 입장 코드 보기, 반 이름·비밀번호 바꾸기, 학생 명단(학습 기록·많이 틀린 단어), 학생 옮기기·빼기.
 */
import { useCallback, useEffect, useState } from "react";
import Avatar from "@/components/avatar";
import { vibrate } from "@/lib/haptics";
import {
  CLASS_NAME_MAX,
  CLASS_PW_MIN,
  formatJoinCode,
  getClassDb,
  JOIN_TEXT,
  normalizeJoinCode,
  STUDENT_FIELD_MAX,
  type ClassInfo,
  type MyClass,
  type Student,
} from "@/lib/classes";

type Msg = { text: string; error?: boolean } | null;

export default function ClassPanel() {
  const [teacher, setTeacher] = useState<boolean | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    getClassDb()
      .isTeacher()
      .then(setTeacher)
      .catch(() => setFailed(true));
  }, []);
  if (failed) return <p className="error">불러오지 못했습니다. 잠시 뒤 다시 열어 주십시오.</p>;
  if (teacher === null) return <p className="muted">불러오는 중…</p>;
  return teacher ? <TeacherView /> : <StudentView />;
}

/* ---------- 학생 ---------- */

function StudentView() {
  const [mine, setMine] = useState<MyClass | null | undefined>(undefined);
  const [editing, setEditing] = useState(false);
  const [failed, setFailed] = useState(false);
  const load = useCallback(() => {
    getClassDb()
      .myClass()
      .then((c) => {
        setMine(c);
        setFailed(false);
      })
      .catch(() => setFailed(true));
  }, []);
  useEffect(load, [load]);

  if (failed) return <p className="error">불러오지 못했습니다. 잠시 뒤 다시 열어 주십시오.</p>;
  if (mine === undefined) return <p className="muted">불러오는 중…</p>;
  if (mine && !editing)
    return (
      <>
        <div className="class-card">
          <span className="muted small">내 수업반</span>
          <b className="class-card-name">{mine.className}</b>
          <span className="muted small">
            {mine.teacherNickname ? `${mine.teacherNickname} 선생님 · ` : ""}
            {mine.memberCount}명
          </span>
          <span className="class-card-me">
            {mine.studentNo} {mine.realName}
          </span>
        </div>
        <p className="muted small class-note">같은 반 랭킹은 [랭킹] 탭의 [우리 반]에서 볼 수 있습니다. 학번과 이름은 선생님만 봅니다.</p>
        <button type="button" className="link class-edit-link" onClick={() => setEditing(true)}>
          학번·이름 고치기 또는 다른 반으로 옮기기
        </button>
      </>
    );
  return (
    <JoinForm
      initial={mine ?? null}
      onCancel={mine ? () => setEditing(false) : undefined}
      onDone={() => {
        setEditing(false);
        load();
      }}
    />
  );
}

function JoinForm({ initial, onCancel, onDone }: { initial: MyClass | null; onCancel?: () => void; onDone: () => void }) {
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [studentNo, setStudentNo] = useState(initial?.studentNo ?? "");
  const [realName, setRealName] = useState(initial?.realName ?? "");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const c = normalizeJoinCode(code);
    if (!c) return setMsg({ text: "입장 코드는 영문과 숫자 6자입니다. 예: KXM-4PR", error: true });
    if (!password) return setMsg({ text: "비밀번호를 적어 주십시오.", error: true });
    if (!studentNo.trim() || !realName.trim()) return setMsg({ text: JOIN_TEXT.invalid, error: true });
    setBusy(true);
    setMsg(null);
    try {
      const r = await getClassDb().join(c, password, studentNo, realName);
      if (r === "joined" || r === "updated") {
        vibrate(40);
        onDone();
      } else setMsg({ text: JOIN_TEXT[r], error: true });
    } catch {
      setMsg({ text: "등록하지 못했습니다. 다시 시도해 주십시오.", error: true });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="class-form" onSubmit={submit}>
      <h2>{initial ? "다시 등록" : "수업반 등록"}</h2>
      <p className="muted small class-note">
        선생님께 받은 입장 코드와 비밀번호를 적어 주십시오. 학번과 이름은 선생님만 보고, 다른 학생에게는 닉네임만 보입니다.
      </p>
      <label>
        입장 코드
        <input value={code} placeholder="예: KXM-4PR" autoCapitalize="characters" maxLength={7} onChange={(e) => setCode(e.target.value.toUpperCase())} />
      </label>
      <label>
        비밀번호
        <input type="password" value={password} autoComplete="off" onChange={(e) => setPassword(e.target.value)} />
      </label>
      <div className="class-form-two">
        <label>
          학번
          <input value={studentNo} inputMode="numeric" maxLength={STUDENT_FIELD_MAX} onChange={(e) => setStudentNo(e.target.value)} />
        </label>
        <label>
          이름
          <input value={realName} maxLength={STUDENT_FIELD_MAX} onChange={(e) => setRealName(e.target.value)} />
        </label>
      </div>
      {msg && (
        <p className={msg.error ? "error" : "ok-text"} role="status">
          {msg.text}
        </p>
      )}
      <div className="btn-row">
        <button type="submit" className="primary" disabled={busy}>
          등록
        </button>
        {onCancel && (
          <button type="button" disabled={busy} onClick={onCancel}>
            취소
          </button>
        )}
      </div>
    </form>
  );
}

/* ---------- 선생님 ---------- */

function TeacherView() {
  const [classes, setClasses] = useState<ClassInfo[] | null>(null);
  const [sel, setSel] = useState<string | "new" | null>(null);
  const [failed, setFailed] = useState(false);
  const load = useCallback((select?: string) => {
    getClassDb()
      .classes()
      .then((c) => {
        setClasses(c);
        setFailed(false);
        setSel((cur) => select ?? (cur && (cur === "new" || c.some((x) => x.id === cur)) ? cur : c[0]?.id ?? "new"));
      })
      .catch(() => setFailed(true));
  }, []);
  useEffect(() => load(), [load]);

  if (failed) return <p className="error">불러오지 못했습니다. 잠시 뒤 다시 열어 주십시오.</p>;
  if (!classes) return <p className="muted">불러오는 중…</p>;
  const cur = classes.find((c) => c.id === sel) ?? null;
  return (
    <>
      <div className="board-filters class-chips" role="group" aria-label="수업반">
        {classes.map((c) => (
          <button key={c.id} className={sel === c.id ? "on" : undefined} onClick={() => setSel(c.id)}>
            {c.name}
          </button>
        ))}
        <button className={sel === "new" ? "on" : undefined} onClick={() => setSel("new")}>
          + 새 반
        </button>
      </div>
      {sel === "new" || !cur ? (
        <ClassForm key="new" onDone={(id) => load(id)} onCancel={classes.length ? () => setSel(classes[0].id) : undefined} />
      ) : (
        <ClassDetail key={cur.id} cls={cur} classes={classes} reload={() => load(cur.id)} />
      )}
    </>
  );
}

function ClassForm({ cls, onDone, onCancel }: { cls?: ClassInfo; onDone: (id: string) => void; onCancel?: () => void }) {
  const [name, setName] = useState(cls?.name ?? "");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const n = name.trim();
    if (!n) return setMsg({ text: "반 이름을 적어 주십시오.", error: true });
    if ((!cls || password) && password.length < CLASS_PW_MIN)
      return setMsg({ text: `비밀번호는 ${CLASS_PW_MIN}자 이상이어야 합니다.`, error: true });
    setBusy(true);
    setMsg(null);
    try {
      if (cls) {
        await getClassDb().updateClass(cls.id, n, password || null);
        onDone(cls.id);
      } else onDone(await getClassDb().createClass(n, password));
      vibrate(40);
    } catch {
      setMsg({ text: "저장하지 못했습니다. 다시 시도해 주십시오.", error: true });
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="class-form" onSubmit={submit}>
      <h2>{cls ? "반 정보 바꾸기" : "새 수업반 만들기"}</h2>
      <label>
        반 이름
        <input value={name} maxLength={CLASS_NAME_MAX} placeholder="예: 2학년 A반" onChange={(e) => setName(e.target.value)} />
      </label>
      <label>
        {cls ? "새 비밀번호 (바꿀 때만)" : "비밀번호"}
        <input value={password} autoComplete="off" placeholder={`${CLASS_PW_MIN}자 이상`} onChange={(e) => setPassword(e.target.value)} />
      </label>
      {!cls && <p className="muted small class-note">만들면 입장 코드가 정해집니다. 학생에게 입장 코드와 비밀번호를 알려 주십시오.</p>}
      {msg && (
        <p className={msg.error ? "error" : "ok-text"} role="status">
          {msg.text}
        </p>
      )}
      <div className="btn-row">
        <button type="submit" className="primary" disabled={busy}>
          {cls ? "저장" : "만들기"}
        </button>
        {onCancel && (
          <button type="button" disabled={busy} onClick={onCancel}>
            취소
          </button>
        )}
      </div>
    </form>
  );
}

function ClassDetail({ cls, classes, reload }: { cls: ClassInfo; classes: ClassInfo[]; reload: () => void }) {
  const [students, setStudents] = useState<Student[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [editing, setEditing] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [armed, setArmed] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const load = useCallback(() => {
    getClassDb()
      .roster(cls.id)
      .then((s) => {
        setStudents(s);
        setFailed(false);
      })
      .catch(() => setFailed(true));
  }, [cls.id]);
  useEffect(load, [load]);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(null), 4000);
    return () => clearTimeout(t);
  }, [armed]);

  async function move(userId: string, to: string | null) {
    setBusy(true);
    try {
      await getClassDb().moveStudent(userId, to);
      vibrate(40);
      setOpen(null);
      load();
      reload();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
      setArmed(null);
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(formatJoinCode(cls.joinCode));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // 무시
    }
  }

  if (editing)
    return (
      <ClassForm
        cls={cls}
        onCancel={() => setEditing(false)}
        onDone={() => {
          setEditing(false);
          reload();
        }}
      />
    );

  const others = classes.filter((c) => c.id !== cls.id);
  return (
    <>
      <button type="button" className="my-code" onClick={copy}>
        <span className="muted small">{cls.name} 입장 코드</span>
        <b>{formatJoinCode(cls.joinCode)}</b>
        <span className="muted small" aria-live="polite">{copied ? "복사했습니다" : "눌러서 복사"}</span>
      </button>
      <button type="button" className="link class-edit-link" onClick={() => setEditing(true)}>
        반 이름·비밀번호 바꾸기
      </button>

      <h2>
        학생 명단 <span className="muted small">{cls.studentCount}명</span>
      </h2>
      <p className="muted small class-note">오늘 · 이번 주 · 이번 달 맞힌 문제 수(괄호는 이번 달 정답률)와 연속 학습 일수입니다. 학생을 누르면 옮기거나 뺄 수 있습니다.</p>
      {failed ? (
        <p className="error">명단을 불러오지 못했습니다.</p>
      ) : !students ? (
        <p className="muted">불러오는 중…</p>
      ) : students.length === 0 ? (
        <p className="empty">아직 등록한 학생이 없습니다. 위 입장 코드와 비밀번호를 학생에게 알려 주십시오.</p>
      ) : (
        <ul className="friend-list roster">
          {students.map((s) => {
            const acc = s.monthAnswered ? Math.round((s.monthCorrect / s.monthAnswered) * 100) : null;
            return (
              <li key={s.userId} className={open === s.userId ? "roster-item open" : "roster-item"}>
                <button type="button" className="roster-row" onClick={() => setOpen(open === s.userId ? null : s.userId)} aria-expanded={open === s.userId}>
                  <Avatar userId={s.userId} profile={s} size={40} />
                  <span className="roster-main">
                    <span className="roster-name">
                      <b>{s.studentNo}</b> {s.realName}
                      <span className="muted small"> · {s.nickname}</span>
                    </span>
                    <span className="roster-stats">
                      오늘 {s.dayCorrect} · 주 {s.weekCorrect} · 월 {s.monthCorrect}
                      {acc !== null && <span className="muted"> ({acc}%)</span>} · 연속 {s.streak}일
                    </span>
                    {s.wrongWords.length > 0 && (
                      <span className="roster-wrong">
                        <span className="muted small">많이 틀린 단어</span>
                        {s.wrongWords.map((w) => (
                          <span key={w} className="roster-chip">
                            {w}
                          </span>
                        ))}
                      </span>
                    )}
                  </span>
                </button>
                {open === s.userId && (
                  <div className="roster-actions">
                    {others.map((c) => (
                      <button key={c.id} type="button" disabled={busy} onClick={() => move(s.userId, c.id)}>
                        {c.name}(으)로 옮기기
                      </button>
                    ))}
                    <button
                      type="button"
                      className={armed === s.userId ? "armed" : undefined}
                      disabled={busy}
                      onClick={() => (armed === s.userId ? move(s.userId, null) : setArmed(s.userId))}
                    >
                      {armed === s.userId ? "정말 빼기" : "반에서 빼기"}
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
