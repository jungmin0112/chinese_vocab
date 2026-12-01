"use client";

import type { Unit } from "@/lib/types";

/** 소속 단원 고르기: 눌러서 켜고 끄는 다중 선택. */
export default function UnitToggles({
  units,
  selected,
  onChange,
}: {
  units: Unit[];
  selected: string[];
  onChange: (ids: string[]) => void;
}) {
  if (units.length === 0) return <p className="muted small">단원이 없어요. [+ 단원]으로 만들 수 있어요.</p>;
  return (
    <div className="chips">
      {units.map((u) => {
        const on = selected.includes(u.id);
        return (
          <button
            key={u.id}
            type="button"
            className={`chip ${on ? "include" : ""}`}
            aria-pressed={on}
            onClick={() => onChange(on ? selected.filter((id) => id !== u.id) : [...selected, u.id])}
          >
            {u.name}
          </button>
        );
      })}
    </div>
  );
}
