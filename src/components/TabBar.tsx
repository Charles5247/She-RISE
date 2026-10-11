"use client";
import { useLanguage, T } from "@/i18n/LanguageProvider";
// TabBar — bottom nav for the participant app: home/learn/plus(FAB)/progress/me.
// Real navigation via next/link, active state derived from usePathname().
import Link from "next/link";
import { usePathname } from "next/navigation";
import { HomeIcon, BookIcon, ChartIcon, UserIcon } from "./Icon";
const TABS = [
  { id: "home", href: "/dashboard", icon: HomeIcon, label: "Home" },
  { id: "learn", href: "/pathways", icon: BookIcon, label: "Learn" },
  { id: "community", href: "/feed", icon: UserIcon, label: "Community" },
  { id: "progress", href: "/progress", icon: ChartIcon, label: "Progress" },
  { id: "me", href: "/profile", icon: UserIcon, label: "Me" },
] as const;

export function TabBar() {
  const { tr } = useLanguage();
  const pathname = usePathname();

  return (
    <nav
      className="sr-participant-nav"
      aria-label={tr("Main navigation")}
      style={{
        position: "fixed",
        left: 0,
        right: 0,
        bottom: 0,
        height: 78,
        paddingBottom: 20,
        background: "rgba(42,14,46,0.97)",
        borderTop: "1px solid var(--c-dark-border)",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-around",
        backdropFilter: "blur(20px)",
        zIndex: 40,
        maxWidth: 720,
        margin: "0 auto",
      }}
    >
      {TABS.map((t) => {
        const isActive =
          pathname === t.href || (t.id === "home" && pathname === "/");
        const Icon = t.icon;
        return (
          <Link
            key={t.id}
            href={t.href}
            aria-current={isActive ? "page" : undefined}
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 3,
              color: isActive ? "var(--c-gold)" : "var(--c-dark-text-soft)",
              minWidth: 44,
              minHeight: 44,
              justifyContent: "center",
            }}
          >
            <Icon size={22} filled={isActive} />
            <div style={{ fontSize: 10, fontWeight: isActive ? 700 : 500 }}>
              <T text={t.label} />
            </div>
          </Link>
        );
      })}
    </nav>
  );
}
