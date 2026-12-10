/**
 * 선생님·수업반 (설계문서 21절 ③ 1단계). 저장은 Supabase classes·teachers 표와 DB 함수,
 * 개발 중 화면 확인(NEXT_PUBLIC_FAKE_DB=1)은 localStorage 가짜 저장소.
 * 권한 규칙은 DB(supabase/migrations/20261210000000_classes.sql)가 지킨다.
 */
import { createClient } from "./supabase/client";
import { FAKE_MODE, FAKE_USER } from "./fake-mode";
import { getProfileDb, type AvatarKind, type PublicProfile } from "./profile";

export type SetTeacherResult = "added" | "removed" | "already" | "not_teacher" | "not_found" | "forbidden";
export type JoinResult = "joined" | "updated" | "not_found" | "wrong_password" | "too_many" | "no_profile" | "invalid";

export interface TeacherRow {
  userId: string;
  email: string;
  nickname: string | null;
  classCount: number;
}

export interface ClassInfo {
  id: string;
  name: string;
  joinCode: string;
  studentCount: number;
  createdAt: string;
}

export interface Student extends PublicProfile {
  studentNo: string | null;
  realName: string | null;
  dayCorrect: number;
  weekCorrect: number;
  monthCorrect: number;
  monthAnswered: number;
  streak: number;
  /** 많이 틀린 단어(간화자) 최대 3개 */
  wrongWords: string[];
}

export interface MyClass {
  classId: string;
  className: string;
  teacherNickname: string | null;
  studentNo: string | null;
  realName: string | null;
  memberCount: number;
}

export const CLASS_NAME_MAX = 30;
export const CLASS_PW_MIN = 4;
export const STUDENT_FIELD_MAX = 20;

/** 입장 코드: 영문 대문자·숫자 6자(헷갈리는 0·O·1·I 없음). 화면에는 ABC-DEF로 보인다. */
export function normalizeJoinCode(raw: string): string | null {
  const s = raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return /^[A-HJ-NP-Z2-9]{6}$/.test(s) ? s : null;
}
export function formatJoinCode(code: string): string {
  return code.length === 6 ? `${code.slice(0, 3)}-${code.slice(3)}` : code;
}

export const SET_TEACHER_TEXT: Record<SetTeacherResult, string> = {
  added: "선생님으로 지정했습니다.",
  removed: "선생님 지정을 해제했습니다.",
  already: "이미 선생님입니다.",
  not_teacher: "선생님이 아닙니다.",
  not_found: "그 이메일로 가입한 사용자가 없습니다.",
  forbidden: "관리자만 할 수 있습니다.",
};

export const JOIN_TEXT: Record<JoinResult, string> = {
  joined: "수업반에 등록했습니다.",
  updated: "학번과 이름을 고쳤습니다.",
  not_found: "그 입장 코드의 수업반이 없습니다.",
  wrong_password: "비밀번호가 맞지 않습니다.",
  too_many: "잘못 입력한 횟수가 많습니다. 1시간 뒤 다시 시도해 주십시오.",
  no_profile: "프로필을 먼저 만들어 주십시오.",
  invalid: "학번과 이름을 1~20자로 적어 주십시오.",
};

/* ---------- 저장소 ---------- */

export interface ClassDb {
  isTeacher(): Promise<boolean>;
  adminTeachers(): Promise<TeacherRow[]>;
  adminSetTeacher(email: string, on: boolean): Promise<SetTeacherResult>;
  createClass(name: string, password: string): Promise<string>;
  updateClass(id: string, name: string, password: string | null): Promise<void>;
  classes(): Promise<ClassInfo[]>;
  roster(classId: string): Promise<Student[]>;
  /** to가 null이면 반에서 뺀다(학번·이름도 지움) */
  moveStudent(userId: string, to: string | null): Promise<void>;
  join(code: string, password: string, studentNo: string, realName: string): Promise<JoinResult>;
  myClass(): Promise<MyClass | null>;
}

let cdb: ClassDb | null = null;
export function getClassDb(): ClassDb {
  if (!cdb) cdb = FAKE_MODE ? createFakeClassDb() : createSupabaseClassDb();
  return cdb;
}

function check<T>(res: { data: T; error: unknown }): T {
  if (res.error) throw res.error;
  return res.data;
}

interface RosterRow {
  user_id: string;
  student_no: string | null;
  real_name: string | null;
  nickname: string;
  avatar_kind: AvatarKind;
  avatar_icon: number | null;
  avatar_path: string | null;
  day_correct: number;
  week_correct: number;
  month_correct: number;
  month_answered: number;
  streak: number;
  wrong_words: string[] | null;
}

function createSupabaseClassDb(): ClassDb {
  const sb = createClient();
  return {
    async isTeacher() {
      return Boolean(check(await sb.rpc("is_teacher")));
    },
    async adminTeachers() {
      const rows = check(await sb.rpc("admin_teachers")) as { user_id: string; email: string; nickname: string | null; class_count: number }[];
      return rows.map((r) => ({ userId: r.user_id, email: r.email, nickname: r.nickname, classCount: r.class_count }));
    },
    async adminSetTeacher(email, on) {
      return check(await sb.rpc("admin_set_teacher", { p_email: email, p_on: on })) as SetTeacherResult;
    },
    async createClass(name, password) {
      return check(await sb.rpc("teacher_create_class", { p_name: name, p_password: password })) as string;
    },
    async updateClass(id, name, password) {
      check(await sb.rpc("teacher_update_class", { p_class: id, p_name: name, p_password: password }));
    },
    async classes() {
      const rows = check(await sb.rpc("teacher_classes")) as { id: string; name: string; join_code: string; student_count: number; created_at: string }[];
      return rows.map((r) => ({ id: r.id, name: r.name, joinCode: r.join_code, studentCount: r.student_count, createdAt: r.created_at }));
    },
    async roster(classId) {
      const rows = check(await sb.rpc("teacher_roster", { p_class: classId })) as RosterRow[];
      return rows.map((r) => ({
        userId: r.user_id,
        nickname: r.nickname,
        avatarKind: r.avatar_kind,
        avatarIcon: r.avatar_icon,
        avatarUrl: r.avatar_kind === "photo" && r.avatar_path ? sb.storage.from("avatars").getPublicUrl(r.avatar_path).data.publicUrl : null,
        studentNo: r.student_no,
        realName: r.real_name,
        dayCorrect: r.day_correct,
        weekCorrect: r.week_correct,
        monthCorrect: r.month_correct,
        monthAnswered: r.month_answered,
        streak: r.streak,
        wrongWords: r.wrong_words ?? [],
      }));
    },
    async moveStudent(userId, to) {
      check(await sb.rpc("teacher_move_student", { p_user: userId, p_to: to }));
    },
    async join(code, password, studentNo, realName) {
      return check(await sb.rpc("join_class", { p_code: code, p_password: password, p_student_no: studentNo, p_real_name: realName })) as JoinResult;
    },
    async myClass() {
      const rows = check(await sb.rpc("my_class")) as {
        class_id: string;
        class_name: string;
        teacher_nickname: string | null;
        student_no: string | null;
        real_name: string | null;
        member_count: number;
      }[];
      const r = rows[0];
      return r
        ? { classId: r.class_id, className: r.class_name, teacherNickname: r.teacher_nickname, studentNo: r.student_no, realName: r.real_name, memberCount: r.member_count }
        : null;
    },
  };
}

/*
 * 가짜 저장소. 기본은 관리자이자 선생님(localStorage fakeTeacher="0"이면 학생 화면).
 * 시험용 반 "2학년 A반"(입장 코드 ABCDEF, 비밀번호 1234)에 가짜 학생 6명이 있다.
 */
const FAKE_KEY = "fakeClasses";
interface FakeStore {
  teachers: { userId: string; email: string; nickname: string | null }[];
  classes: { id: string; name: string; joinCode: string; password: string; createdAt: string }[];
  /** userId → 소속 반과 학번·이름 */
  members: Record<string, { classId: string; studentNo: string; realName: string }>;
  fails: number;
}
const FAKE_STUDENTS: Omit<Student, "studentNo" | "realName">[] = [
  ["u-mina", "졸린 판다", 0, [12, 84, 310, 340, 12], ["学校", "老师", "朋友"]],
  ["u-seo", "서연", null, [30, 120, 280, 300, 5], ["电脑"]],
  ["u-hoon", "용감한 호랑이", 1, [5, 61, 199, 260, 21], ["喜欢", "觉得"]],
  ["u-jin", "진", 7, [0, 45, 150, 220, 0], []],
  ["u-ara", "반짝이는 여우", 2, [18, 40, 98, 150, 3], ["已经", "可能", "一定"]],
  ["u-woo", "우현", null, [9, 33, 120, 128, 2], ["认识"]],
].map(([userId, nickname, icon, s, wrong]) => {
  const n = s as number[];
  return {
    userId: userId as string,
    nickname: nickname as string,
    avatarKind: icon === null ? "none" : "icon",
    avatarIcon: icon as number | null,
    avatarUrl: null,
    dayCorrect: n[0],
    weekCorrect: n[1],
    monthCorrect: n[2],
    monthAnswered: n[3],
    streak: n[4],
    wrongWords: wrong as string[],
  };
});

function newCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
}

function createFakeClassDb(): ClassDb {
  const read = (): FakeStore => {
    try {
      const raw = window.localStorage.getItem(FAKE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // 무시
    }
    const seed: FakeStore = {
      teachers: [{ userId: FAKE_USER.id, email: FAKE_USER.email, nickname: null }],
      classes: [
        { id: "c-a", name: "2학년 A반", joinCode: "ABCDEF", password: "1234", createdAt: "2026-12-10T00:00:00Z" },
        { id: "c-b", name: "2학년 B반", joinCode: "GHJKLM", password: "1234", createdAt: "2026-12-10T00:01:00Z" },
      ],
      members: Object.fromEntries(
        FAKE_STUDENTS.map((s, i) => [s.userId, { classId: "c-a", studentNo: String(20101 + i), realName: ["김민아", "이서연", "박지훈", "최진", "정아라", "한우현"][i] }]),
      ),
      fails: 0,
    };
    write(seed);
    return seed;
  };
  const write = (s: FakeStore) => window.localStorage.setItem(FAKE_KEY, JSON.stringify(s));
  const teacher = () => window.localStorage.getItem("fakeTeacher") !== "0";
  const mineOnly = (s: FakeStore, id: string) => {
    const c = s.classes.find((x) => x.id === id);
    if (!c || !teacher()) throw new Error("not your class");
    return c;
  };
  return {
    async isTeacher() {
      return teacher();
    },
    async adminTeachers() {
      const s = read();
      return s.teachers.map((t) => ({ ...t, classCount: t.userId === FAKE_USER.id ? s.classes.length : 0 }));
    },
    async adminSetTeacher(email, on) {
      const s = read();
      const e = email.trim().toLowerCase();
      const known: Record<string, string> = { [FAKE_USER.email]: FAKE_USER.id, "teacher@example.com": "u-teacher" };
      const id = known[e];
      if (!id) return "not_found";
      const has = s.teachers.some((t) => t.userId === id);
      if (on) {
        if (has) return "already";
        s.teachers.push({ userId: id, email: e, nickname: id === "u-teacher" ? "왕리" : null });
        write(s);
        return "added";
      }
      if (!has) return "not_teacher";
      s.teachers = s.teachers.filter((t) => t.userId !== id);
      write(s);
      return "removed";
    },
    async createClass(name, password) {
      if (!teacher()) throw new Error("not a teacher");
      if (password.length < CLASS_PW_MIN) throw new Error("password too short");
      const s = read();
      const id = `c-${Date.now()}`;
      s.classes.push({ id, name: name.trim(), joinCode: newCode(), password, createdAt: new Date().toISOString() });
      write(s);
      return id;
    },
    async updateClass(id, name, password) {
      const s = read();
      const c = mineOnly(s, id);
      c.name = name.trim();
      if (password !== null) c.password = password;
      write(s);
    },
    async classes() {
      if (!teacher()) return [];
      const s = read();
      return s.classes.map((c) => ({
        id: c.id,
        name: c.name,
        joinCode: c.joinCode,
        studentCount: Object.values(s.members).filter((m) => m.classId === c.id).length,
        createdAt: c.createdAt,
      }));
    },
    async roster(classId) {
      const s = read();
      mineOnly(s, classId);
      const me = await getProfileDb().mine();
      const people: Omit<Student, "studentNo" | "realName">[] = [...FAKE_STUDENTS];
      if (me)
        people.push({ ...me, dayCorrect: 0, weekCorrect: 0, monthCorrect: 0, monthAnswered: 0, streak: 0, wrongWords: [] });
      return people
        .filter((p) => s.members[p.userId]?.classId === classId)
        .map((p) => ({ ...p, studentNo: s.members[p.userId].studentNo, realName: s.members[p.userId].realName }))
        .sort((a, b) => (a.studentNo ?? "").localeCompare(b.studentNo ?? ""));
    },
    async moveStudent(userId, to) {
      const s = read();
      if (!s.members[userId] || !teacher()) throw new Error("not your student");
      if (to === null) delete s.members[userId];
      else {
        mineOnly(s, to);
        s.members[userId].classId = to;
      }
      write(s);
    },
    async join(code, password, studentNo, realName) {
      const no = studentNo.trim();
      const name = realName.trim();
      if (!no || !name || no.length > STUDENT_FIELD_MAX || name.length > STUDENT_FIELD_MAX) return "invalid";
      const s = read();
      if (s.fails >= 10) return "too_many";
      const c = s.classes.find((x) => x.joinCode === code.toUpperCase().replace(/-/g, "").trim());
      if (!c || c.password !== password) {
        s.fails += 1;
        write(s);
        return c ? "wrong_password" : "not_found";
      }
      const before = s.members[FAKE_USER.id]?.classId;
      s.members[FAKE_USER.id] = { classId: c.id, studentNo: no, realName: name };
      write(s);
      return before === c.id ? "updated" : "joined";
    },
    async myClass() {
      const s = read();
      const m = s.members[FAKE_USER.id];
      const c = m && s.classes.find((x) => x.id === m.classId);
      if (!m || !c) return null;
      return {
        classId: c.id,
        className: c.name,
        teacherNickname: "왕리",
        studentNo: m.studentNo,
        realName: m.realName,
        memberCount: Object.values(s.members).filter((x) => x.classId === c.id).length,
      };
    },
  };
}

/** 가짜 모드에서 반 랭킹에 쓸 같은 반 사람 id (lib/social.ts가 쓴다) */
export function fakeClassmates(): string[] {
  try {
    const raw = window.localStorage.getItem(FAKE_KEY);
    if (!raw) return [];
    const s = JSON.parse(raw) as FakeStore;
    const mine = s.members[FAKE_USER.id]?.classId;
    return mine ? Object.entries(s.members).filter(([id, m]) => m.classId === mine && id !== FAKE_USER.id).map(([id]) => id) : [];
  } catch {
    return [];
  }
}
