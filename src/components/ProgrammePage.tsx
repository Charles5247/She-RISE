"use client";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useSessionUser, type SessionUserView } from "@/lib/useSessionUser";
import { getJson, postJson, patchJson } from "@/lib/apiClient";
import { ParticipantProfileCard } from "./ParticipantProfileCard";
import { LocationFields } from "./LocationFields";
import { Avatar } from "./Avatar";
import { AssignmentForm } from "./AssignmentForm";
import { AdminShell } from "./AdminShell";
import { StaffPortal } from "./StaffPortal";
type Role = SessionUserView["role"];
function useRows<T>(url: string, key: string) {
  const [rows, setRows] = useState<T[]>([]),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    const r = await getJson<Record<string, T[]>>(url);
    setError(r.ok ? "" : r.message);
    setRows(r.data?.[key] ?? []);
    setLoading(false);
  }, [url, key]);
  useEffect(() => {
    let active = true;
    getJson<Record<string, T[]>>(url).then((r) => {
      if (active) {
        setRows(r.data?.[key] ?? []);
        setError(r.ok ? "" : r.message);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [url, key]);
  return { rows, error, loading, load };
}
function formValues(e: FormEvent<HTMLFormElement>) {
  e.preventDefault();
  return Object.fromEntries(new FormData(e.currentTarget));
}
interface Person {
  id: string;
  first_name: string;
  bio: string;
  business: string;
  state: string;
  lga: string;
  skill_category: string;
  avatar_url: string | null;
  graduation_status: string;
  done_lessons: number;
  total_lessons: number;
}
export function ParticipantDirectory({ role }: { role: Role }) {
  const [filters, setFilters] = useState({
      q: "",
      state: "",
      lga: "",
      skill: "",
    }),
    [selected, setSelected] = useState(""),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  const { rows, error, loading, load } = useRows<Person>(
    "/api/participants?" + new URLSearchParams(filters),
    "participants",
  );
  async function nominate(e: FormEvent<HTMLFormElement>) {
    const b = formValues(e);
    setBusy(true);
    const r = await postJson(
      role === "sponsor" ? "/api/sponsorships" : "/api/graduations",
      {
        ...b,
        participantId: selected,
        ...(role === "sponsor"
          ? {
              amount: b.amount ? Number(b.amount) : null,
              durationMonths: Number(b.durationMonths),
            }
          : {}),
      },
    );
    setMessage(r.ok ? "Nomination sent for administrator review." : r.message);
    setBusy(false);
    if (r.ok) await load();
  }
  const total = rows.reduce((sum, p) => sum + p.total_lessons, 0),
    done = rows.reduce((sum, p) => sum + p.done_lessons, 0);
  return (
    <section>
      <h2>
        {role === "trainer"
          ? "Participants in your track"
          : "Participant directory"}
      </h2>
      <p>
        {rows.length} participants ·{" "}
        {total ? Math.round((100 * done) / total) : 0}% collective lesson
        completion ·{" "}
        {rows.filter((p) => p.graduation_status === "graduated").length}{" "}
        graduates
      </p>
      <div className="sr-programme-card">
        <label>
          Search participants
          <input
            value={filters.q}
            onChange={(e) => setFilters({ ...filters, q: e.target.value })}
            placeholder="First name or business"
          />
        </label>
        <LocationFields
          state={filters.state}
          lga={filters.lga}
          onChange={(state, lga) => setFilters({ ...filters, state, lga })}
        />
        <label>
          Skill / track
          <select
            value={filters.skill}
            onChange={(e) => setFilters({ ...filters, skill: e.target.value })}
          >
            <option value="">All tracks</option>
            {[
              ...new Set(rows.map((p) => p.skill_category).filter(Boolean)),
              filters.skill,
            ]
              .filter((v, i, a) => v && a.indexOf(v) === i)
              .map((s) => (
                <option key={s}>{s}</option>
              ))}
          </select>
        </label>
      </div>
      {error && <p role="alert">{error}</p>}
      {loading && <p>Loading participants...</p>}
      {!loading && !rows.length && <p>No matching participants.</p>}
      <div className="sr-programme-grid">
        {rows.map((p) => (
          <button
            className="sr-programme-person"
            key={p.id}
            onClick={() => {
              setSelected(p.id);
              setMessage("");
            }}
          >
            <Avatar name={p.first_name} imageUrl={p.avatar_url} size={48} />
            <strong>{p.first_name}</strong>
            <span>
              {p.business || p.skill_category || "Track not selected"}
            </span>
            <span>
              {p.lga}, {p.state || "State not provided"}
            </span>
            <span>
              {p.total_lessons
                ? Math.round((100 * p.done_lessons) / p.total_lessons)
                : 0}
              % complete · {p.graduation_status}
            </span>
          </button>
        ))}
      </div>
      {selected && (
        <div className="sr-programme-card">
          <button onClick={() => setSelected("")}>Close profile</button>
          <ParticipantProfileCard key={selected} id={selected} />
          <form onSubmit={nominate}>
            <h3>
              {role === "sponsor"
                ? "Nominate for sponsorship"
                : "Nominate for graduation"}
            </h3>
            {role === "sponsor" ? (
              <>
                <label>
                  Support type
                  <select name="supportType">
                    <option value="fees">Training fees</option>
                    <option value="equipment">Equipment</option>
                    <option value="mentorship">Mentorship</option>
                    <option value="business_grant">Business grant</option>
                    <option value="other">Other support</option>
                  </select>
                </label>
                <label>
                  Amount in NGN (optional)
                  <input name="amount" type="number" min="0.01" step="0.01" />
                </label>
                <label>
                  Frequency
                  <select name="frequency">
                    <option value="once">One time</option>
                    <option value="monthly">Monthly</option>
                    <option value="quarterly">Quarterly</option>
                  </select>
                </label>
                <label>
                  Duration (months)
                  <input
                    name="durationMonths"
                    type="number"
                    min="1"
                    max="120"
                    defaultValue="1"
                    required
                  />
                </label>
                <label>
                  Support details and expectations
                  <textarea name="details" required maxLength={3000} />
                </label>
                <p>
                  No payment is collected here. The administrator reviews the
                  proposal before the participant receives it.
                </p>
              </>
            ) : (
              <label>
                Assessment evidence / readiness for graduation
                <textarea name="reason" required maxLength={3000} />
              </label>
            )}
            <button disabled={busy}>Send nomination</button>
          </form>
          {role !== "sponsor" && (
            <AssignmentForm
              participantId={selected}
              participantName={
                rows.find((p) => p.id === selected)?.first_name || "participant"
              }
            />
          )}
          {message && <p role="status">{message}</p>}
        </div>
      )}
    </section>
  );
}
interface Sponsorship {
  id: string;
  participant_name: string;
  sponsor_name: string;
  support_type: string;
  amount: number | null;
  currency: string;
  frequency: string;
  duration_months: number;
  details: string;
  status: string;
  review_note: string | null;
}
function Sponsorships({ role }: { role: Role }) {
  const { rows, error, load } = useRows<Sponsorship>(
      "/api/sponsorships",
      "requests",
    ),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  async function act(id: string, action: string, note = "") {
    setBusy(true);
    const r = await patchJson("/api/sponsorships", { id, action, note });
    setMessage(r.ok ? "Sponsorship updated." : r.message);
    if (r.ok) await load();
    setBusy(false);
  }
  return (
    <section>
      <h2>
        {role === "participant"
          ? "Your sponsorship offers"
          : "Sponsorship requests"}
      </h2>
      <p>
        {rows.filter((r) => r.status === "accepted").length} accepted
        sponsorships
      </p>
      {error && <p role="alert">{error}</p>}
      {!rows.length && <p>No sponsorship requests yet.</p>}
      {rows.map((r) => (
        <article className="sr-programme-card" key={r.id}>
          <h3>
            {r.participant_name} · {r.sponsor_name}
          </h3>
          <p>
            <strong>{r.status}</strong> · {r.support_type.replaceAll("_", " ")}{" "}
            ·{" "}
            {r.amount
              ? `${r.currency} ${Number(r.amount).toLocaleString()}`
              : "Non-cash / amount not specified"}{" "}
            · {r.frequency} · {r.duration_months} months
          </p>
          <p>{r.details}</p>
          {r.review_note && <p>Administrator: {r.review_note}</p>}
          {role === "admin" && r.status === "nominated" && (
            <form
              onSubmit={(e) => {
                const b = formValues(e);
                void act(r.id, String(b.action), String(b.note));
              }}
            >
              <label>
                Review note
                <textarea name="note" required maxLength={1000} />
              </label>
              <label>
                Decision
                <select name="action">
                  <option value="invite">Approve and notify participant</option>
                  <option value="reject">Reject nomination</option>
                </select>
              </label>
              <button disabled={busy}>Save decision</button>
            </form>
          )}
          {role === "participant" && r.status === "invited" && (
            <div className="sr-programme-actions">
              <button disabled={busy} onClick={() => act(r.id, "accept")}>
                Accept this sponsorship
              </button>
              <button disabled={busy} onClick={() => act(r.id, "decline")}>
                Decline
              </button>
            </div>
          )}
          {role === "sponsor" &&
            ["nominated", "invited"].includes(r.status) && (
              <button disabled={busy} onClick={() => act(r.id, "withdraw")}>
                Withdraw request
              </button>
            )}
        </article>
      ))}
      {message && <p role="status">{message}</p>}
    </section>
  );
}
interface Graduation {
  id: string;
  first_name: string;
  reason: string;
  status: string;
  review_note: string | null;
  done_lessons: number;
  total_lessons: number;
}
function Graduations({ role }: { role: Role }) {
  const { rows, error, load } = useRows<Graduation>(
      "/api/graduations",
      "nominations",
    ),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  async function review(e: FormEvent<HTMLFormElement>, id: string) {
    const b = formValues(e);
    setBusy(true);
    const r = await patchJson("/api/graduations", { ...b, id });
    setMessage(r.ok ? "Graduation review saved." : r.message);
    if (r.ok) await load();
    setBusy(false);
  }
  return (
    <section>
      <h2>Graduation reviews</h2>
      <p>
        Course completion is evidence. Graduation requires a trainer nomination
        and administrator approval.
      </p>
      {error && <p role="alert">{error}</p>}
      {!rows.length && <p>No graduation nominations yet.</p>}
      {rows.map((n) => (
        <article className="sr-programme-card" key={n.id}>
          <h3>
            {n.first_name} · {n.status}
          </h3>
          <p>
            {n.done_lessons} / {n.total_lessons} track lessons complete
          </p>
          <p>{n.reason}</p>
          {n.review_note && <p>Review: {n.review_note}</p>}
          {role === "admin" && n.status === "pending" && (
            <form onSubmit={(e) => review(e, n.id)}>
              <label>
                Review note
                <textarea name="note" required maxLength={1000} />
              </label>
              <label>
                Decision
                <select name="action">
                  <option value="approve">Approve graduation</option>
                  <option value="reject">Return for further work</option>
                </select>
              </label>
              <button disabled={busy}>Save graduation decision</button>
            </form>
          )}
        </article>
      ))}
      {message && <p role="status">{message}</p>}
    </section>
  );
}
interface Task {
  id: string;
  title: string;
  instructions: string;
  kind: string;
  participant_name: string;
  trainer_name: string;
  due_date: string | null;
  submission: string | null;
  submitted_at: string | null;
  score: number | null;
  feedback: string | null;
}
function Assignments({ role }: { role: Role }) {
  const { rows, error, load } = useRows<Task>(
      "/api/assignments",
      "assignments",
    ),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  async function save(e: FormEvent<HTMLFormElement>, id: string) {
    const b = formValues(e);
    setBusy(true);
    const r = await patchJson("/api/assignments", {
      ...b,
      id,
      ...(role !== "participant" ? { score: Number(b.score) } : {}),
    });
    setMessage(r.ok ? "Saved." : r.message);
    if (r.ok) await load();
    setBusy(false);
  }
  return (
    <section>
      <h2>Exercises and tests</h2>
      {error && <p role="alert">{error}</p>}
      {!rows.length && <p>No assignments yet.</p>}
      {rows.map((a) => (
        <article className="sr-programme-card" key={a.id}>
          <h3>
            {a.title} · {a.kind}
          </h3>
          <p>
            {a.participant_name} · From {a.trainer_name || "Programme team"}
            {a.due_date
              ? " · Due " + new Date(a.due_date).toLocaleDateString()
              : ""}
          </p>
          <p>{a.instructions}</p>
          {a.submission && <p>Submission: {a.submission}</p>}
          {a.score !== null && (
            <p>
              Score: {a.score}/100 · {a.feedback}
            </p>
          )}
          {(role === "participant" || a.submitted_at) && (
            <form onSubmit={(e) => save(e, a.id)}>
              {role === "participant" ? (
                <label>
                  Your answer / practical work description
                  <textarea
                    name="submission"
                    required
                    maxLength={10000}
                    defaultValue={a.submission || ""}
                  />
                </label>
              ) : (
                <>
                  <label>
                    Score / 100
                    <input
                      name="score"
                      type="number"
                      min="0"
                      max="100"
                      required
                      defaultValue={a.score ?? ""}
                    />
                  </label>
                  <label>
                    Feedback
                    <textarea
                      name="feedback"
                      required
                      maxLength={3000}
                      defaultValue={a.feedback || ""}
                    />
                  </label>
                </>
              )}
              <button disabled={busy}>
                {role === "participant" ? "Submit work" : "Save assessment"}
              </button>
            </form>
          )}
        </article>
      ))}
      {message && <p role="status">{message}</p>}
    </section>
  );
}
export function ProgrammePage({ role }: { role: Role }) {
  const { user, loading } = useSessionUser({
    expectedRole: role,
    loginPath: role === "participant" ? "/login" : "/admin/login",
  });
  const [tab, setTab] = useState(
    role === "participant" ? "profile" : "directory",
  );
  if (loading || !user) return <p>Loading programme...</p>;
  const tabs =
    role === "sponsor"
      ? ["directory", "sponsorships"]
      : role === "participant"
        ? ["profile", "sponsorships", "assignments", "graduations"]
        : role === "trainer"
          ? ["directory", "assignments", "graduations"]
          : ["directory", "sponsorships", "assignments", "graduations"];
  const content = (
    <div className="sr-programme">
      <nav className="sr-programme-actions" aria-label="Programme sections">
        {tabs.map((t) => (
          <button aria-pressed={tab === t} key={t} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
        <Link href="/inbox">Inbox</Link>
        {role === "participant" && (
          <>
            <Link href="/profile/edit">Complete / edit profile</Link>
            <Link href="/community-survey">Community experience survey</Link>
            <Link href="/learning-materials">Course materials</Link>
            <Link href="/dashboard">Dashboard</Link>
          </>
        )}
        {role === "trainer" && (
          <Link href="/trainer/materials">Manage course materials</Link>
        )}
      </nav>
      {tab === "directory" && <ParticipantDirectory role={role} />}
      {tab === "profile" && <ParticipantProfileCard id={user.id} />}
      {tab === "sponsorships" && <Sponsorships role={role} />}
      {tab === "assignments" && <Assignments role={role} />}
      {tab === "graduations" && <Graduations role={role} />}
    </div>
  );
  return role === "admin" ? (
    <AdminShell
      activeNav="programme"
      title="Programme management"
      userName={user.first_name}
    >
      {content}
    </AdminShell>
  ) : role === "participant" ? (
    <main className="sr-programme-page">
      <h1>Your programme</h1>
      {content}
    </main>
  ) : (
    <StaffPortal
      role={role === "trainer" ? "Trainer" : "Sponsor"}
      name={user.first_name}
      title="Your programme workspace"
    >
      {content}
    </StaffPortal>
  );
}
