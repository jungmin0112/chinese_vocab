"use client";

/** 게시판 글쓰기·고치기 화면 (2026-12-08). 말머리, 공개/비공개, 제목, 본문(마크다운, [미리보기]로 확인). */
import { useRouter } from "next/navigation";
import { useState } from "react";
import Markdown from "@/components/markdown";
import { BODY_MAX, CATEGORIES, TITLE_MAX, type PostInput } from "@/lib/board";

export default function BoardForm({
  heading,
  initial,
  submitLabel,
  onSubmit,
}: {
  heading: string;
  initial: PostInput;
  submitLabel: string;
  onSubmit: (input: PostInput) => Promise<void>;
}) {
  const router = useRouter();
  const [v, setV] = useState<PostInput>(initial);
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const title = v.title.trim();
  const body = v.body.trim();
  const ready = title.length > 0 && body.length > 0 && !busy;

  const submit = async () => {
    if (!ready) return;
    setBusy(true);
    setError(null);
    try {
      await onSubmit({ ...v, title, body });
    } catch {
      setError("저장하지 못했습니다. 잠시 뒤 다시 시도해 주십시오.");
      setBusy(false);
    }
  };

  return (
    <>
      <div className="settings-head">
        <button className="link" onClick={() => router.back()} aria-label="뒤로">
          ‹ 뒤로
        </button>
      </div>
      <h1 className="settings-sub-title">{heading}</h1>

      <div className="board-form">
        <span className="board-label">말머리</span>
        <div className="board-seg" role="radiogroup" aria-label="말머리">
          {CATEGORIES.map((c) => (
            <button key={c.id} type="button" role="radio" aria-checked={v.category === c.id} className={v.category === c.id ? "on" : ""} onClick={() => setV({ ...v, category: c.id })}>
              {c.label}
            </button>
          ))}
        </div>

        <span className="board-label">공개 범위</span>
        <div className="board-seg" role="radiogroup" aria-label="공개 범위">
          <button type="button" role="radio" aria-checked={!v.isPrivate} className={!v.isPrivate ? "on" : ""} onClick={() => setV({ ...v, isPrivate: false })}>
            공개
          </button>
          <button type="button" role="radio" aria-checked={v.isPrivate} className={v.isPrivate ? "on" : ""} onClick={() => setV({ ...v, isPrivate: true })}>
            비공개
          </button>
        </div>
        <p className="settings-desc board-hint">
          {v.isPrivate ? "비공개 글은 작성자와 개발자만 볼 수 있습니다. 다른 사용자에게는 자물쇠로만 표시됩니다." : "공개 글은 모든 사용자가 보고 댓글을 달 수 있습니다."}
        </p>

        <label htmlFor="board-title">제목</label>
        <input id="board-title" value={v.title} maxLength={TITLE_MAX} onChange={(e) => setV({ ...v, title: e.target.value })} placeholder="한 줄로 요약해 주십시오" />

        <div className="board-body-head">
          <label htmlFor="board-body">내용</label>
          <div className="board-seg small" role="tablist" aria-label="내용 보기">
            <button type="button" role="tab" aria-selected={!preview} className={!preview ? "on" : ""} onClick={() => setPreview(false)}>
              쓰기
            </button>
            <button type="button" role="tab" aria-selected={preview} className={preview ? "on" : ""} onClick={() => setPreview(true)}>
              미리보기
            </button>
          </div>
        </div>
        {preview ? (
          <div className="board-preview">{body ? <Markdown text={v.body} /> : <p className="muted">내용이 없습니다.</p>}</div>
        ) : (
          <textarea
            id="board-body"
            value={v.body}
            maxLength={BODY_MAX}
            rows={12}
            onChange={(e) => setV({ ...v, body: e.target.value })}
            placeholder={"버그는 어느 화면에서 무엇을 했을 때 생겼는지 적어 주십시오.\n\n# 큰 제목, **굵게**, - 목록 같은 마크다운을 쓸 수 있습니다."}
          />
        )}
        <p className="board-count muted">
          {v.body.length} / {BODY_MAX}
        </p>

        {error && <p className="error">{error}</p>}
        <button type="button" className="primary" disabled={!ready} onClick={submit}>
          {busy ? "저장 중" : submitLabel}
        </button>
      </div>
    </>
  );
}
