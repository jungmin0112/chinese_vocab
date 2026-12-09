"use client";

import { NICK_MAX, randomNickname } from "@/lib/profile";

/** 닉네임 칸과 주사위(랜덤 닉네임) 버튼 */
export function NicknameField({ value, onChange, onEnter }: { value: string; onChange: (v: string) => void; onEnter?: () => void }) {
  return (
    <div className="nick-field">
      <input
        value={value}
        maxLength={NICK_MAX}
        aria-label="닉네임"
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && onEnter?.()}
      />
      <button type="button" className="nick-dice" aria-label="랜덤 닉네임" title="랜덤 닉네임" onClick={() => onChange(randomNickname())}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <rect x="3.5" y="3.5" width="17" height="17" rx="4" />
          <circle cx="8.5" cy="8.5" r="1.4" />
          <circle cx="15.5" cy="8.5" r="1.4" />
          <circle cx="12" cy="12" r="1.4" />
          <circle cx="8.5" cy="15.5" r="1.4" />
          <circle cx="15.5" cy="15.5" r="1.4" />
        </svg>
      </button>
    </div>
  );
}
