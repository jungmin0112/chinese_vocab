"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// 탭 아이콘 (선 그림): 집, 번개, 노트(X 표시), 책
const TABS = [
  { href: "/", label: "홈", icon: "M4 11l8-7 8 7v9h-5v-6H9v6H4z" },
  { href: "/quiz", label: "퀴즈", icon: "M13 2L5 13h6l-1 9 8-11h-6z" },
  { href: "/notes", label: "오답노트", icon: "M6 3h12v18H6zM9.5 9.5l5 5M14.5 9.5l-5 5" },
  { href: "/words", label: "단어", icon: "M5 4h9a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h9" },
];

export default function TabBar() {
  const path = usePathname();
  return (
    <nav className="tabbar">
      {TABS.map((t) => {
        const active = t.href === "/" ? path === "/" : path.startsWith(t.href);
        return (
          <Link key={t.href} href={t.href} className={active ? "tab active" : "tab"}>
            <svg className="tab-icon" viewBox="0 0 24 24" aria-hidden="true">
              <path d={t.icon} />
            </svg>
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
