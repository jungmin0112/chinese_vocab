"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSettings } from "@/components/use-settings";

// 탭 아이콘 (선 그림): 번개, 노트(X 표시), 집, 책, 두 사람. 21절: 홈을 가운데에 두고 5개
const TABS = [
  { id: "quiz", href: "/quiz", label: "퀴즈", icon: "M13 2L5 13h6l-1 9 8-11h-6z" },
  { id: "notes", href: "/notes", label: "오답노트", icon: "M6 3h12v18H6zM9.5 9.5l5 5M14.5 9.5l-5 5" },
  { id: "home", href: "/", label: "홈", icon: "M4 11l8-7 8 7v9h-5v-6H9v6H4z" },
  { id: "words", href: "/words", label: "단어", icon: "M5 4h9a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h9" },
  { id: "social", href: "/social", label: "소셜", icon: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c.4-3.6 3-5.8 6.5-5.8s6.1 2.2 6.5 5.8zM16 4.3a3.3 3.3 0 0 1 0 6.4M18 14.6c2 .7 3.3 2.6 3.5 5.4" },
];

export const TAB_INFO = TABS;

export default function TabBar() {
  const path = usePathname();
  const [settings] = useSettings();
  // 12/9 정민: 순서는 설정에서 끌어서 바꾼다. 홈은 늘 가운데
  const byId = (id: string) => TABS.find((t) => t.id === id)!;
  const order = settings.tabOrder;
  const tabs = [byId(order[0]), byId(order[1]), byId("home"), byId(order[2]), byId(order[3])];
  return (
    <nav className="tabbar">
      {tabs.map((t) => {
        const active = t.href === "/" ? path === "/" : path.startsWith(t.href);
        return (
          <Link key={t.href} href={t.href} className={`tab${active ? " active" : ""}${t.href === "/" ? " tab-home" : ""}`}>
            {t.href === "/" ? (
              // 홈은 가운데 동그라미 버튼 (12/9 정민)
              <span className="home-circle" aria-hidden="true">
                <svg className="tab-icon" viewBox="0 0 24 24">
                  <path d={t.icon} />
                </svg>
              </span>
            ) : (
              <svg className="tab-icon" viewBox="0 0 24 24" aria-hidden="true">
                <path d={t.icon} />
              </svg>
            )}
            <span className={t.href === "/" ? "sr-only" : undefined}>{t.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
