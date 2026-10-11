"use client";
import { useLanguage } from "@/i18n/LanguageProvider";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { AdminShell } from "@/components/AdminShell";
import { useSessionUser } from "@/lib/useSessionUser";
import { getJson, patchJson } from "@/lib/apiClient";
interface Referral {
  id: string;
  full_name: string | null;
  phone: string | null;
  email: string | null;
  state: string | null;
  lga: string;
  source: string;
  stage: string;
  interest: string | null;
  drop_off_reason: string | null;
  participant_id: string | null;
}
export default function Page() {
  const { tr } = useLanguage();
  const { user, loading } = useSessionUser({
    expectedRole: "admin",
    loginPath: "/admin/login",
  });
  const [rows, setRows] = useState<Referral[]>([]),
    [people, setPeople] = useState<
      { id: string; first_name: string; last_name: string }[]
    >([]),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    const r = await getJson<{ referrals: Referral[] }>("/api/referral-intake");
    setRows(r.data?.referrals ?? []);
    if (!r.ok) setMessage(r.message);
  }, []);
  useEffect(() => {
    getJson<{ referrals: Referral[] }>("/api/referral-intake").then((r) => {
      setRows(r.data?.referrals ?? []);
      if (!r.ok) setMessage(r.message);
    });
    getJson<{ users: typeof people }>("/api/admin/users?role=participant").then(
      (r) => setPeople(r.data?.users ?? []),
    );
  }, []);
  async function save(e: FormEvent<HTMLFormElement>, id: string) {
    e.preventDefault();
    const b = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    const r = await patchJson("/api/referral-intake", { ...b, id });
    setMessage(r.ok ? "Referral updated." : r.message);
    if (r.ok) await load();
    setBusy(false);
  }
  if (loading || !user) return <p>{tr("Loading…")}</p>;
  return (
    <AdminShell
      activeNav="intake"
      title={tr("Referral intake")}
      userName={user.first_name}
    >
      <div className="sr-programme">
        <p>
          <Link href="/refer">{tr("Public referral form")}</Link> ·{" "}
          <Link href="/admin/users">{tr("Create participant account")}</Link> ·{" "}
          <Link href="/admin/referrals">{tr("Pipeline report")}</Link>
        </p>
        <p role="status">{tr(message)}</p>
        {!rows.length && <p>{tr("No referrals yet.")}</p>}
        {rows.map((r) => (
          <article className="sr-programme-card" key={r.id}>
            <h2>
              {r.full_name || tr("Legacy referral")} · {tr(r.stage)}
            </h2>
            <p>
              {r.phone} · {r.email} · {r.lga}, {r.state}
            </p>
            <p>
              {tr(r.source)} · {r.interest}
            </p>
            <form onSubmit={(e) => save(e, r.id)}>
              <label>
                {tr("Stage")}
                <select name="stage" defaultValue={r.stage}>
                  {["referred", "screened", "eligible", "enrolled"].map((s) => (
                    <option key={s} value={s}>
                      {tr(s)}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {tr("Participant account (required to enrol)")}
                <select
                  name="participantId"
                  defaultValue={r.participant_id || ""}
                >
                  <option value="">{tr("Select account")}</option>
                  {people.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.first_name} {p.last_name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {tr("Screening / drop-off note")}
                <textarea
                  name="note"
                  defaultValue={r.drop_off_reason || ""}
                  maxLength={1000}
                />
              </label>
              <button disabled={busy}>{tr("Save screening decision")}</button>
            </form>
          </article>
        ))}
      </div>
    </AdminShell>
  );
}
