"use client";
import { useLanguage } from "@/i18n/LanguageProvider";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getJson } from "@/lib/apiClient";
export default function Page() {
  const { tr } = useLanguage();
  const [materials, setMaterials] = useState<
      { id: string; title: string; filename: string; course_title: string }[]
    >([]),
    [error, setError] = useState("");
  useEffect(() => {
    getJson<{ materials: typeof materials }>("/api/learning-materials").then(
      (r) => {
        setMaterials(r.data?.materials ?? []);
        if (!r.ok) setError(r.message);
      },
    );
  }, []);
  return (
    <main className="sr-programme-page sr-programme">
      <Link href="/programme">{tr("Your programme")}</Link>
      <h1>{tr("Your course materials")}</h1>
      <p>{tr("Published learning resources for your training track.")}</p>
      {error && <p role="alert">{tr(error)}</p>}
      {!materials.length && (
        <p>{tr("No materials published for your track yet.")}</p>
      )}
      {materials.map((m) => (
        <article key={m.id} className="sr-programme-card">
          <h2>{m.title}</h2>
          <p>
            {m.course_title} · {m.filename}
          </p>
          <button
            onClick={async () => {
              const r = await getJson<{ url: string }>(
                "/api/learning-materials?id=" + encodeURIComponent(m.id),
              );
              if (r.ok && r.data) window.location.assign(r.data.url);
              else setError(r.message);
            }}
          >
            {tr("Download material")}
          </button>
        </article>
      ))}
    </main>
  );
}
