"use client";
import { T, useLanguage } from "@/i18n/LanguageProvider";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { postJson } from "@/lib/apiClient";
import { PButton } from "./PButton";
import { Avatar } from "./Avatar";
export function PortalCard({ children }: { children: ReactNode }) {
  return <section className="sr-portal-card">{children}</section>;
}
export function ParticipantIdentity({
  name,
  detail,
}: {
  name: string;
  detail: string;
}) {
  return (
    <div className="sr-portal-identity">
      <Avatar name={name} size={44} ring="var(--c-gold)" />
      <div>
        <h3>{name}</h3>
        <p>{detail}</p>
      </div>
    </div>
  );
}
export function StaffPortal({
  role,
  name,
  title,
  subtitle,
  children,
}: {
  role: string;
  name: string;
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  const { tr } = useLanguage();
  const router = useRouter();
  const pathname = usePathname();
  const base = role === "Trainer" ? "/trainer" : "/sponsor";
  const [logoutError, setLogoutError] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);
  return (
    <main className="sr-portal">
      <header className="sr-portal-header">
        <div className="sr-portal-header-copy">
          <strong>
            SheRISE
            <span>
              {" "}
              / {tr(role)} {tr(" portal")}
            </span>
          </strong>
          <p>
            {tr("Welcome, ")}
            {name}
          </p>
          <nav className="sr-programme-actions">
            <Link href={base + "/dashboard"}>{tr("Dashboard")}</Link>
            <Link href={base + "/programme"}>
              {tr("Participants & programme")}
            </Link>
            <Link href="/inbox">{tr("Inbox")}</Link>
          </nav>
        </div>
        <PButton
          className="sr-portal-logout"
          label={loggingOut ? "Logging out..." : "Log out"}
          disabled={loggingOut}
          full={false}
          variant="secondary"
          onClick={async () => {
            setLoggingOut(true);
            setLogoutError("");
            const r = await postJson("/api/auth/logout");
            if (r.ok) router.replace("/admin/login");
            else setLogoutError(r.message);
            setLoggingOut(false);
          }}
        />
      </header>
      <nav
        className="sr-portal-nav"
        aria-label={`${tr(role)}: ${tr("Main navigation")}`}
      >
        <Link
          href={`${base}/dashboard`}
          aria-current={pathname === `${base}/dashboard` ? "page" : undefined}
        >
          {tr("Overview")}
        </Link>
        <Link href={`${base}/dashboard#participants`}>
          {tr("Participants")}
        </Link>
        {role === "Trainer" && (
          <Link
            href="/trainer/materials"
            aria-current={
              pathname === "/trainer/materials" ? "page" : undefined
            }
          >
            {tr("Course materials")}
          </Link>
        )}
      </nav>
      <div className="sr-portal-content">
        {logoutError && (
          <p className="sr-portal-error" role="alert">
            {tr(logoutError)}
          </p>
        )}
        <div className="sr-portal-heading">
          <p className="sr-label">{tr("EVERY RISE, ON RECORD")}</p>
          <h1>{tr(title)}</h1>
          {subtitle && <p>{tr(subtitle)}</p>}
        </div>
        {children}
      </div>
    </main>
  );
}
export function PortalStat({
  label,
  value,
}: {
  label: string;
  value: number | string;
}) {
  return (
    <PortalCard>
      <p>
        <T text={label} />
      </p>
      <div className="sr-portal-stat">{value}</div>
    </PortalCard>
  );
}
