"use client";

/** 소셜 탭 (설계문서 21절 ②): 위 탭 [랭킹] [친구] [반]. */
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useApp } from "@/components/app-context";
import Avatar from "@/components/avatar";
import RankingBoard from "@/components/ranking-board";
import { vibrate } from "@/lib/haptics";
import type { PublicProfile } from "@/lib/profile";
import {
  getSocialDb,
  normalizeCode,
  PERIODS,
  rankEntries,
  REQUEST_TEXT,
  SCOPES,
  type Friend,
  type Period,
  type RankedEntry,
  type Scope,
} from "@/lib/social";

type Tab = "rank" | "friends" | "class";
const TABS: { id: Tab; label: string }[] = [
  { id: "rank", label: "랭킹" },
  { id: "friends", label: "친구" },
  { id: "class", label: "반" },
];

export default function SocialPage() {
  const { profile, profileState } = useApp();
  const [tab, setTab] = useState<Tab>("rank");
  const [friends, setFriends] = useState<Friend[] | null>(null);
  const [failed, setFailed] = useState(false);

  const loadFriends = useCallback(() => {
    getSocialDb()
      .friends()
      .then((f) => {
        setFriends(f);
        setFailed(false);
      })
      .catch(() => setFailed(true));
  }, []);
  useEffect(() => {
    if (profile) loadFriends();
  }, [profile, loadFriends]);

  const incoming = friends?.filter((f) => f.kind === "incoming").length ?? 0;

  return (
    <>
      <h1>소셜</h1>
      <div className="social-tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} className={tab === t.id ? "social-tab on" : "social-tab"} onClick={() => setTab(t.id)}>
            {t.label}
            {t.id === "friends" && incoming > 0 && <span className="tab-badge">{incoming}</span>}
          </button>
        ))}
      </div>
      {profileState === "loading" ? (
        <p className="muted">불러오는 중…</p>
      ) : !profile ? (
        <p className="muted">소셜 기능을 아직 쓸 수 없습니다. 잠시 뒤 다시 열어 주십시오.</p>
      ) : failed ? (
        <p className="error">불러오지 못했습니다. 잠시 뒤 다시 열어 주십시오.</p>
      ) : tab === "rank" ? (
        <RankPanel friendsVersion={friends} />
      ) : tab === "friends" ? (
        <FriendsPanel friends={friends} reload={loadFriends} myCode={profile.friendCode} />
      ) : (
        <ClassPanel />
      )}
    </>
  );
}

/* ---------- 랭킹 ---------- */

function RankPanel({ friendsVersion }: { friendsVersion: Friend[] | null }) {
  const { userId, studyDays } = useApp();
  const [scope, setScope] = useState<Scope>("friends");
  const [period, setPeriod] = useState<Period>("week");
  const [rows, setRows] = useState<RankedEntry[] | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    let alive = true;
    setRows(null);
    getSocialDb()
      .ranking(scope, period)
      .then((r) => alive && (setRows(rankEntries(r, userId)), setError(false)))
      .catch(() => alive && setError(true));
    return () => {
      alive = false;
    };
    // 친구 목록이 바뀌거나 내 기록이 늘면 다시 읽는다
  }, [scope, period, userId, friendsVersion, studyDays]);

  return (
    <>
      <div className="seg" role="group" aria-label="범위">
        {SCOPES.map((s) => (
          <button key={s.id} className={scope === s.id ? "on" : undefined} onClick={() => setScope(s.id)}>
            {s.label}
          </button>
        ))}
      </div>
      <div className="board-filters period-chips" role="group" aria-label="기간">
        {PERIODS.map((p) => (
          <button key={p.id} className={period === p.id ? "on" : undefined} onClick={() => setPeriod(p.id)}>
            {p.label}
          </button>
        ))}
      </div>
      <p className="muted small rank-hint">
        {period === "streak"
          ? "퀴즈 한 판을 끝까지 푼 날이 이어진 일수입니다."
          : `${period === "day" ? "오늘" : period === "week" ? "이번 주(월요일부터)" : "이번 달"} 맞힌 문제 수입니다.`}
      </p>
      {error ? (
        <p className="error">랭킹을 불러오지 못했습니다.</p>
      ) : !rows ? (
        <p className="muted">불러오는 중…</p>
      ) : scope === "class" && rows.length <= 1 ? (
        <p className="empty">아직 수업반에 등록하지 않았습니다. [반] 탭에서 선생님께 받은 코드로 등록하면 같은 반 랭킹이 보입니다.</p>
      ) : (
        <>
          <RankingBoard rows={rows} period={period} />
          {scope === "friends" && rows.length <= 1 && (
            <p className="empty">아직 친구가 없습니다. [친구] 탭에서 친구 코드로 친구를 추가해 주십시오.</p>
          )}
        </>
      )}
    </>
  );
}

/* ---------- 친구 ---------- */

function FriendsPanel({ friends, reload, myCode }: { friends: Friend[] | null; reload: () => void; myCode: string }) {
  const [code, setCode] = useState("");
  const [found, setFound] = useState<PublicProfile | null>(null);
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [armed, setArmed] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(null), 4000);
    return () => clearTimeout(t);
  }, [armed]);

  async function find() {
    const c = normalizeCode(code);
    setFound(null);
    if (!c) return setMessage({ text: "친구 코드는 영문 3자와 숫자 3자입니다. 예: KXM-482", error: true });
    if (c === myCode) return setMessage({ text: REQUEST_TEXT.self, error: true });
    setBusy(true);
    setMessage(null);
    try {
      const p = await getSocialDb().find(c);
      if (p) setFound(p);
      else setMessage({ text: REQUEST_TEXT.not_found, error: true });
    } catch {
      setMessage({ text: "찾지 못했습니다. 다시 시도해 주십시오.", error: true });
    } finally {
      setBusy(false);
    }
  }

  async function send() {
    const c = normalizeCode(code);
    if (!c) return;
    setBusy(true);
    try {
      const r = await getSocialDb().request(c);
      setMessage({ text: REQUEST_TEXT[r], error: r === "not_found" || r === "self" });
      setFound(null);
      setCode("");
      vibrate(40);
      reload();
    } catch {
      setMessage({ text: "요청하지 못했습니다. 다시 시도해 주십시오.", error: true });
    } finally {
      setBusy(false);
    }
  }

  async function act(job: () => Promise<void>) {
    setBusy(true);
    try {
      await job();
      reload();
    } catch {
      setMessage({ text: "처리하지 못했습니다. 다시 시도해 주십시오.", error: true });
    } finally {
      setBusy(false);
      setArmed(null);
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(myCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // 무시
    }
  }

  const list = (kind: Friend["kind"]) => friends?.filter((f) => f.kind === kind) ?? [];
  const incoming = list("incoming");
  const mine = list("friend");
  const outgoing = list("outgoing");

  return (
    <>
      <button type="button" className="my-code" onClick={copy}>
        <span className="muted small">내 친구 코드</span>
        <b>{myCode}</b>
        <span className="muted small" aria-live="polite">{copied ? "복사했습니다" : "눌러서 복사"}</span>
      </button>

      <h2>친구 추가</h2>
      <div className="code-find">
        <input
          value={code}
          placeholder="친구 코드 (예: KXM-482)"
          aria-label="친구 코드"
          autoCapitalize="characters"
          maxLength={8}
          onChange={(e) => {
            setCode(e.target.value.toUpperCase());
            setFound(null);
          }}
          onKeyDown={(e) => e.key === "Enter" && find()}
        />
        <button type="button" disabled={busy || !code.trim()} onClick={find}>
          찾기
        </button>
      </div>
      {found && (
        <div className="friend-row found">
          <Avatar userId={found.userId} profile={found} size={44} />
          <span className="friend-name">{found.nickname}</span>
          <button type="button" className="primary-sm" disabled={busy} onClick={send}>
            친구 요청
          </button>
        </div>
      )}
      {message && (
        <p className={message.error ? "error" : "ok-text"} role="status">
          {message.text}
        </p>
      )}

      {incoming.length > 0 && (
        <>
          <h2>받은 요청</h2>
          <ul className="friend-list">
            {incoming.map((f) => (
              <li key={f.userId} className="friend-row">
                <Avatar userId={f.userId} profile={f} size={44} />
                <span className="friend-name">{f.nickname}</span>
                <button type="button" className="primary-sm" disabled={busy} onClick={() => act(() => getSocialDb().respond(f.userId, true))}>
                  수락
                </button>
                <button type="button" disabled={busy} onClick={() => act(() => getSocialDb().respond(f.userId, false))}>
                  거절
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      <h2>친구 {mine.length > 0 && <span className="muted small">{mine.length}명</span>}</h2>
      {friends === null ? (
        <p className="muted">불러오는 중…</p>
      ) : mine.length === 0 ? (
        <p className="empty">아직 친구가 없습니다. 친구에게 내 코드를 알려 주거나 친구의 코드를 입력해 주십시오.</p>
      ) : (
        <ul className="friend-list">
          {mine.map((f) => (
            <li key={f.userId} className="friend-row">
              <Avatar userId={f.userId} profile={f} size={44} />
              <span className="friend-name">{f.nickname}</span>
              <button
                type="button"
                className={armed === f.userId ? "danger" : "link friend-del"}
                disabled={busy}
                onClick={() => (armed === f.userId ? act(() => getSocialDb().remove(f.userId)) : setArmed(f.userId))}
              >
                {armed === f.userId ? "정말 삭제" : "삭제"}
              </button>
            </li>
          ))}
        </ul>
      )}

      {outgoing.length > 0 && (
        <>
          <h2>보낸 요청</h2>
          <ul className="friend-list">
            {outgoing.map((f) => (
              <li key={f.userId} className="friend-row">
                <Avatar userId={f.userId} profile={f} size={44} />
                <span className="friend-name">
                  {f.nickname}
                  <span className="muted small"> · 수락 대기</span>
                </span>
                <button type="button" className="link friend-del" disabled={busy} onClick={() => act(() => getSocialDb().remove(f.userId))}>
                  취소
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}

/* ---------- 반 (③에서 채운다) ---------- */

function ClassPanel() {
  return (
    <div className="class-soon">
      <p>
        <b>수업반 기능은 다음 단계에서 열립니다.</b>
      </p>
      <p className="muted">선생님께 받은 입장 코드와 비밀번호로 수업반에 등록하면, 같은 반 랭킹과 과제·시험이 이곳에 보입니다.</p>
      <Link href="/profile" className="button">
        내 프로필 보기
      </Link>
    </div>
  );
}
