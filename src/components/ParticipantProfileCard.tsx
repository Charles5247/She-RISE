"use client";
import { useLanguage } from "@/i18n/LanguageProvider";

import { useEffect, useState } from "react";
import { getJson } from "@/lib/apiClient";
import type { ParticipantProfile } from "@/lib/programme";
import { Avatar } from "@/components/Avatar";
export function ParticipantProfileCard({ id }: { id: string }) {
  const { tr } = useLanguage();
  const [p, setP] = useState<ParticipantProfile | null>(null),
    [error, setError] = useState(""),
    [purpose, setPurpose] = useState(""),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    getJson<{ profile: ParticipantProfile }>(
      "/api/participants/" + encodeURIComponent(id),
    ).then((r) => {
      if (active) {
        setP(r.data?.profile ?? null);
        setError(r.ok ? "" : r.message);
      }
    });
    return () => {
      active = false;
    };
  }, [id]);
  async function download(format: string) {
    setBusy(true);
    setError("");
    try {
      const r = await fetch(
        "/api/participants/" + encodeURIComponent(id) + "/export",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ format, purpose }),
        },
      );
      if (!r.ok) {
        const b = await r.json();
        throw Error(b.message);
      }
      const url = URL.createObjectURL(await r.blob()),
        a = document.createElement("a");
      a.href = url;
      a.download = "participant-profile." + format;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  if (!p)
    return <p role="status">{error ? tr(error) : tr("Loading profile…")}</p>;
  const labels: Record<string, string> = {
    bio: "Bio",
    business: "Business",
    state: "State",
    lga: "Local government",
    skill_category: "Training track",
    phone: "Phone",
    email: "Email",
    address: "Address",
    next_of_kin_name: "Next of kin",
    next_of_kin_phone: "Next-of-kin phone",
    next_of_kin_relationship: "Relationship",
    graduation_status: "Graduation",
  };
  return (
    <section className="sr-programme-card">
      <Avatar name={p.first_name} imageUrl={p.avatar_url} size={80} />
      <h2>
        {p.first_name} {p.last_name}
      </h2>
      <p>
        {p.progress_percent}
        {tr("% course completion · ")}
        {p.done_lessons} / {p.total_lessons} {tr(" lessons")}
      </p>
      <progress max={100} value={p.progress_percent} />
      <dl className="sr-programme-grid">
        {Object.entries(labels)
          .filter(([key]) => Object.hasOwn(p, key))
          .map(([key, label]) => (
            <div key={key}>
              <dt>{tr(label)}</dt>
              <dd>
                {!p[key as keyof ParticipantProfile]
                  ? tr("Not yet provided")
                  : key === "graduation_status"
                    ? tr(String(p.graduation_status))
                    : String(p[key as keyof ParticipantProfile])}
              </dd>
            </div>
          ))}
      </dl>
      <label>
        {tr("Purpose of download")}
        <input
          value={purpose}
          maxLength={500}
          onChange={(e) => setPurpose(e.target.value)}
          placeholder={tr("e.g. Training progress review")}
        />
      </label>
      <div className="sr-programme-actions">
        <button
          disabled={busy || !purpose.trim()}
          onClick={() => download("pdf")}
        >
          {tr("Download PDF")}
        </button>
        <button
          disabled={busy || !purpose.trim()}
          onClick={() => download("xlsx")}
        >
          {tr("Download Excel")}
        </button>
      </div>
      {error && <p role="alert">{tr(error)}</p>}
    </section>
  );
}
