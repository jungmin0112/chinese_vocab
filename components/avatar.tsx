import { avatarColor } from "@/lib/board";
import { AVATAR_ICONS, type PublicProfile } from "@/lib/profile";

/**
 * 프로필 동그라미 (21절): 사진, 고른 아이콘, 없으면 닉네임 앞 글자를 사람마다 정해진 색 바탕에.
 * fallback은 프로필이 없을 때 쓸 글자(게시판의 이메일 앞 글자 등).
 */
export default function Avatar({
  userId,
  profile,
  fallback = "?",
  size = 44,
}: {
  userId: string;
  profile?: Pick<PublicProfile, "nickname" | "avatarKind" | "avatarIcon" | "avatarUrl"> | null;
  fallback?: string;
  size?: number;
}) {
  const style = { width: size, height: size } as React.CSSProperties;
  if (profile?.avatarKind === "photo" && profile.avatarUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img className="avatar" src={profile.avatarUrl} alt="" style={style} />;
  }
  const icon = profile?.avatarKind === "icon" && profile.avatarIcon !== null ? AVATAR_ICONS[profile.avatarIcon] : undefined;
  if (icon) {
    return (
      <span className="avatar" aria-hidden="true" style={{ ...style, background: icon.bg, fontSize: size * 0.58 }}>
        {icon.emoji}
      </span>
    );
  }
  const text = profile ? profile.nickname.trim().charAt(0) || "?" : fallback;
  return (
    <span
      className="avatar letter"
      aria-hidden="true"
      style={{ ...style, background: avatarColor(userId), fontSize: size * (text.length > 1 ? 0.4 : 0.5) }}
    >
      {text}
    </span>
  );
}
