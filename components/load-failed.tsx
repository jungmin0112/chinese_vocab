"use client";

export default function LoadFailed({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="error">
      단어를 불러오지 못했어요.{" "}
      <button className="link" onClick={onRetry}>
        다시 시도
      </button>
    </div>
  );
}
