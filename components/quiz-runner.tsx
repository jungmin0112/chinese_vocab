"use client";

/** 문제 화면 (설계문서 14절). 예문 빈칸·간화자 직접 쓰기(20절). 채점 뒤 단어 카드는 문제 아래에 붙고, 평가 버튼은 아래에 떠 있는 층(20절). */
import { useEffect, useRef, useState } from "react";
import { SAVE_FAILED, useApp } from "@/components/app-context";
import { saveCard } from "@/lib/db";
import { WordCardBody } from "@/components/word-card";
import WriteAnswer from "@/components/write-answer";
import { currentQuestion, DIRECTION_LABELS, gradeCurrent, gradeWritten, isFinished, rateCurrent, writeChars, type Session } from "@/lib/quiz";
import { ratingDot } from "@/lib/review";
import { loadSettings, saveSettings } from "@/lib/settings";
import { HAPTIC, vibrate } from "@/lib/haptics";
import { DIRECTION_SIDES, type Rating } from "@/lib/types";

const RATINGS: { value: Rating; label: string }[] = [
  { value: "again", label: "Again" },
  { value: "hard", label: "Hard" },
  { value: "good", label: "Good" },
  { value: "easy", label: "Easy" },
];

export default function QuizRunner({ session }: { session: Session }) {
  const { words, setWords, setSession, setError, recordStudy } = useApp();
  const [saving, setSaving] = useState(false);
  const [retry, setRetry] = useState<Rating | "" | null>(null);
  /** 평가 버튼 판을 내려 숨겼는지 (12/9 정민: 숨기면 다음 문제에서도 숨긴 채, 맞히면 설정의 평가·틀리면 Again) */
  const [hidden, setHiddenState] = useState(false);
  useEffect(() => setHiddenState(loadSettings().quizDockHidden), []);
  function setHidden(h: boolean) {
    setHiddenState(h);
    saveSettings({ ...loadSettings(), quizDockHidden: h });
  }
  /** 손잡이 끌기 (12/9 정민: 끄는 대로 판이 부드럽게 따라 움직이고, 놓으면 펼치거나 맨 아래로 붙는다) */
  const drag = useRef<{ y: number; moved: boolean } | null>(null);
  /** 끄는 동안 판 몸통이 줄어든(+)·늘어난 거리. null이면 끄는 중이 아님 */
  const [pull, setPull] = useState<number | null>(null);
  const bodyInner = useRef<HTMLDivElement>(null);
  const [bodyH, setBodyH] = useState(0);
  useEffect(() => {
    const el = bodyInner.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setBodyH(el.offsetHeight));
    ro.observe(el);
    setBodyH(el.offsetHeight);
    return () => ro.disconnect();
  }, [!!session.current]);
  const question = currentQuestion(session);
  const graded = session.current;
  const [promptSide, answerSide] = DIRECTION_SIDES[question.ref.direction];
  const isNote = session.kind === "note";
  const word = words.find((w) => w.id === question.ref.wordId);
  const rec = word?.cards[question.ref.direction];

  function submit(answer: string) {
    if (graded) return;
    const next = gradeCurrent(session, answer);
    vibrate(next.current?.correct ? HAPTIC.correct : HAPTIC.wrong);
    setSession(next);
  }

  function submitWritten(answer: string, correct: boolean) {
    if (graded) return;
    const next = gradeWritten(session, answer, correct);
    vibrate(next.current?.correct ? HAPTIC.correct : HAPTIC.wrong);
    setSession(next);
  }

  async function rate(choice: Rating | "") {
    setSaving(true);
    const now = new Date();
    const next = rateCurrent(session, words, choice, now, loadSettings().noteSensitivity);
    if (next.saved) {
      try {
        await saveCard(next.saved.ref.wordId, next.saved.ref.direction, next.saved.rec);
      } catch {
        setSaving(false);
        setRetry(choice);
        setError(SAVE_FAILED);
        return;
      }
    }
    setSaving(false);
    setRetry(null);
    setError(null);
    // 학습 기록(21절): 한 문제씩 더하고, 마지막 문제면 끝까지 푼 판으로 센다
    recordStudy(!!graded?.correct, isFinished(next.session));
    setWords(next.words);
    setSession(next.session);
  }

  /** [다음]: 평가 판이 펼쳐져 있든 숨겨져 있든 맞히면 설정의 평가(기본 Good), 틀리거나 넘기면 Again. 오답노트 퀴즈는 원래대로 */
  const autoChoice: Rating | "" = graded?.correct && !isNote ? loadSettings().autoRating : "";

  /** 지금 보이는 판 몸통 높이 (끄는 중이면 손가락을 따라간다) */
  const shown = pull === null ? (hidden ? 0 : bodyH) : Math.min(bodyH, Math.max(0, (hidden ? 0 : bodyH) - pull));

  const handle = (
    <button
      type="button"
      className="dock-handle"
      aria-label={hidden ? "평가 버튼 펼치기" : "평가 버튼 숨기기"}
      aria-expanded={!hidden}
      onPointerDown={(e) => {
        drag.current = { y: e.clientY, moved: false };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d) return;
        const dy = e.clientY - d.y;
        if (!d.moved && Math.abs(dy) < 4) return;
        d.moved = true;
        setPull(dy);
      }}
      onPointerUp={(e) => {
        const d = drag.current;
        drag.current = null;
        if (!d) return;
        if (!d.moved) {
          setPull(null);
          setHidden(!hidden);
          return;
        }
        const dy = e.clientY - d.y;
        setPull(null);
        // 조금만 끌어도(판 높이의 1/4 또는 40px) 그 방향으로 끝까지 간다
        const enough = Math.min(40, bodyH / 4);
        if (!hidden && dy > enough) setHidden(true);
        else if (hidden && dy < -enough) setHidden(false);
      }}
      onPointerCancel={() => {
        drag.current = null;
        setPull(null);
      }}
    />
  );

  return (
    <div className={graded ? `quiz graded${hidden ? " dock-hidden" : ""}` : "quiz"}>
      <div className="quiz-top">
        <span className="muted small quiz-where">
          <button type="button" className="quiz-back" aria-label="그만하기" disabled={saving} onClick={() => setSession(null)}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </button>
          {isNote && "오답노트 · "}
          {question.example && "예문 빈칸 · "}
          {question.write && "쓰기 · "}
          {DIRECTION_LABELS[question.ref.direction]} {rec && <span title="이 방향의 마지막 평가">{ratingDot(rec)}</span>}
        </span>
        <span className="muted small">
          {session.index + 1} / {session.questions.length}
        </span>
      </div>
      <div className="progress" aria-hidden="true">
        <i style={{ width: `${(session.index / session.questions.length) * 100}%` }} />
      </div>
      <div className={question.example ? "prompt example" : `prompt ${promptSide}`}>
        {question.example ? (
          <span className="ex-text">
            <span className="ex-sentence">{question.example.sentence}</span>
            <span className="ex-hint">{question.example.hint}</span>
          </span>
        ) : (
          <span>{question.prompt}</span>
        )}
        {graded && (
          <svg className={`mark ${graded.correct ? "ok" : "ng"}`} viewBox="0 0 100 100" aria-label={graded.correct ? "정답" : "오답"}>
            {graded.correct ? (
              <circle cx="50" cy="50" r="38" />
            ) : (
              <path d="M18 18 L82 82 M82 18 L18 82" />
            )}
          </svg>
        )}
      </div>

      {question.write ? (
        <WriteAnswer
          key={`${session.index}-${question.ref.wordId}`}
          chars={writeChars(question.correct)}
          graded={graded}
          onDone={submitWritten}
          onSkip={() => submit("")}
        />
      ) : (
        <div className={`choices ${answerSide}`}>
          {question.choices.map((c) => {
            let cls = "choice";
            if (graded) {
              if (c === question.correct) cls += " correct";
              else if (c === graded.answer) cls += " wrong";
            }
            return (
              <button key={c} className={cls} disabled={!!graded} onClick={() => submit(c)}>
                {c}
              </button>
            );
          })}
        </div>
      )}
      {!graded && !question.write && (
        <button className="skip" onClick={() => submit("")}>
          넘기기
        </button>
      )}
      {graded && word && (
        <section className="quiz-card" aria-label="단어 카드">
          <WordCardBody key={word.id} word={word} />
        </section>
      )}

      {graded && (
        <div className={`quiz-dock${hidden ? " hidden" : ""}${pull !== null ? " dragging" : ""}`}>
          {handle}
          <div className="dock-body" style={{ height: shown, opacity: bodyH ? shown / bodyH : 1 }} aria-hidden={hidden}>
            <div ref={bodyInner} className="after">
              {graded.correct && isNote ? null : graded.correct ? (
                <>
                  <p>얼마나 쉬웠나요?</p>
                  <div className="ratings">
                    {RATINGS.map((r) => (
                      <button key={r.value} className={`rate ${r.value}`} disabled={saving || hidden} onClick={() => rate(r.value)}>
                        {r.label}
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <p>
                  정답: <b>{question.answers.join(", ")}</b>
                </p>
              )}
            </div>
          </div>

          {retry !== null && (
            <button className="primary" disabled={saving} onClick={() => rate(retry)}>
              다시 시도
            </button>
          )}

          <button className="link stop" disabled={saving} onClick={() => rate(autoChoice)}>
            다음
          </button>
        </div>
      )}
    </div>
  );
}
