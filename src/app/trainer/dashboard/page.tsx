"use client";
import { useLanguage } from "@/i18n/LanguageProvider";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AssignmentForm } from "@/components/AssignmentForm";
import { useSessionUser } from "@/lib/useSessionUser";
import { getJson, postJson } from "@/lib/apiClient";
import { LoadingState, ErrorState } from "@/components/States";
import { PButton } from "@/components/PButton";
import {
  StaffPortal,
  PortalCard,
  PortalStat,
  ParticipantIdentity,
} from "@/components/StaffPortal";
interface Participant {
  id: string;
  first_name: string;
  lga: string | null;
  skill_category: string | null;
  recent_notes: {
    id: string;
    body: string;
    created_at: string;
  }[];
}
interface Data {
  specialty: string | null;
  rating: number | null;
  learners: number;
  notes: number;
  participants: Participant[];
}
function NoteForm({
  id,
  onSaved,
}: {
  id: string;
  onSaved: () => Promise<void>;
}) {
  const { tr } = useLanguage();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    setError("");
    const r = await postJson(
      "/api/admin/participants/" + encodeURIComponent(id) + "/notes",
      { body: new FormData(form).get("body") },
    );
    if (r.ok) {
      form.reset();
      await onSaved();
    } else setError(r.message);
    setBusy(false);
  }
  return (
    <form className="sr-portal-form" onSubmit={save}>
      <label>
        {tr("New participant note")}
        <textarea name="body" required maxLength={5000} />
      </label>
      <p>{tr("Visible to this participant and authorised staff.")}</p>
      {error && (
        <p role="alert" className="sr-portal-error">
          {tr(error)}
        </p>
      )}
      <PButton
        type="submit"
        label={busy ? "Saving..." : "Save note"}
        disabled={busy}
        full={false}
      />
    </form>
  );
}
export default function TrainerDashboardPage() {
  const { tr } = useLanguage();
  const { user, loading } = useSessionUser({
    loginPath: "/trainer/login",
    expectedRole: "trainer",
  });
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    const r = await getJson<Data>("/api/trainer/dashboard");
    if (r.ok && r.data) {
      setData(r.data);
      setError("");
    } else setError(r.message);
  }, []);

  useEffect(() => {
    if (user) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- State updates follow the remote request.
      void load();
    }
  }, [user, load]);
  if (loading || !user)
    return <LoadingState label={tr("Loading trainer portal...")} />;
  return (
    <StaffPortal
      role="Trainer"
      name={user.first_name}
      title={tr("Your teaching, their next chapter.")}
      subtitle={
        data?.specialty ??
        "Support your assigned participants, one step at a time."
      }
    >
      {error && <ErrorState message={error} onRetry={load} />}{" "}
      {!data && !error && (
        <LoadingState label={tr("Loading your participants...")} />
      )}
      {data && (
        <>
          <div className="sr-portal-grid">
            <PortalStat
              label={tr("Assigned participants")}
              value={data.learners}
            />
            <PortalStat label={tr("Notes recorded")} value={data.notes} />
          </div>
          <PortalCard>
            <h2 id="participants">{tr("Your participants")}</h2>
            {!data.participants.length && (
              <p>
                {tr(
                  "No participants assigned yet. An administrator can add participants to your roster.",
                )}
              </p>
            )}
            {data.participants.map((p) => (
              <article className="sr-portal-row" key={p.id}>
                <ParticipantIdentity
                  name={p.first_name}
                  detail={
                    [p.lga, p.skill_category].filter(Boolean).join(" / ") ||
                    "Learning journey"
                  }
                />
                <div className="sr-portal-actions">
                  <Link
                    className="sr-portal-link"
                    href={
                      "/trainer-chat/" +
                      encodeURIComponent(user.id) +
                      "?participantId=" +
                      encodeURIComponent(p.id)
                    }
                  >
                    {tr("Open conversation with ")}
                    {p.first_name}
                  </Link>
                </div>
                <h3>{tr("Recent notes")}</h3>
                {!p.recent_notes.length && (
                  <p>{tr("No notes recorded yet.")}</p>
                )}
                {p.recent_notes.map((n) => (
                  <div className="sr-portal-note" key={n.id}>
                    <p>{n.body}</p>
                    <time dateTime={n.created_at}>
                      {new Date(n.created_at).toLocaleDateString()}
                    </time>
                  </div>
                ))}
                <NoteForm id={p.id} onSaved={load} />
                <AssignmentForm
                  participantId={p.id}
                  participantName={p.first_name}
                />
              </article>
            ))}
          </PortalCard>
        </>
      )}
    </StaffPortal>
  );
}
