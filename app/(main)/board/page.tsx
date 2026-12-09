"use client";

/**
 * 기능 수정 및 제안 요청 게시판 목록 (2026-12-08 정민 그림): 위 검색창, 글 목록(아바타 + 제목 + 본문 미리보기),
 * 오른쪽 아래 [+] 글쓰기. 남의 비공개 글은 자물쇠와 "비공개 글입니다"만 보인다.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import BoardAvatar, { LockIcon } from "@/components/board-avatar";
import { usePublicProfiles } from "@/components/use-profiles";
import { CATEGORIES, CATEGORY_LABEL, formatDateTime, getBoardDb, plainPreview, STATUS_LABEL, type Category, type Post } from "@/lib/board";

export default function BoardPage() {
  const router = useRouter();
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Category | null>(null);
  const profiles = usePublicProfiles((posts ?? []).map((p) => p.userId));

  useEffect(() => {
    getBoardDb()
      .list()
      .then(setPosts)
      .catch(() => setFailed(true));
  }, []);

  const shown = useMemo(() => {
    if (!posts) return [];
    const q = query.trim().toLowerCase();
    return posts.filter((p) => {
      if (filter && (p.locked || p.category !== filter)) return false;
      if (!q) return true;
      if (p.locked) return false;
      return p.title.toLowerCase().includes(q) || p.body.toLowerCase().includes(q);
    });
  }, [posts, query, filter]);

  return (
    <>
      <div className="settings-head">
        <button className="link" onClick={() => router.back()} aria-label="뒤로">
          ‹ 뒤로
        </button>
      </div>
      <h1 className="settings-sub-title">기능 수정 및 제안 요청</h1>

      <label className="board-search">
        <span className="sr-only">검색</span>
        <input type="search" placeholder="검색하기" value={query} onChange={(e) => setQuery(e.target.value)} />
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="11" cy="11" r="6.5" />
          <path d="M16 16l4.5 4.5" />
        </svg>
      </label>

      <div className="board-filters" role="group" aria-label="말머리로 걸러 보기">
        <button type="button" className={filter === null ? "on" : ""} onClick={() => setFilter(null)}>
          전체
        </button>
        {CATEGORIES.map((c) => (
          <button key={c.id} type="button" className={filter === c.id ? "on" : ""} onClick={() => setFilter(filter === c.id ? null : c.id)}>
            {c.label}
          </button>
        ))}
      </div>

      {failed && <p className="error">글 목록을 불러오지 못했습니다. 잠시 뒤 다시 열어 주십시오.</p>}
      {!failed && posts === null && <p className="empty">불러오는 중입니다.</p>}
      {posts && shown.length === 0 && (
        <p className="empty">{posts.length === 0 ? "아직 올라온 글이 없습니다. 오른쪽 아래 [+]를 눌러 첫 글을 남겨 주십시오." : "찾는 글이 없습니다."}</p>
      )}

      <ul className="board-list">
        {shown.map((p) => {
          const inner = (
            <>
              {p.locked ? (
                <span className="board-avatar locked" aria-hidden="true">
                  <LockIcon />
                </span>
              ) : (
                <BoardAvatar userId={p.userId} tag={p.authorTag} profile={profiles.get(p.userId)} />
              )}
              <span className="board-item-text">
                {p.locked ? (
                  <span className="board-item-title muted">
                    <LockIcon />
                    비공개 글입니다
                  </span>
                ) : (
                  <>
                    <span className="board-item-title">
                      {p.isPrivate && <LockIcon />}
                      <span className="board-title-text">{p.title}</span>
                    </span>
                    <span className="board-item-preview">{plainPreview(p.body.slice(0, 400))}</span>
                  </>
                )}
                <span className="board-item-meta">
                  {!p.locked && <span className={`board-tag cat-${p.category}`}>{CATEGORY_LABEL[p.category]}</span>}
                  <span className={`board-tag st-${p.status}`}>{STATUS_LABEL[p.status]}</span>
                  {!p.locked && profiles.get(p.userId) && <span>{profiles.get(p.userId)!.nickname}</span>}
                  <span>{formatDateTime(p.createdAt)}</span>
                  {p.commentCount > 0 && <span>댓글 {p.commentCount}</span>}
                </span>
              </span>
            </>
          );
          return (
            <li key={p.id}>
              {p.locked ? (
                <div className="board-item locked">{inner}</div>
              ) : (
                <Link href={`/board/${p.id}`} className="board-item">
                  {inner}
                </Link>
              )}
            </li>
          );
        })}
      </ul>

      <Link href="/board/new" className="board-fab" aria-label="글쓰기">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 5v14M5 12h14" />
        </svg>
      </Link>
    </>
  );
}
