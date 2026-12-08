/**
 * 기능 수정 및 제안 요청 게시판 (2026-12-08). 저장은 Supabase board_posts·board_comments 표,
 * 개발 중 화면 확인(NEXT_PUBLIC_FAKE_DB=1)은 브라우저 localStorage 가짜 저장소.
 * 권한 규칙은 DB(supabase/migrations/20261208000000_board.sql)가 지키고, 여기서는 화면에 쓸 값만 다룬다.
 */
import { createClient } from "./supabase/client";
import { FAKE_MODE, FAKE_USER } from "./fake-mode";

export type Category = "bug" | "idea" | "etc";
export type Status = "received" | "in_progress" | "done";

export const CATEGORIES: { id: Category; label: string }[] = [
  { id: "bug", label: "버그 제보" },
  { id: "idea", label: "기능 제안" },
  { id: "etc", label: "기타" },
];
export const CATEGORY_LABEL: Record<Category, string> = { bug: "버그 제보", idea: "기능 제안", etc: "기타" };
export const STATUSES: { id: Status; label: string }[] = [
  { id: "received", label: "접수" },
  { id: "in_progress", label: "처리 중" },
  { id: "done", label: "완료" },
];
export const STATUS_LABEL: Record<Status, string> = { received: "접수", in_progress: "처리 중", done: "완료" };

export interface Post {
  id: string;
  userId: string;
  authorTag: string;
  category: Category;
  isPrivate: boolean;
  status: Status;
  title: string;
  body: string;
  createdAt: string;
  editedAt: string | null;
  commentCount: number;
  /** 남의 비공개 글: 제목·본문이 비어 있다 */
  locked: boolean;
}

export interface Comment {
  id: string;
  postId: string;
  userId: string;
  authorTag: string;
  isAdmin: boolean;
  body: string;
  createdAt: string;
}

export interface PostInput {
  category: Category;
  isPrivate: boolean;
  title: string;
  body: string;
}

export const TITLE_MAX = 100;
export const BODY_MAX = 5000;
export const COMMENT_MAX = 2000;

export interface BoardDb {
  isAdmin(): Promise<boolean>;
  list(): Promise<Post[]>;
  get(id: string): Promise<Post | null>;
  create(input: PostInput): Promise<string>;
  update(id: string, input: PostInput): Promise<void>;
  setStatus(id: string, status: Status): Promise<void>;
  remove(id: string): Promise<void>;
  comments(postId: string): Promise<Comment[]>;
  addComment(postId: string, body: string): Promise<void>;
  removeComment(id: string): Promise<void>;
}

/* ---------- 화면 도우미 ---------- */

/** 아바타 색: 사람마다 정해진 색(아이디로 고른다). 흰 글씨가 잘 보이는 진한 색만. */
const AVATAR_COLORS = ["#e5484d", "#f76b15", "#d6a000", "#30a46c", "#12a594", "#0090ff", "#3e63dd", "#8e4ec6", "#d6409f", "#6e56cf"];
export function avatarColor(userId: string): string {
  let h = 0;
  for (let i = 0; i < userId.length; i++) h = (h * 31 + userId.charCodeAt(i)) >>> 0;
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
}
/** 아바타 글자: 이메일 앞 두 글자(영문은 첫 글자만 대문자). 닉네임 기능 전까지 쓴다. */
export function avatarText(tag: string): string {
  const t = tag.trim();
  if (!t) return "?";
  return t.charAt(0).toUpperCase() + t.slice(1, 2).toLowerCase();
}

/** 작성 일시: 2026.12.08 08:26 (한국 시간) */
export function formatDateTime(iso: string): string {
  const d = new Date(new Date(iso).getTime() + 9 * 3600 * 1000);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}.${p(d.getUTCMonth() + 1)}.${p(d.getUTCDate())} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`;
}

/** 목록 미리보기: 마크다운 기호를 빼고 한 줄로 */
export function plainPreview(md: string): string {
  return md
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/^\s{0,3}(#{1,6}|>|[-*+]|\d+\.)\s+/gm, "")
    .replace(/[*_~`]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/* ---------- 저장소 ---------- */

let db: BoardDb | null = null;
export function getBoardDb(): BoardDb {
  if (!db) db = FAKE_MODE ? createFakeBoardDb() : createSupabaseBoardDb();
  return db;
}

interface PostRow {
  id: string;
  /** 남의 비공개 글이면 null */
  user_id: string | null;
  author_tag: string;
  category: Category;
  is_private: boolean;
  status: Status;
  title: string;
  body: string;
  created_at: string;
  edited_at: string | null;
  comment_count?: number;
  locked?: boolean;
}
const postFromRow = (r: PostRow): Post => ({
  id: r.id,
  userId: r.user_id ?? "",
  authorTag: r.author_tag,
  category: r.category,
  isPrivate: r.is_private,
  status: r.status,
  title: r.title,
  body: r.body,
  createdAt: r.created_at,
  editedAt: r.edited_at,
  commentCount: r.comment_count ?? 0,
  locked: r.locked ?? false,
});

function check<T>(res: { data: T; error: unknown }): T {
  if (res.error) throw res.error;
  return res.data;
}

function createSupabaseBoardDb(): BoardDb {
  const sb = createClient();
  return {
    async isAdmin() {
      const { data, error } = await sb.rpc("is_app_admin");
      return !error && data === true;
    },
    async list() {
      return (check(await sb.rpc("board_list")) as PostRow[]).map(postFromRow);
    },
    async get(id) {
      const row = check(await sb.from("board_posts").select("*").eq("id", id).maybeSingle()) as PostRow | null;
      return row ? postFromRow(row) : null;
    },
    async create(input) {
      const row = check(
        await sb
          .from("board_posts")
          .insert({ category: input.category, is_private: input.isPrivate, title: input.title, body: input.body })
          .select("id")
          .single(),
      ) as { id: string };
      return row.id;
    },
    async update(id, input) {
      check(
        await sb
          .from("board_posts")
          .update({ category: input.category, is_private: input.isPrivate, title: input.title, body: input.body })
          .eq("id", id),
      );
    },
    async setStatus(id, status) {
      check(await sb.from("board_posts").update({ status }).eq("id", id));
    },
    async remove(id) {
      check(await sb.from("board_posts").delete().eq("id", id));
    },
    async comments(postId) {
      const rows = check(
        await sb.from("board_comments").select("*").eq("post_id", postId).order("created_at", { ascending: true }),
      ) as { id: string; post_id: string; user_id: string; author_tag: string; is_admin: boolean; body: string; created_at: string }[];
      return rows.map((r) => ({
        id: r.id,
        postId: r.post_id,
        userId: r.user_id,
        authorTag: r.author_tag,
        isAdmin: r.is_admin,
        body: r.body,
        createdAt: r.created_at,
      }));
    },
    async addComment(postId, body) {
      check(await sb.from("board_comments").insert({ post_id: postId, body }));
    },
    async removeComment(id) {
      check(await sb.from("board_comments").delete().eq("id", id));
    },
  };
}

/* 가짜 저장소: 화면 확인용. 가짜 사용자를 개발자로 본다. 다른 사람 글 몇 개를 미리 넣어 둔다. */
const FAKE_KEY = "fakeBoard";
interface FakeStore {
  posts: Omit<Post, "commentCount" | "locked">[];
  comments: Comment[];
}
function fakeSeed(): FakeStore {
  const t = (h: number) => new Date(Date.now() - h * 3600 * 1000).toISOString();
  return {
    posts: [
      { id: "p1", userId: "u-mina", authorTag: "mi", category: "bug", isPrivate: false, status: "in_progress", title: "쓰기 칸이 가끔 안 지워집니다", body: "# 증상\n퀴즈에서 **지우기**를 눌러도 획이 남아 있습니다.\n\n- 기기: 갤럭시 S23\n- 화면: 퀴즈 > 간화자 쓰기", createdAt: t(20), editedAt: null },
      { id: "p2", userId: "u-hoon", authorTag: "ho", category: "etc", isPrivate: true, status: "received", title: "비공개 문의", body: "계정 관련 문의입니다.", createdAt: t(8), editedAt: null },
      { id: "p3", userId: "u-seo", authorTag: "se", category: "idea", isPrivate: false, status: "done", title: "단원별 진도율을 보여 주면 좋겠습니다", body: "단원 카드에 외운 단어 비율이 나오면 좋겠습니다.", createdAt: t(50), editedAt: t(45) },
    ],
    comments: [
      { id: "c1", postId: "p1", userId: FAKE_USER.id, authorTag: "fa", isAdmin: true, body: "확인했습니다. 이번 주 안에 고치겠습니다.", createdAt: t(18) },
    ],
  };
}
function createFakeBoardDb(): BoardDb {
  const read = (): FakeStore => {
    try {
      const raw = window.localStorage.getItem(FAKE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // 무시
    }
    const s = fakeSeed();
    write(s);
    return s;
  };
  const write = (s: FakeStore) => window.localStorage.setItem(FAKE_KEY, JSON.stringify(s));
  const uid = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;
  const me = FAKE_USER.id;
  const tag = FAKE_USER.email.slice(0, 2);
  // 개발자가 아닌 사람으로 보기: localStorage fakeBoardAdmin = "0"
  const admin = () => window.localStorage.getItem("fakeBoardAdmin") !== "0";
  const withCount = (s: FakeStore, p: FakeStore["posts"][number]): Post => {
    const locked = p.isPrivate && p.userId !== me && !admin();
    return {
      ...p,
      userId: locked ? "" : p.userId,
      authorTag: locked ? "" : p.authorTag,
      title: locked ? "" : p.title,
      body: locked ? "" : p.body,
      commentCount: locked ? 0 : s.comments.filter((c) => c.postId === p.id).length,
      locked,
    };
  };
  return {
    async isAdmin() {
      return admin();
    },
    async list() {
      const s = read();
      return s.posts.map((p) => withCount(s, p)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },
    async get(id) {
      const s = read();
      const p = s.posts.find((x) => x.id === id);
      if (!p) return null;
      const post = withCount(s, p);
      return post.locked ? null : post;
    },
    async create(input) {
      const s = read();
      const id = uid();
      s.posts.push({ id, userId: me, authorTag: tag, status: "received", createdAt: new Date().toISOString(), editedAt: null, ...input });
      write(s);
      return id;
    },
    async update(id, input) {
      const s = read();
      s.posts = s.posts.map((p) => (p.id === id ? { ...p, ...input, editedAt: new Date().toISOString() } : p));
      write(s);
    },
    async setStatus(id, status) {
      const s = read();
      s.posts = s.posts.map((p) => (p.id === id ? { ...p, status } : p));
      write(s);
    },
    async remove(id) {
      const s = read();
      s.posts = s.posts.filter((p) => p.id !== id);
      s.comments = s.comments.filter((c) => c.postId !== id);
      write(s);
    },
    async comments(postId) {
      return read().comments.filter((c) => c.postId === postId);
    },
    async addComment(postId, body) {
      const s = read();
      s.comments.push({ id: uid(), postId, userId: me, authorTag: tag, isAdmin: admin(), body, createdAt: new Date().toISOString() });
      write(s);
    },
    async removeComment(id) {
      const s = read();
      s.comments = s.comments.filter((c) => c.id !== id);
      write(s);
    },
  };
}
