"use client";

/**
 * 오답노트 탭 (설계문서 17절). 주 기능은 표로 모아 보기, 부가 기능으로 노트만 퀴즈.
 * 표는 단어 목록과 같은 모양이고, 노트에 든 방향 칸에 "오답 N회"를 Again 색으로 보인다.
 * [관리]를 켜면 표에 보일 방향을 고르고, 노트 칸이 [빼기] 버튼으로 바뀐다.
 */
import { useState } from "react";
import { SAVE_FAILED, useApp } from "@/components/app-context";
import LoadFailed from "@/components/load-failed";
import QuizResults from "@/components/quiz-results";
import QuizRunner from "@/components/quiz-runner";
import DirectionToggles from "@/components/table-view-picker";
import { useNow } from "@/components/use-now";
import { useSettings } from "@/components/use-settings";
import WordTable from "@/components/word-table";
import { saveCard } from "@/lib/db";
import { dropDeleted, isFinished } from "@/lib/quiz";
import type { Direction, Word } from "@/lib/types";
import { noteEntries, noteWords, NOTE_QUIZ_MAX, removeFromNote } from "@/lib/wrong-note";

export default function NotesPage() {
  const app = useApp();
  const { session, resumable, words, setWords, loaded, loadError, reload, setError } = app;
  const now = useNow();
  const [settings, updateSettings] = useSettings();
  const [manage, setManage] = useState(false);
  const [busy, setBusy] = useState(false);
  const [leaving, setLeaving] = useState<string | null>(null);

  if (session?.kind === "note") {
    return isFinished(session) ? <QuizResults session={session} /> : <QuizRunner session={session} />;
  }
  if (!loaded) return <p className="muted">불러오는 중…</p>;
  if (loadError) return <LoadFailed onRetry={reload} />;
  if (resumable?.kind === "note") {
    return (
      <>
        <h1>오답노트</h1>
        <p>
          풀던 오답노트 퀴즈가 있습니다. ({resumable.index} / {resumable.questions.length})
        </p>
        <div className="btn-row">
          <button
            className="primary"
            onClick={() => {
              app.setResumable(null);
              app.setSession(dropDeleted(resumable, words));
            }}
          >
            이어서 풀기
          </button>
          <button
            onClick={() => {
              app.setResumable(null);
              app.setSession(null);
            }}
          >
            그만두기
          </button>
        </div>
      </>
    );
  }

  const directions = settings.noteDirections;
  const total = noteEntries(words).length;
  const shown = noteWords(words, directions);
  // 퀴즈 탭에서 풀던 퀴즈(지금 푸는 중이거나, 새로고침 뒤 이어풀기를 기다리는 것)를 덮어쓰지 않는다
  const quizBusy = (session !== null && !isFinished(session)) || resumable !== null;

  async function remove(word: Word, direction: Direction) {
    setBusy(true);
    const rec = { ...word.cards[direction], note: removeFromNote(word.cards[direction].note) };
    try {
      await saveCard(word.id, direction, rec);
      setWords((list) => list.map((w) => (w.id === word.id ? { ...w, cards: { ...w.cards, [direction]: rec } } : w)));
      setError(null);
    } catch {
      setError(SAVE_FAILED);
    }
    setBusy(false);
  }

  function cell(word: Word, direction: Direction) {
    const note = word.cards[direction].note;
    if (!note.inNote) return <div className="cool-box note-empty">-</div>;
    const key = `${word.id}:${direction}`;
    const body = (
      <>
        <span className="cool-main">오답</span>
        <span className="cool-sub">{note.wrongCount}회</span>
      </>
    );
    if (!manage) return <div className="cool-box again">{body}</div>;
    // 관리 중: 칸이 흔들리고, 누르면 줄어들며 사라진 뒤 노트에서 뺀다
    return (
      <button
        className={`cool-box again note-cell${leaving === key ? " leaving" : ""}`}
        aria-label={`${word.hanzi} 오답노트에서 빼기`}
        disabled={busy}
        onClick={() => {
          setLeaving(key);
          setTimeout(() => remove(word, direction).finally(() => setLeaving(null)), 220);
        }}
      >
        {body}
      </button>
    );
  }

  return (
    <>
      <h1>오답노트</h1>
      <div className="search-row note-head">
        <p className="muted small">
          {total === 0 ? "틀린 문제가 없습니다." : `${total}개 문제 (오답 많은 순)`}
        </p>
        <button className={manage ? "on" : ""} onClick={() => setManage(!manage)}>
          관리
        </button>
      </div>
      {manage && (
        <div className="panel">
          <p className="muted small">표에 보여 줄 방향 (여러 개 선택)</p>
          <DirectionToggles directions={directions} onChange={(d) => updateSettings({ noteDirections: d })} />
          <p className="muted small note-tip">흔들리는 칸을 누르면 오답노트에서 뺍니다.</p>
        </div>
      )}
      <WordTable
        words={shown}
        now={now}
        directions={directions}
        empty={total === 0 ? "퀴즈에서 틀리거나 넘긴 문제가 여기에 모입니다." : "고른 방향에는 틀린 문제가 없습니다."}
        cell={cell}
      />
      {total > 0 && (
        <div className="btn-row note-quiz">
          <button disabled={quizBusy} onClick={() => app.startNoteQuiz()}>
            오답노트 퀴즈 ({Math.min(total, NOTE_QUIZ_MAX)}문제)
          </button>
        </div>
      )}
      {total > 0 && quizBusy && <p className="muted small">퀴즈 탭에서 풀던 퀴즈를 마치면 풀 수 있습니다.</p>}
    </>
  );
}
