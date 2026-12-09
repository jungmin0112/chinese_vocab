"use client";

/**
 * 앱 전체가 함께 쓰는 상태 (설계문서 13절 데이터 흐름).
 * 시작할 때 모든 단어·단원을 읽어 메모리에 두고, 바꿀 때마다 저장에 성공하면 메모리도 바꾼다.
 */
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { getDb } from "@/lib/db";
import { isFinished, newNoteSession, newSession, type Session } from "@/lib/quiz";
import { todayKst } from "@/lib/review";
import { loadSettings, strokeLimitOf } from "@/lib/settings";
import { clearSession, loadSession, saveSession } from "@/lib/session-store";
import type { Direction, Unit, Word } from "@/lib/types";
import { addStudy, getProfileDb, type Profile, type StudyDay } from "@/lib/profile";

export const SAVE_FAILED = "저장하지 못했어요. 다시 시도해 주세요.";

/** 저장 오류를 화면 문구로. 중복처럼 이유가 분명한 것은 그 문구를 쓴다. */
export function errorText(e: unknown): string {
  if (e && typeof e === "object" && (e as { kind?: string }).kind === "duplicate") return (e as Error).message;
  return SAVE_FAILED;
}

interface AppState {
  userId: string;
  email: string;
  words: Word[];
  units: Unit[];
  loaded: boolean;
  loadError: boolean;
  error: string | null;
  setError: (message: string | null) => void;
  reload: () => Promise<void>;
  setWords: React.Dispatch<React.SetStateAction<Word[]>>;
  setUnits: React.Dispatch<React.SetStateAction<Unit[]>>;
  /** 진행 중이거나 막 끝난 퀴즈 */
  session: Session | null;
  setSession: (session: Session | null) => void;
  /** 앱을 열 때 찾은 풀던 퀴즈 (이어서 풀지 고르기 전) */
  resumable: Session | null;
  setResumable: (session: Session | null) => void;
  startQuiz: (opts: { mode: "basic" | "new"; directions: Direction[]; candidates?: Word[] }) => Promise<boolean>;
  /** 오답노트 퀴즈 (출제 횟수를 올리지 않아 저장할 것이 없다) */
  startNoteQuiz: () => boolean;
  /** 내 프로필 (21절). loading: 읽는 중, missing: 아직 없음(닉네임 정하기), unavailable: 표가 없거나 읽지 못함 */
  profile: Profile | null;
  profileState: "loading" | "ready" | "missing" | "unavailable";
  setProfile: (p: Profile) => void;
  studyDays: StudyDay[];
  /** 한 문제를 학습 기록에 더한다. 실패해도 퀴즈는 막지 않는다. */
  recordStudy: (correct: boolean, finished: boolean) => void;
}

const Ctx = createContext<AppState | null>(null);

export function useApp(): AppState {
  const value = useContext(Ctx);
  if (!value) throw new Error("AppProvider 밖에서 쓸 수 없어요");
  return value;
}

export function AppProvider({ userId, email, children }: { userId: string; email: string; children: React.ReactNode }) {
  const [words, setWords] = useState<Word[]>([]);
  const [units, setUnits] = useState<Unit[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [session, setSessionState] = useState<Session | null>(null);
  const [resumable, setResumable] = useState<Session | null>(null);
  const sessionRef = useRef<Session | null>(null);
  const [profile, setProfileState] = useState<Profile | null>(null);
  const [profileState, setProfileStatus] = useState<AppState["profileState"]>("loading");
  const [studyDays, setStudyDays] = useState<StudyDay[]>([]);

  const setProfile = useCallback((p: Profile) => {
    setProfileState(p);
    setProfileStatus("ready");
  }, []);

  // 프로필과 학습 기록. 마이그레이션 전이라 표가 없으면 이 기능만 숨긴다.
  useEffect(() => {
    const db = getProfileDb();
    db.mine()
      .then((p) => {
        setProfileState(p);
        setProfileStatus(p ? "ready" : "missing");
      })
      .catch(() => setProfileStatus("unavailable"));
    db.studyDays().then(setStudyDays).catch(() => {});
  }, [userId]);

  const recordStudy = useCallback((correct: boolean, finished: boolean) => {
    setStudyDays((days) => addStudy(days, todayKst(new Date()), correct, finished));
    getProfileDb()
      .recordStudy(correct, finished)
      .catch(() => {});
  }, []);

  const reload = useCallback(async () => {
    try {
      const data = await getDb().loadAll();
      setWords(data.words);
      setUnits(data.units);
      setLoadError(false);
    } catch {
      setLoadError(true);
    } finally {
      setLoaded(true);
    }
  }, []);

  const setSession = useCallback(
    (next: Session | null) => {
      sessionRef.current = next;
      setSessionState(next);
      if (next && !isFinished(next)) saveSession(userId, next);
      else clearSession(userId);
    },
    [userId],
  );

  // 처음 열 때: 모두 읽고, 풀던 퀴즈가 있는지 본다
  useEffect(() => {
    reload();
    const saved = loadSession(userId, todayKst(new Date()));
    if (saved && !isFinished(saved)) setResumable(saved);
  }, [reload, userId]);

  // 앱으로 돌아오면 다른 기기에서 바꾼 내용을 다시 읽는다. 퀴즈 중에는 하지 않는다.
  useEffect(() => {
    const onVisible = () => {
      const s = sessionRef.current;
      if (document.visibilityState === "visible" && (!s || isFinished(s))) reload();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [reload]);

  const startQuiz = useCallback<AppState["startQuiz"]>(
    async ({ mode, directions, candidates }) => {
      const now = new Date();
      const s = loadSettings();
      const made = newSession(words, { mode, directions, now, candidates, fakes: s.fakeChoices, formats: { example: s.exampleRatio, write: s.writeRatio, maxStrokes: strokeLimitOf(s.writeMaxStrokes) } });
      if (!made) return false;
      const byId = new Map(made.words.map((w) => [w.id, w]));
      try {
        await getDb().saveCards(
          made.asked.map((ref) => ({ ...ref, rec: byId.get(ref.wordId)!.cards[ref.direction] })),
        );
      } catch {
        setError(SAVE_FAILED);
        return false;
      }
      setError(null);
      setWords(made.words);
      setResumable(null);
      setSession(made.session);
      return true;
    },
    [words, setSession],
  );

  const startNoteQuiz = useCallback(() => {
    // 풀던 일반 퀴즈가 있으면 시작하지 않는다 (화면에서도 버튼을 막는다)
    if (resumable || (sessionRef.current && !isFinished(sessionRef.current))) return false;
    const s = loadSettings();
    const made = newNoteSession(words, new Date(), Math.random, s.fakeChoices, { example: s.exampleRatio, write: s.writeRatio, maxStrokes: strokeLimitOf(s.writeMaxStrokes) });
    if (!made) return false;
    setResumable(null);
    setSession(made);
    return true;
  }, [words, resumable, setSession]);

  return (
    <Ctx.Provider
      value={{
        userId,
        email,
        words,
        units,
        loaded,
        loadError,
        error,
        setError,
        reload,
        setWords,
        setUnits,
        session,
        setSession,
        resumable,
        setResumable,
        startQuiz,
        startNoteQuiz,
        profile,
        profileState,
        setProfile,
        studyDays,
        recordStudy,
      }}
    >
      {error && (
        <div className="toast error" role="alert" onClick={() => setError(null)}>
          {error}
        </div>
      )}
      {children}
    </Ctx.Provider>
  );
}
