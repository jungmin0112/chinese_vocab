/**
 * 프로필과 학습 기록 (설계문서 21절 ①). 저장은 Supabase profiles·study_days 표와 Storage avatars,
 * 개발 중 화면 확인(NEXT_PUBLIC_FAKE_DB=1)은 브라우저 localStorage 가짜 저장소.
 * 권한 규칙은 DB(supabase/migrations/20261209000000_profiles.sql)가 지킨다.
 */
import { createClient } from "./supabase/client";
import { FAKE_MODE, FAKE_USER } from "./fake-mode";

export type AvatarKind = "none" | "icon" | "photo";

/** 남에게도 보이는 부분 */
export interface PublicProfile {
  userId: string;
  nickname: string;
  avatarKind: AvatarKind;
  avatarIcon: number | null;
  /** 사진 주소(바로 그릴 수 있는 URL) */
  avatarUrl: string | null;
}

export interface Profile extends PublicProfile {
  friendCode: string;
  /** Storage 안의 파일 경로(<user id>/<파일>) */
  avatarPath: string | null;
}

export interface StudyDay {
  day: string; // YYYY-MM-DD (한국 날짜)
  answered: number;
  correct: number;
  finished: number;
}

export const NICK_MIN = 2;
export const NICK_MAX = 12;

/** 닉네임 검사: 문제가 있으면 안내 문구, 없으면 null */
export function nicknameError(raw: string): string | null {
  // DB의 char_length와 같게 글자(코드 포인트) 단위로 센다
  const n = [...raw.trim()].length;
  if (n < NICK_MIN) return `닉네임은 ${NICK_MIN}자 이상이어야 합니다.`;
  if (n > NICK_MAX) return `닉네임은 ${NICK_MAX}자까지 쓸 수 있습니다.`;
  return null;
}

/* ---------- 랜덤 닉네임 (12/9 정민) ---------- */

const ADJECTIVES = [
  "용감한", "졸린", "배고픈", "똑똑한", "느긋한", "부지런한", "수줍은", "신나는", "엉뚱한", "씩씩한",
  "다정한", "날쌘", "귀여운", "멋진", "조용한", "명랑한", "꼼꼼한", "행복한", "든든한", "반짝이는",
  "호기심 많은", "열공하는", "춤추는", "노래하는", "웃는",
];
const ANIMALS = [
  "판다", "호랑이", "여우", "토끼", "곰", "코알라", "개구리", "펭귄", "고양이", "강아지",
  "사자", "용", "다람쥐", "수달", "부엉이", "햄스터", "돌고래", "고래", "거북이", "기린",
  "참새", "오리", "사슴", "너구리", "알파카",
];

export function randomNickname(rng: () => number = Math.random): string {
  for (;;) {
    const a = ADJECTIVES[Math.floor(rng() * ADJECTIVES.length)];
    const b = ANIMALS[Math.floor(rng() * ANIMALS.length)];
    const name = `${a} ${b}`;
    if (name.length <= NICK_MAX) return name;
  }
}

/* ---------- 아이콘 ---------- */

/** 고를 수 있는 아이콘: 그림 문자와 바탕색. 번호(avatar_icon)는 이 순서이므로 바꾸지 말고 뒤에만 더한다. */
export const AVATAR_ICONS: { emoji: string; bg: string; label: string }[] = [
  { emoji: "🐼", bg: "#d7f5c4", label: "판다" },
  { emoji: "🐯", bg: "#ffe2b8", label: "호랑이" },
  { emoji: "🦊", bg: "#ffd6c2", label: "여우" },
  { emoji: "🐰", bg: "#ffdbe9", label: "토끼" },
  { emoji: "🐻", bg: "#ead9c8", label: "곰" },
  { emoji: "🐨", bg: "#dfe5ee", label: "코알라" },
  { emoji: "🐸", bg: "#d4f2d0", label: "개구리" },
  { emoji: "🐧", bg: "#d3ecfb", label: "펭귄" },
  { emoji: "🐱", bg: "#fff1bf", label: "고양이" },
  { emoji: "🐶", bg: "#f6e3cc", label: "강아지" },
  { emoji: "🦁", bg: "#ffe8a8", label: "사자" },
  { emoji: "🐲", bg: "#cdf1e4", label: "용" },
];

/* ---------- 학습 기록 계산 ---------- */

const DAY_MS = 86_400_000;
function addDays(day: string, n: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);
}

/** 그날이 연속 학습으로 인정되는가: 퀴즈 한 판을 끝까지 풀었을 때 (12/9 정민) */
export const countsForStreak = (d: StudyDay | undefined) => !!d && d.finished > 0;

/**
 * 연속 학습 일수. 오늘 인정되면 오늘까지, 아직이면 어제까지 이어진 날 수.
 * todayDone은 오늘이 이미 인정되었는지(홈에서 불꽃을 흐리게 할지).
 */
export function streakOf(days: StudyDay[], today: string): { count: number; todayDone: boolean } {
  const byDay = new Map(days.map((d) => [d.day, d]));
  const todayDone = countsForStreak(byDay.get(today));
  let day = todayDone ? today : addDays(today, -1);
  let count = 0;
  while (countsForStreak(byDay.get(day))) {
    count++;
    day = addDays(day, -1);
  }
  return { count, todayDone };
}

/** 이번 주 월요일 (한국 날짜) */
export function weekStart(today: string): string {
  const dow = new Date(`${today}T00:00:00Z`).getUTCDay(); // 0=일
  return addDays(today, -((dow + 6) % 7));
}

/** 오늘·이번 주(월요일부터)·이번 달 맞힌 문제 수 */
export function correctSums(days: StudyDay[], today: string): { day: number; week: number; month: number } {
  const ws = weekStart(today);
  const ms = `${today.slice(0, 7)}-01`;
  let day = 0;
  let week = 0;
  let month = 0;
  for (const d of days) {
    if (d.day > today) continue;
    if (d.day === today) day += d.correct;
    if (d.day >= ws) week += d.correct;
    if (d.day >= ms) month += d.correct;
  }
  return { day, week, month };
}

/** 학습 기록에 한 문제를 더한다(화면에 바로 보이도록 메모리 쪽 계산). */
export function addStudy(days: StudyDay[], today: string, correct: boolean, finished: boolean): StudyDay[] {
  const found = days.find((d) => d.day === today);
  const base = found ?? { day: today, answered: 0, correct: 0, finished: 0 };
  const next = {
    ...base,
    answered: base.answered + 1,
    correct: base.correct + (correct ? 1 : 0),
    finished: base.finished + (finished ? 1 : 0),
  };
  return found ? days.map((d) => (d.day === today ? next : d)) : [...days, next];
}

/* ---------- 사진 줄이기 ---------- */

export const PHOTO_SIZE = 256;

/** 고른 사진을 가운데 정사각형으로 잘라 256px로 줄인다. */
export async function shrinkPhoto(file: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = PHOTO_SIZE;
  canvas.height = PHOTO_SIZE;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, PHOTO_SIZE, PHOTO_SIZE);
  bitmap.close?.();
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/webp", 0.85));
  if (blob && blob.type === "image/webp") return blob;
  // webp를 못 만드는 브라우저
  const jpeg = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.85));
  if (!jpeg) throw new Error("사진을 줄이지 못했습니다.");
  return jpeg;
}

/* ---------- 저장소 ---------- */

export interface ProfileDb {
  /** 내 프로필. 아직 없으면 null. 표가 아직 없으면(마이그레이션 전) 오류 */
  mine(): Promise<Profile | null>;
  create(nickname: string): Promise<Profile>;
  update(fields: { nickname?: string; avatarKind?: AvatarKind; avatarIcon?: number | null }): Promise<Profile>;
  /** 사진을 올리고 프로필을 사진으로 바꾼다. 이전 사진 파일은 지운다. */
  setPhoto(photo: Blob): Promise<Profile>;
  /** 사진 파일 지우기(탈퇴 전에 부른다) */
  removePhotoFile(): Promise<void>;
  studyDays(): Promise<StudyDay[]>;
  recordStudy(correct: boolean, finished: boolean): Promise<void>;
  publicProfiles(ids: string[]): Promise<Map<string, PublicProfile>>;
}

let pdb: ProfileDb | null = null;
export function getProfileDb(): ProfileDb {
  if (!pdb) pdb = FAKE_MODE ? createFakeProfileDb() : createSupabaseProfileDb();
  return pdb;
}

interface ProfileRow {
  user_id: string;
  nickname: string;
  avatar_kind: AvatarKind;
  avatar_icon: number | null;
  avatar_path: string | null;
  friend_code?: string;
}

const COLS = "user_id, nickname, avatar_kind, avatar_icon, avatar_path, friend_code";

function check<T>(res: { data: T; error: unknown }): T {
  if (res.error) throw res.error;
  return res.data;
}

function createSupabaseProfileDb(): ProfileDb {
  const sb = createClient();
  const url = (path: string | null) => (path ? sb.storage.from("avatars").getPublicUrl(path).data.publicUrl : null);
  const pub = (r: ProfileRow): PublicProfile => ({
    userId: r.user_id,
    nickname: r.nickname,
    avatarKind: r.avatar_kind,
    avatarIcon: r.avatar_icon,
    avatarUrl: r.avatar_kind === "photo" ? url(r.avatar_path) : null,
  });
  const full = (r: ProfileRow): Profile => ({ ...pub(r), friendCode: r.friend_code ?? "", avatarPath: r.avatar_path });
  const me = async () => {
    const { data } = await sb.auth.getUser();
    if (!data.user) throw new Error("not signed in");
    return data.user.id;
  };
  async function mine() {
    const row = check(await sb.from("profiles").select(COLS).maybeSingle()) as ProfileRow | null;
    return row ? full(row) : null;
  }
  async function update(fields: Record<string, unknown>) {
    const uid = await me();
    const row = check(await sb.from("profiles").update(fields).eq("user_id", uid).select(COLS).single()) as ProfileRow;
    return full(row);
  }
  return {
    mine,
    async create(nickname) {
      const row = check(await sb.from("profiles").insert({ nickname: nickname.trim() }).select(COLS).single()) as ProfileRow;
      return full(row);
    },
    update(fields) {
      const row: Record<string, unknown> = {};
      if (fields.nickname !== undefined) row.nickname = fields.nickname.trim();
      if (fields.avatarKind !== undefined) row.avatar_kind = fields.avatarKind;
      if (fields.avatarIcon !== undefined) row.avatar_icon = fields.avatarIcon;
      return update(row);
    },
    async setPhoto(photo) {
      const uid = await me();
      const old = (await mine())?.avatarPath ?? null;
      const ext = photo.type === "image/webp" ? "webp" : "jpg";
      const path = `${uid}/${Date.now().toString(36)}.${ext}`;
      check(await sb.storage.from("avatars").upload(path, photo, { contentType: photo.type, cacheControl: "31536000" }));
      const next = await update({ avatar_kind: "photo", avatar_path: path });
      if (old && old !== path) await sb.storage.from("avatars").remove([old]).catch(() => {});
      return next;
    },
    async removePhotoFile() {
      const uid = await me();
      const listed = await sb.storage.from("avatars").list(uid);
      if (listed.error) throw listed.error;
      if (listed.data?.length) check(await sb.storage.from("avatars").remove(listed.data.map((f) => `${uid}/${f.name}`)));
    },
    async studyDays() {
      // 연속 일수가 길어도 잘리지 않게 모두 읽는다(한 번에 1000행씩)
      const rows: StudyDay[] = [];
      for (let from = 0; ; from += 1000) {
        const page = check(
          await sb.from("study_days").select("day, answered, correct, finished").order("day").range(from, from + 999),
        ) as StudyDay[];
        rows.push(...page);
        if (page.length < 1000) return rows;
      }
    },
    async recordStudy(correct, finished) {
      check(await sb.rpc("record_study", { p_correct: correct, p_finished: finished }));
    },
    async publicProfiles(ids) {
      const uniq = [...new Set(ids.filter(Boolean))];
      if (uniq.length === 0) return new Map();
      const rows = check(await sb.rpc("public_profiles", { p_ids: uniq })) as ProfileRow[];
      return new Map(rows.map((r) => [r.user_id, pub(r)]));
    },
  };
}

/* 가짜 저장소: 화면 확인용. 사진은 data URL로 둔다. 게시판 가짜 글쓴이 몇 명의 프로필을 미리 넣는다. */
const FAKE_KEY = "fakeProfile";
interface FakeStore {
  profile: (Profile & { photoData?: string }) | null;
  days: StudyDay[];
}
const FAKE_OTHERS: PublicProfile[] = [
  { userId: "u-mina", nickname: "졸린 판다", avatarKind: "icon", avatarIcon: 0, avatarUrl: null },
  { userId: "u-seo", nickname: "서연", avatarKind: "none", avatarIcon: null, avatarUrl: null },
];
function createFakeProfileDb(): ProfileDb {
  const read = (): FakeStore => {
    try {
      const raw = window.localStorage.getItem(FAKE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // 무시
    }
    return { profile: null, days: [] };
  };
  const write = (s: FakeStore) => window.localStorage.setItem(FAKE_KEY, JSON.stringify(s));
  const today = () => new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10);
  const out = (p: FakeStore["profile"]): Profile | null => {
    if (!p) return null;
    const { photoData, ...rest } = p;
    return { ...rest, avatarUrl: p.avatarKind === "photo" ? (photoData ?? null) : null };
  };
  return {
    async mine() {
      return out(read().profile);
    },
    async create(nickname) {
      const s = read();
      s.profile = {
        userId: FAKE_USER.id,
        nickname: nickname.trim(),
        avatarKind: "none",
        avatarIcon: null,
        avatarUrl: null,
        avatarPath: null,
        friendCode: "KXM-482",
      };
      write(s);
      return out(s.profile)!;
    },
    async update(fields) {
      const s = read();
      if (!s.profile) throw new Error("no profile");
      if (fields.nickname !== undefined) s.profile.nickname = fields.nickname.trim();
      if (fields.avatarKind !== undefined) s.profile.avatarKind = fields.avatarKind;
      if (fields.avatarIcon !== undefined) s.profile.avatarIcon = fields.avatarIcon;
      write(s);
      return out(s.profile)!;
    },
    async setPhoto(photo) {
      const s = read();
      if (!s.profile) throw new Error("no profile");
      const data = await new Promise<string>((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(r.result as string);
        r.onerror = () => reject(r.error);
        r.readAsDataURL(photo);
      });
      s.profile = { ...s.profile, avatarKind: "photo", avatarPath: `${FAKE_USER.id}/photo`, photoData: data };
      write(s);
      return out(s.profile)!;
    },
    async removePhotoFile() {
      const s = read();
      if (s.profile) delete s.profile.photoData;
      write(s);
    },
    async studyDays() {
      return read().days;
    },
    async recordStudy(correct, finished) {
      const s = read();
      s.days = addStudy(s.days, today(), correct, finished);
      write(s);
    },
    async publicProfiles(ids) {
      const mine = out(read().profile);
      const all = mine ? [...FAKE_OTHERS, mine] : FAKE_OTHERS;
      return new Map(all.filter((p) => ids.includes(p.userId)).map((p) => [p.userId, p]));
    },
  };
}
