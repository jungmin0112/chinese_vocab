"use client";

/**
 * 게시판 글 보기 (2026-12-08): 본문은 마크다운으로 보인다. 작성자는 고치기·삭제, 개발자는 처리 상태 바꾸기·삭제.
 * 댓글은 글을 볼 수 있는 사람(공개 글은 누구나, 비공개 글은 작성자·개발자)만 단다.
 */
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import BoardAvatar, { LockIcon } from "@/components/board-avatar";
import { usePublicProfiles } from "@/components/use-profiles";
import Markdown from "@/components/markdown";
import { useApp } from "@/components/app-context";
import { CATEGORY_LABEL, COMMENT_MAX, formatDateTime, getBoardDb, STATUSES, STATUS_LABEL, type Comment, type Post, type Status } from "@/lib/board";

/** 한 번 누르면 확인 문구, 4초 안에 한 번 더 누르면 실행 (설정 초기화와 같은 방식) */
function useTwoTap(): [boolean, (run: () => void) => void] {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(t);
  }, [armed]);
  return [
    armed,
    (run) => {
      if (!armed) return setArmed(true);
      setArmed(false);
      run();
    },
  ];
}

export default function PostPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const { userId } = useApp();
  const db = getBoardDb();
  const [post, setPost] = useState<Post | null | undefined>(undefined);
  const [comments, setComments] = useState<Comment[]>([]);
  const profiles = usePublicProfiles([post?.userId ?? "", ...comments.map((c) => c.userId)]);
  const [admin, setAdmin] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [delArmed, tapDelete] = useTwoTap();

  const loadComments = useCallback(() => db.comments(id).then(setComments), [db, id]);

  useEffect(() => {
    db.get(id)
      .then(setPost)
      .catch(() => setPost(null));
    loadComments().catch(() => setError("댓글을 불러오지 못했습니다."));
    db.isAdmin().then(setAdmin);
  }, [db, id, loadComments]);

  if (post === undefined) return <p className="empty">불러오는 중입니다.</p>;
  if (!post)
    return (
      <>
        <div className="settings-head">
          <Link href="/board" className="link">
            ‹ 목록
          </Link>
        </div>
        <p className="empty">글이 없거나 볼 수 없는 글입니다.</p>
      </>
    );

  const mine = post.userId === userId;
  const fail = () => setError("저장하지 못했습니다. 잠시 뒤 다시 시도해 주십시오.");

  const changeStatus = async (status: Status) => {
    if (status === post.status) return;
    try {
      await db.setStatus(post.id, status);
      setPost({ ...post, status });
    } catch {
      fail();
    }
  };
  const removePost = () =>
    tapDelete(async () => {
      try {
        await db.remove(post.id);
        router.replace("/board");
      } catch {
        fail();
      }
    });
  const addComment = async () => {
    const body = text.trim();
    if (!body || busy) return;
    setBusy(true);
    setError(null);
    try {
      await db.addComment(post.id, body);
      setText("");
      await loadComments();
    } catch {
      fail();
    }
    setBusy(false);
  };
  const removeComment = async (cid: string) => {
    try {
      await db.removeComment(cid);
      setComments((list) => list.filter((c) => c.id !== cid));
    } catch {
      fail();
    }
  };

  return (
    <>
      <div className="settings-head">
        <Link href="/board" className="link">
          ‹ 목록
        </Link>
      </div>

      <article className="board-post">
        <div className="board-post-head">
          <BoardAvatar userId={post.userId} tag={post.authorTag} profile={profiles.get(post.userId)} />
          <div className="board-post-meta">
            <span className="board-item-meta">
              <span className={`board-tag cat-${post.category}`}>{CATEGORY_LABEL[post.category]}</span>
              <span className={`board-tag st-${post.status}`}>{STATUS_LABEL[post.status]}</span>
              {post.isPrivate && (
                <span className="board-private">
                  <LockIcon />
                  비공개
                </span>
              )}
            </span>
            <span className="muted board-date">
              {profiles.get(post.userId) && `${profiles.get(post.userId)!.nickname} · `}
              {formatDateTime(post.createdAt)}
              {post.editedAt && " · 수정됨"}
            </span>
          </div>
        </div>
        <h1 className="board-post-title">{post.title}</h1>
        <Markdown text={post.body} />

        {(mine || admin) && (
          <div className="board-actions">
            {mine && (
              <Link href={`/board/${post.id}/edit`} className="button">
                고치기
              </Link>
            )}
            <button type="button" className="danger" onClick={removePost}>
              {delArmed ? "한 번 더 누르면 삭제" : "삭제"}
            </button>
          </div>
        )}

        {admin && (
          <div className="board-status-pick">
            <span className="board-label">처리 상태 (개발자)</span>
            <div className="board-seg" role="radiogroup" aria-label="처리 상태">
              {STATUSES.map((s) => (
                <button key={s.id} type="button" role="radio" aria-checked={post.status === s.id} className={post.status === s.id ? "on" : ""} onClick={() => changeStatus(s.id)}>
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </article>

      <section className="board-comments">
        <h2>댓글 {comments.length}</h2>
        {comments.length === 0 && <p className="empty">아직 댓글이 없습니다.</p>}
        <ul>
          {comments.map((c) => (
            <li key={c.id} className="board-comment">
              <BoardAvatar userId={c.userId} tag={c.authorTag} profile={profiles.get(c.userId)} size={34} />
              <div className="board-comment-main">
                <span className="board-comment-meta">
                  {c.isAdmin && <span className="board-tag dev">개발자</span>}
                  {profiles.get(c.userId) && <span className="board-comment-nick">{profiles.get(c.userId)!.nickname}</span>}
                  <span className="muted">{formatDateTime(c.createdAt)}</span>
                  {(c.userId === userId || admin) && (
                    <button type="button" className="link board-comment-del" onClick={() => removeComment(c.id)}>
                      삭제
                    </button>
                  )}
                </span>
                <Markdown text={c.body} />
              </div>
            </li>
          ))}
        </ul>
        {error && <p className="error">{error}</p>}
        <div className="board-comment-form">
          <textarea value={text} maxLength={COMMENT_MAX} rows={2} placeholder="댓글을 남겨 주십시오" onChange={(e) => setText(e.target.value)} />
          <button type="button" className="primary-sm" disabled={!text.trim() || busy} onClick={addComment}>
            등록
          </button>
        </div>
      </section>
    </>
  );
}
