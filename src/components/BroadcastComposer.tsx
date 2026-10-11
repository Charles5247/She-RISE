"use client";
import { useLanguage } from "@/i18n/LanguageProvider";

import { useEffect, useState, type FormEvent } from "react";
import { getJson, postJson } from "@/lib/apiClient";
import { LocationFields } from "./LocationFields";
export function BroadcastComposer() {
  const { tr } = useLanguage();
  const [filters, setFilters] = useState({
      role: "participant",
      state: "",
      lga: "",
      q: "",
    }),
    [people, setPeople] = useState<
      { id: string; first_name: string; role: string }[]
    >([]),
    [selected, setSelected] = useState<string[]>([]),
    [mode, setMode] = useState("filtered"),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false),
    [history, setHistory] = useState<
      { id: string; title: string; reach_count: number }[]
    >([]);
  useEffect(() => {
    let active = true;
    getJson<{ users: typeof people }>(
      "/api/admin/users?" +
        new URLSearchParams({
          ...filters,
          role: filters.role === "all" ? "" : filters.role,
        }),
    ).then((r) => {
      if (active) {
        setPeople(r.data?.users.filter((p) => p.role !== "admin") ?? []);
        if (!r.ok) setMessage(r.message);
      }
    });
    return () => {
      active = false;
    };
  }, [filters]);
  useEffect(() => {
    getJson<{ broadcasts: typeof history }>("/api/admin/broadcasts").then(
      (r) => {
        if (r.ok) setHistory(r.data?.broadcasts ?? []);
      },
    );
  }, []);
  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget,
      b = Object.fromEntries(new FormData(form));
    setBusy(true);
    const r = await postJson<{ reach: number }>("/api/admin/broadcasts", {
      ...b,
      ...filters,
      mode,
      recipientIds: selected,
    });
    setMessage(
      r.ok ? `Delivered to ${r.data?.reach} in-app inboxes.` : r.message,
    );
    setBusy(false);
    if (r.ok) {
      form.reset();
      const h = await getJson<{ broadcasts: typeof history }>(
        "/api/admin/broadcasts",
      );
      setHistory(h.data?.broadcasts ?? []);
    }
  }
  function change(next: typeof filters) {
    setFilters(next);
    setSelected([]);
  }
  return (
    <div className="sr-programme">
      <form className="sr-programme-card" onSubmit={send}>
        <h2>{tr("Compose a broadcast")}</h2>
        <label>
          {tr("Role")}
          <select
            value={filters.role}
            onChange={(e) => change({ ...filters, role: e.target.value })}
          >
            {["participant", "trainer", "sponsor", "all"].map((r) => (
              <option key={r} value={r}>
                {r === "all"
                  ? tr("All participants, trainers and sponsors")
                  : tr(r + "s")}
              </option>
            ))}
          </select>
        </label>
        <LocationFields
          state={filters.state}
          lga={filters.lga}
          onChange={(state, lga) => change({ ...filters, state, lga })}
        />
        <label>
          {tr("Recipients")}
          <select
            value={mode}
            onChange={(e) => {
              setMode(e.target.value);
              setSelected([]);
            }}
          >
            <option value="filtered">
              {tr("Everyone matching role and location")}
            </option>
            <option value="selected">{tr("Select individual people")}</option>
          </select>
        </label>
        {mode === "selected" && (
          <>
            <label>
              {tr("Find people")}
              <input
                value={filters.q}
                onChange={(e) => change({ ...filters, q: e.target.value })}
              />
            </label>
            <div className="sr-programme-choices">
              {people.map((p) => (
                <label key={p.id}>
                  <input
                    type="checkbox"
                    checked={selected.includes(p.id)}
                    onChange={(e) =>
                      setSelected(
                        e.target.checked
                          ? [...selected, p.id]
                          : selected.filter((id) => id !== p.id),
                      )
                    }
                  />
                  {p.first_name} · {tr(p.role)}
                </label>
              ))}
            </div>
          </>
        )}
        <p>
          {mode === "selected"
            ? `${selected.length} selected`
            : tr(
                "Everyone in the selected role and location will receive this message.",
              )}
        </p>
        <label>
          {tr("Title")}
          <input name="title" required maxLength={150} />
        </label>
        <label>
          {tr("Message")}
          <textarea name="body" required maxLength={3000} />
        </label>
        <button disabled={busy || (mode === "selected" && !selected.length)}>
          {busy ? tr("Sending…") : tr("Send broadcast")}
        </button>
        <p role="status">{tr(message)}</p>
      </form>
      <section className="sr-programme-card">
        <h2>{tr("Recent broadcasts")}</h2>
        {history.map((b) => (
          <p key={b.id}>
            {b.title} · {b.reach_count} {tr(" recipients")}
          </p>
        ))}
      </section>
    </div>
  );
}
