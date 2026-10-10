"use client";
import { AdminShell } from "@/components/AdminShell";
import { BroadcastComposer } from "@/components/BroadcastComposer";
import { useSessionUser } from "@/lib/useSessionUser";
export default function Page() {
  const { user, loading } = useSessionUser({
    expectedRole: "admin",
    loginPath: "/admin/login",
  });
  if (loading || !user) return <p>Loading…</p>;
  return (
    <AdminShell
      activeNav="broadcasts"
      title="Broadcasts"
      subtitle="Choose people, roles, states or local governments"
      userName={user.first_name}
    >
      <BroadcastComposer />
    </AdminShell>
  );
}
