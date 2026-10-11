"use client";
import { useLanguage } from "@/i18n/LanguageProvider";

import { AdminShell } from "@/components/AdminShell";
import { BroadcastComposer } from "@/components/BroadcastComposer";
import { useSessionUser } from "@/lib/useSessionUser";
export default function Page() {
  const { tr } = useLanguage();
  const { user, loading } = useSessionUser({
    expectedRole: "admin",
    loginPath: "/admin/login",
  });
  if (loading || !user) return <p>{tr("Loading…")}</p>;
  return (
    <AdminShell
      activeNav="broadcasts"
      title={tr("Broadcasts")}
      subtitle={tr("Choose people, roles, states or local governments")}
      userName={user.first_name}
    >
      <BroadcastComposer />
    </AdminShell>
  );
}
