"use client";

/**
 * 랭킹 (21절 ②, 12/9 정민): 1~3등은 단상 위에 프로필, 4~8등은 순위·닉네임·값만 적고
 * 아래로 갈수록 흐려진다. 내가 8등 밖이면 맨 아래에 내 줄을 따로 붙인다.
 */
import Avatar from "@/components/avatar";
import { VALUE_UNIT, type Period, type RankedEntry } from "@/lib/social";

const LIST_END = 8;

export default function RankingBoard({ rows, period, podiumOnly = false, small = false }: { rows: RankedEntry[]; period: Period; podiumOnly?: boolean; small?: boolean }) {
  const unit = VALUE_UNIT[period];
  const top = rows.slice(0, 3);
  const rest = podiumOnly ? [] : rows.slice(3, LIST_END);
  const meOutside = podiumOnly ? undefined : rows.slice(LIST_END).find((r) => r.me);
  // 단상 순서: 2등, 1등, 3등
  const podium = [top[1], top[0], top[2]];
  return (
    <div className={small ? "rank-board small" : "rank-board"}>
      <div className="podium">
        {podium.map((r, i) => {
          const place = [2, 1, 3][i];
          if (!r) return <div key={place} className={`podium-col p${place} empty`} />;
          return (
            <div key={r.userId} className={`podium-col p${place}${r.me ? " me" : ""}`}>
              <div className="podium-person">
                <Avatar userId={r.userId} profile={r} size={(place === 1 ? 72 : 58) * (small ? 0.75 : 1)} />
                <span className="podium-name">{r.nickname}</span>
                <span className="podium-value">
                  {r.value}
                  <small>{unit}</small>
                </span>
              </div>
              <div className="podium-step">
                <b>{r.rank}</b>
              </div>
            </div>
          );
        })}
      </div>
      {rest.length > 0 && (
        <ol className="rank-list">
          {rest.map((r, i) => (
            <li
              key={r.userId}
              className={r.me ? "rank-row me" : "rank-row"}
              // 아래로 갈수록 흐리게: 4등은 또렷하고 8등이 가장 흐리다. 내 줄은 흐리지 않는다.
              style={r.me ? undefined : ({ "--fade": i / Math.max(LIST_END - 4, 1) } as React.CSSProperties)}
            >
              <span className="rank-no">{r.rank}</span>
              <span className="rank-name">{r.nickname}</span>
              <span className="rank-value">
                {r.value}
                <small>{unit}</small>
              </span>
            </li>
          ))}
        </ol>
      )}
      {meOutside && (
        <div className="rank-row me pinned">
          <span className="rank-no">{meOutside.rank}</span>
          <span className="rank-name">{meOutside.nickname}</span>
          <span className="rank-value">
            {meOutside.value}
            <small>{unit}</small>
          </span>
        </div>
      )}
    </div>
  );
}
