import { avatarColor, avatarText } from "@/lib/board";

/** 글쓴이 동그라미. 닉네임·프로필 사진 기능 전까지는 이메일 앞 글자를 사람마다 정해진 색 바탕에 쓴다. */
export default function BoardAvatar({ userId, tag, size = 44 }: { userId: string; tag: string; size?: number }) {
  const text = avatarText(tag);
  return (
    <span
      className="board-avatar"
      aria-hidden="true"
      style={{ background: avatarColor(userId), width: size, height: size, fontSize: size * (text.length > 1 ? 0.4 : 0.5) }}
    >
      {text}
    </span>
  );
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
