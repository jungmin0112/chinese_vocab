/**
 * 친구와 랭킹 (설계문서 21절 ②). 저장은 Supabase friendships 표와 DB 함수,
 * 개발 중 화면 확인(NEXT_PUBLIC_FAKE_DB=1)은 가짜 친구와 가짜 기록.
 * 권한 규칙은 DB(supabase/migrations/20261209000001_friends_ranking.sql)가 지킨다.
 */
import { createClient } from "./supabase/client";
import { FAKE_MODE, FAKE_USER } from "./fake-mode";
import { getProfileDb, type AvatarKind, type PublicProfile } from "./profile";

export type Scope = "friends" | "class";
export type Period = "day" | "week" | "month" | "streak";
export type FriendKind = "friend" | "incoming" | "outgoing";
export type RequestResult = "sent" | "accepted" | "already" | "pending" | "self" | "not_found";

export const SCOPES: { id: Scope; label: string }[] = [
  { id: "friends", label: "친구" },
  { id: "class", label: "우리 반" },
];
export const PERIODS: { id: Period; label: string }[] = [
  { id: "day", label: "일간" },
  { id: "week", label: "주간" },
  { id: "month", label: "월간" },
  { id: "streak", label: "연속" },
];

export interface Friend extends PublicProfile {
  kind: FriendKind;
}

export interface RankEntry extends PublicProfile {
  value: number;
}

export interface RankedEntry extends RankEntry {
  rank: number;
  me: boolean;
}

/** 친구 코드 모양: 영문 3자-숫자 3자. 하이픈 없이 써도, 소문자로 써도 받는다. */
export function normalizeCode(raw: string): string | null {
  const s = raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const m = /^([A-Z]{3})([0-9]{3})$/.exec(s);
  return m ? `${m[1]}-${m[2]}` : null;
}

/** 값이 큰 순. 같은 값은 같은 순위(1, 1, 3). 같은 값 안에서는 나를 먼저, 그다음 닉네임 순. */
export function rankEntries(rows: RankEntry[], meId: string): RankedEntry[] {
  const sorted = [...rows].sort(
    (a, b) =>
      b.value - a.value ||
      Number(b.userId === meId) - Number(a.userId === meId) ||
      a.nickname.localeCompare(b.nickname, "ko"),
  );
  let rank = 0;
  return sorted.map((r, i) => {
    if (i === 0 || r.value !== sorted[i - 1].value) rank = i + 1;
    return { ...r, rank, me: r.userId === meId };
  });
}

export const VALUE_UNIT: Record<Period, string> = { day: "문제", week: "문제", month: "문제", streak: "일" };

export const REQUEST_TEXT: Record<RequestResult, string> = {
  sent: "친구 요청을 보냈습니다.",
  accepted: "상대도 요청을 보냈었기에 바로 친구가 되었습니다.",
  already: "이미 친구입니다.",
  pending: "이미 요청을 보냈습니다. 상대가 수락하기를 기다려 주십시오.",
  self: "내 친구 코드입니다.",
  not_found: "그 코드의 사용자가 없습니다.",
};

/* ---------- 저장소 ---------- */

export interface SocialDb {
  find(code: string): Promise<PublicProfile | null>;
  request(code: string): Promise<RequestResult>;
  respond(userId: string, accept: boolean): Promise<void>;
  remove(userId: string): Promise<void>;
  friends(): Promise<Friend[]>;
  ranking(scope: Scope, period: Period): Promise<RankEntry[]>;
}

let sdb: SocialDb | null = null;
export function getSocialDb(): SocialDb {
  if (!sdb) sdb = FAKE_MODE ? createFakeSocialDb() : createSupabaseSocialDb();
  return sdb;
}

interface Row {
  user_id: string;
  nickname: string;
  avatar_kind: AvatarKind;
  avatar_icon: number | null;
  avatar_path: string | null;
}

function check<T>(res: { data: T; error: unknown }): T {
  if (res.error) throw res.error;
  return res.data;
}

function createSupabaseSocialDb(): SocialDb {
  const sb = createClient();
  const pub = (r: Row): PublicProfile => ({
    userId: r.user_id,
    nickname: r.nickname,
    avatarKind: r.avatar_kind,
    avatarIcon: r.avatar_icon,
    avatarUrl: r.avatar_kind === "photo" && r.avatar_path ? sb.storage.from("avatars").getPublicUrl(r.avatar_path).data.publicUrl : null,
  });
  return {
    async find(code) {
      const rows = check(await sb.rpc("find_by_friend_code", { p_code: code })) as Row[];
      return rows[0] ? pub(rows[0]) : null;
    },
    async request(code) {
      return check(await sb.rpc("send_friend_request", { p_code: code })) as RequestResult;
    },
    async respond(userId, accept) {
      check(await sb.rpc("respond_friend_request", { p_requester: userId, p_accept: accept }));
    },
    async remove(userId) {
      check(await sb.rpc("remove_friend", { p_other: userId }));
    },
    async friends() {
      const rows = check(await sb.rpc("my_friends")) as (Row & { kind: FriendKind })[];
      return rows.map((r) => ({ ...pub(r), kind: r.kind }));
    },
    async ranking(scope, period) {
      const rows = check(await sb.rpc("ranking", { p_scope: scope, p_period: period })) as (Row & { value: number })[];
      return rows.map((r) => ({ ...pub(r), value: r.value }));
    },
  };
}

/* 가짜 저장소: 화면 확인용 친구 10명. 친구 코드 ABC-123은 찾기 시험용(요청하면 보낸 요청으로 들어간다). */
const FAKE_KEY = "fakeSocial";
const FAKE_PEOPLE: (PublicProfile & { code: string; stats: Record<Period, number> })[] = [
  ["u-mina", "졸린 판다", 0, "MNA-101", [12, 84, 310, 12]],
  ["u-seo", "서연", null, "SEO-202", [30, 120, 280, 5]],
  ["u-hoon", "용감한 호랑이", 1, "HUN-303", [5, 61, 199, 21]],
  ["u-jin", "진", 7, "JIN-404", [0, 45, 150, 0]],
  ["u-ara", "반짝이는 여우", 2, "ARA-505", [18, 40, 98, 3]],
  ["u-woo", "우현", null, "WOO-606", [9, 33, 120, 2]],
  ["u-yul", "느긋한 수달", 11, "YUL-707", [0, 20, 64, 1]],
  ["u-dan", "다은", 3, "DAN-808", [4, 12, 40, 0]],
  ["u-ho", "웃는 펭귄", 7, "HOO-909", [2, 9, 22, 1]],
  ["u-new", "새 친구", 9, "ABC-123", [0, 0, 0, 0]],
].map(([userId, nickname, icon, code, s]) => ({
  userId: userId as string,
  nickname: nickname as string,
  avatarKind: icon === null ? "none" : "icon",
  avatarIcon: icon as number | null,
  avatarUrl: null,
  code: code as string,
  stats: { day: (s as number[])[0], week: (s as number[])[1], month: (s as number[])[2], streak: (s as number[])[3] },
}));

function createFakeSocialDb(): SocialDb {
  type Store = Record<string, FriendKind>;
  const read = (): Store => {
    try {
      const raw = window.localStorage.getItem(FAKE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // 무시
    }
    const seed: Store = {};
    FAKE_PEOPLE.slice(0, 8).forEach((p) => (seed[p.userId] = "friend"));
    seed["u-ho"] = "incoming";
    write(seed);
    return seed;
  };
  const write = (s: Store) => window.localStorage.setItem(FAKE_KEY, JSON.stringify(s));
  const strip = ({ code: _c, stats: _s, ...p }: (typeof FAKE_PEOPLE)[number]): PublicProfile => p;
  return {
    async find(code) {
      const p = FAKE_PEOPLE.find((x) => x.code === code);
      if (p) return strip(p);
      const me = await getProfileDb().mine();
      return me && me.friendCode === code ? me : null;
    },
    async request(code) {
      const me = await getProfileDb().mine();
      if (me?.friendCode === code) return "self";
      const p = FAKE_PEOPLE.find((x) => x.code === code);
      if (!p) return "not_found";
      const s = read();
      if (s[p.userId] === "friend") return "already";
      if (s[p.userId] === "outgoing") return "pending";
      const result: RequestResult = s[p.userId] === "incoming" ? "accepted" : "sent";
      s[p.userId] = result === "accepted" ? "friend" : "outgoing";
      write(s);
      return result;
    },
    async respond(userId, accept) {
      const s = read();
      if (accept) s[userId] = "friend";
      else delete s[userId];
      write(s);
    },
    async remove(userId) {
      const s = read();
      delete s[userId];
      write(s);
    },
    async friends() {
      const s = read();
      return FAKE_PEOPLE.filter((p) => s[p.userId]).map((p) => ({ ...strip(p), kind: s[p.userId] }));
    },
    async ranking(scope, period) {
      const s = read();
      const me = await getProfileDb().mine();
      const days = await getProfileDb().studyDays();
      const { correctSums, streakOf } = await import("./profile");
      const today = new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10);
      const sums = correctSums(days, today);
      const mine = period === "streak" ? streakOf(days, today).count : sums[period];
      const mates = scope === "class" ? (await import("./classes")).fakeClassmates() : [];
      const others = scope === "class" ? FAKE_PEOPLE.filter((p) => mates.includes(p.userId)) : FAKE_PEOPLE.filter((p) => s[p.userId] === "friend");
      const rows: RankEntry[] = others.map((p) => ({ ...strip(p), value: p.stats[period] }));
      if (me) rows.push({ ...me, value: mine });
      else rows.push({ userId: FAKE_USER.id, nickname: "나", avatarKind: "none", avatarIcon: null, avatarUrl: null, value: mine });
      return rows;
    },
  };
}
