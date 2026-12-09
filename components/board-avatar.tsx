import Avatar from "@/components/avatar";
import { avatarText } from "@/lib/board";
import type { PublicProfile } from "@/lib/profile";

/** 글쓴이 동그라미. 프로필(21절)이 있으면 사진·아이콘·닉네임 글자, 없으면 이메일 앞 글자. */
export default function BoardAvatar({
  userId,
  tag,
  profile,
  size = 44,
}: {
  userId: string;
  tag: string;
  profile?: PublicProfile;
  size?: number;
}) {
  return <Avatar userId={userId} profile={profile} fallback={avatarText(tag)} size={size} />;
}

/** 비공개 글 자물쇠 */
export function LockIcon() {
  return (
    <svg className="board-lock" viewBox="0 0 24 24" aria-hidden="true">
      <rect x="5" y="10.5" width="14" height="10" rx="2" />
      <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
    </svg>
  );
}
