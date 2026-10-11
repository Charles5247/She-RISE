"use client";
import { useLanguage } from "@/i18n/LanguageProvider";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getJson, patchJson } from "@/lib/apiClient";
interface Note {
  id: string;
  body: string;
  href: string | null;
  read: boolean;
  createdAt: string;
}
export default function Page() {
  const { tr } = useLanguage();
  const [notes, setNotes] = useState<Note[]>([]),
    [message, setMessage] = useState("");
  useEffect(() => {
    getJson<{ today: Note[]; earlier: Note[] }>("/api/notifications").then(
      (r) => {
        if (r.ok && r.data) setNotes([...r.data.today, ...r.data.earlier]);
        else setMessage(r.message);
      },
    );
  }, []);
  return (
    <main className="sr-programme-page sr-programme">
      <Link href="/">{tr("SheRISE home")}</Link>
      <h1>{tr("Your inbox")}</h1>
      {message && <p role="alert">{tr(message)}</p>}
      {!notes.length && <p>{tr("No messages yet.")}</p>}
      {notes.map((n) => (
        <article key={n.id} className="sr-programme-card">
          <p>{tr(n.body)}</p>
          <small>{new Date(n.createdAt).toLocaleString()}</small>
          <div className="sr-programme-actions">
            {n.href &&
              n.href !== "/inbox" &&
              n.href.startsWith("/") &&
              !n.href.startsWith("//") && (
                <Link href={n.href}>{tr("View details")}</Link>
              )}
            {!n.read && (
              <button
                onClick={async () => {
                  const r = await patchJson("/api/notifications", { id: n.id });
                  if (r.ok)
                    setNotes((list) =>
                      list.map((x) =>
                        x.id === n.id ? { ...x, read: true } : x,
                      ),
                    );
                  else setMessage(r.message);
                }}
              >
                {tr("Mark read")}
              </button>
            )}
          </div>
        </article>
      ))}
    </main>
  );
}
