"use client";

/** 문제 화면 (설계문서 14절). */
import { useState } from "react";
import { SAVE_FAILED, useApp } from "@/components/app-context";
import { saveCard } from "@/lib/db";
import { currentQuestion, DIRECTION_LABELS, gradeCurrent, rateCurrent, type Session } from "@/lib/quiz";
import type { Rating } from "@/lib/types";

const RATINGS: { value: Rating; label: string }[] = [
  { value: "again", label: "Again" },
  { value: "hard", label: "Hard" },
  { value: "good", label: "Good" },
  { value: "easy", label: "Easy" },
];

export default function QuizRunner({ session }: { session: Session }) {
  const { words, setWords, setSession, setError } = useApp();
  const [input, setInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [retry, setRetry] = useState<Rating | "" | null>(null);
  const question = currentQuestion(session);
  const graded = session.current;
  const asksPinyin = question.ref.direction === "hanzi_pinyin";

  function submit(answer: string) {
    if (graded) return;
    setSession(gradeCurrent(session, answer));
  }

  async function rate(choice: Rating | "") {
    setSaving(true);
    const now = new Date();
    const next = rateCurrent(session, words, choice, now);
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
    setInput("");
    setWords(next.words);
    setSession(next.session);
  }

  return (
    <div className="quiz">
      <div className="quiz-top">
        <span className="muted small">{DIRECTION_LABELS[question.ref.direction]}</span>
        <span className="muted small">
          {session.index + 1} / {session.questions.length}
        </span>
      </div>
      <div className={`prompt ${question.ref.direction === "pinyin_meaning" ? "pinyin" : "hanzi"}`}>
        <span>{question.prompt}</span>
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

      {question.type === "choice" ? (
        <>
          <div className="choices">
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
          {!graded && (
            <button className="skip" onClick={() => submit("")}>
              넘기기
            </button>
          )}
        </>
      ) : (
        <form
          className="answer-row"
          onSubmit={(e) => {
            e.preventDefault();
            submit(input);
          }}
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={asksPinyin ? "병음 (예: ni3 hao3)" : "한글 뜻"}
            disabled={!!graded}
            autoFocus
            autoCapitalize="off"
            autoComplete="off"
          />
          <button type="submit" disabled={!!graded} aria-label="제출">
            ➜
          </button>
        </form>
      )}

      {graded &&
        (graded.correct ? (
          <div className="after">
            <p>얼마나 쉬웠나요?</p>
            <div className="ratings">
              {RATINGS.map((r) => (
                <button key={r.value} className={`rate ${r.value}`} disabled={saving} onClick={() => rate(r.value)}>
                  {r.label}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="after">
            <p>
              정답: <b>{question.answers.join(", ")}</b>
            </p>
            <button className="primary" disabled={saving} onClick={() => rate("")}>
              다음
            </button>
          </div>
        ))}

      {retry !== null && (
        <button className="primary" disabled={saving} onClick={() => rate(retry)}>
          다시 시도
        </button>
      )}

      <button className="link stop" disabled={saving} onClick={() => setSession(null)}>
        그만하기
      </button>
    </div>
  );
}
