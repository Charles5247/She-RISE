"use client";
import { useLanguage } from "@/i18n/LanguageProvider";

import { LocationFields } from "@/components/LocationFields";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { LoadingState, ErrorState } from "@/components/States";
import { useSessionUser } from "@/lib/useSessionUser";
import { deleteJson, getJson, patchJson, postJson } from "@/lib/apiClient";
import { ParticipantImport } from "@/components/ParticipantImport";

interface ManagedUser {
  state: string | null;
  lga: string | null;
  id: string;
  role: string;
  first_name: string;
  last_name: string | null;
  email: string | null;
  phone: string | null;
  language: string;
}
const fieldStyle = {
  width: "100%",
  padding: "10px 12px",
  border: "1px solid var(--c-line)",
  borderRadius: 6,
  background: "#fff",
  color: "var(--c-ink)",
};

export default function AdminUsersPage() {
  const { tr } = useLanguage();
  const { user, loading: userLoading } = useSessionUser({
    loginPath: "/admin/login",
    expectedRole: "admin",
  });
  const [filters, setFilters] = useState({
    state: "",
    lga: "",
    role: "",
    q: "",
  });
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    const result = await getJson<{ users: ManagedUser[] }>(
      "/api/admin/users?" + new URLSearchParams(filters),
    );
    setLoading(false);
    if (result.ok && result.data) setUsers(result.data.users);
    else setError(result.message);
  }, [filters]);
  useEffect(() => {
    if (!user) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- load() fetches remotely and updates state after its await.
    load();
  }, [user, load]);

  async function createAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const result = await postJson("/api/admin/users", {
      firstName: form.get("firstName"),
      lastName: form.get("lastName"),
      email: form.get("email"),
      phone: form.get("phone"),
      role: form.get("role"),
      specialty: form.get("specialty"),
      password: form.get("password"),
      language: form.get("language"),
      ...(form.get("state")
        ? { state: form.get("state"), lga: form.get("lga") }
        : {}),
    });
    if (!result.ok) {
      setError(result.message);
      return;
    }
    formElement.reset();
    setNotice("Account created. Share the sign-in details securely.");
    await load();
  }

  async function saveAccount(event: FormEvent<HTMLFormElement>, id: string) {
    event.preventDefault();
    setError("");
    setNotice("");
    const form = new FormData(event.currentTarget);
    const result = await patchJson(
      `/api/admin/users?id=${encodeURIComponent(id)}`,
      {
        firstName: form.get("firstName"),
        lastName: form.get("lastName"),
        email: form.get("email"),
        phone: form.get("phone"),
        password: form.get("password"),
        language: form.get("language"),
        ...(form.get("state")
          ? { state: form.get("state"), lga: form.get("lga") }
          : {}),
      },
    );
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setNotice("Account updated.");
    await load();
  }

  async function removeAccount(target: ManagedUser) {
    if (
      !window.confirm(
        tr("Remove {name} and their account data? This cannot be undone.", {
          name: `${target.first_name} ${target.last_name ?? ""}`.trim(),
        }),
      )
    )
      return;
    const result = await deleteJson(
      `/api/admin/users?id=${encodeURIComponent(target.id)}`,
    );
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setNotice("Account removed.");
    await load();
  }

  if (userLoading) return <LoadingState label={tr("Loading…")} />;
  return (
    <AdminShell
      activeNav="users"
      title={tr("User accounts")}
      subtitle={tr("CREATE, EDIT AND REMOVE ACCOUNTS")}
      userName={user?.first_name ?? "Admin"}
    >
      <ParticipantImport onImported={load} />
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(260px, 340px) 1fr",
          gap: 20,
          alignItems: "start",
        }}
      >
        <form
          onSubmit={createAccount}
          style={{
            background: "#fff",
            border: "1px solid var(--c-line)",
            borderRadius: 10,
            padding: 18,
            display: "grid",
            gap: 10,
          }}
        >
          <h2 style={{ fontWeight: 800, fontSize: 18, marginBottom: 4 }}>
            {tr("Create account")}
          </h2>
          <input
            name="firstName"
            placeholder={tr("First name")}
            required
            style={fieldStyle}
          />
          <input
            name="lastName"
            placeholder={tr("Last name")}
            style={fieldStyle}
          />
          <select
            name="role"
            aria-label={tr("Account role")}
            style={fieldStyle}
            defaultValue="participant"
          >
            <option value="participant">{tr("Participant")}</option>
            <option value="trainer">{tr("Trainer")}</option>
            <option value="sponsor">{tr("Sponsor")}</option>
            <option value="admin">{tr("Administrator")}</option>
          </select>
          <label>
            {tr("Preferred language")}
            <select name="language" defaultValue="ha" style={fieldStyle}>
              <option value="ha">Hausa</option>
              <option value="yo">Yorùbá</option>
              <option value="pcm">Nigerian Pidgin</option>
              <option value="en">English</option>
              <option value="ig">Igbo</option>
            </select>
          </label>
          <p style={{ fontSize: 13 }}>
            {tr(
              "Participants can sign in immediately with the password you set. No OTP or self-registration needed.",
            )}
          </p>
          <input
            name="email"
            type="email"
            placeholder={tr("Email address")}
            style={fieldStyle}
          />
          <input
            name="phone"
            placeholder={tr("Phone number")}
            style={fieldStyle}
          />
          <input
            name="specialty"
            placeholder={tr("Trainer specialty (if applicable)")}
            style={fieldStyle}
          />
          <input
            name="password"
            type="password"
            placeholder={tr("Temporary password (8+ characters)")}
            minLength={8}
            required
            style={fieldStyle}
          />
          <button
            type="submit"
            style={{
              padding: 11,
              background: "var(--c-magenta)",
              color: "white",
              border: 0,
              borderRadius: 6,
              fontWeight: 800,
              cursor: "pointer",
            }}
          >
            {tr("Create account")}
          </button>
        </form>

        <section
          style={{
            background: "#fff",
            border: "1px solid var(--c-line)",
            borderRadius: 10,
            padding: 18,
          }}
        >
          <h2 style={{ fontWeight: 800, fontSize: 18, marginBottom: 12 }}>
            {tr("All accounts")}
          </h2>
          <div className="sr-programme">
            <label>
              {tr("Search users")}
              <input
                value={filters.q}
                onChange={(e) => setFilters({ ...filters, q: e.target.value })}
                placeholder={tr("Name, email or phone")}
              />
            </label>
            <label>
              {tr("Role")}
              <select
                value={filters.role}
                onChange={(e) =>
                  setFilters({ ...filters, role: e.target.value })
                }
              >
                <option value="">{tr("All roles")}</option>
                {["participant", "trainer", "sponsor", "admin"].map((r) => (
                  <option key={r} value={r}>
                    {tr(r)}
                  </option>
                ))}
              </select>
            </label>
            <LocationFields
              state={filters.state}
              lga={filters.lga}
              onChange={(state, lga) => setFilters({ ...filters, state, lga })}
            />
          </div>
          {error && (
            <div
              role="alert"
              style={{ color: "var(--c-danger)", marginBottom: 12 }}
            >
              {tr(error)}
            </div>
          )}
          {notice && (
            <div
              role="status"
              style={{ color: "var(--c-success)", marginBottom: 12 }}
            >
              {tr(notice)}
            </div>
          )}
          {loading && <LoadingState label={tr("Loading accounts…")} />}
          {!loading && users.length === 0 && (
            <p style={{ color: "var(--c-ink-soft)" }}>
              {tr("No accounts found.")}
            </p>
          )}
          <div style={{ display: "grid", gap: 10 }}>
            {users.map((account) => (
              <details
                key={account.id}
                style={{
                  border: "1px solid var(--c-line)",
                  borderRadius: 8,
                  padding: 12,
                }}
              >
                <summary
                  style={{
                    cursor: "pointer",
                    display: "flex",
                    justifyContent: "space-between",
                    gap: 12,
                  }}
                >
                  <span>
                    <b>
                      {account.first_name} {account.last_name}
                    </b>
                    <span
                      style={{
                        marginLeft: 10,
                        color: "var(--c-ink-soft)",
                        fontSize: 12,
                      }}
                    >
                      {account.email ||
                        account.phone ||
                        tr("No login identifier")}
                    </span>
                  </span>
                  <span
                    style={{
                      color: "var(--c-magenta)",
                      textTransform: "uppercase",
                      fontSize: 10,
                      fontWeight: 800,
                    }}
                  >
                    {tr(account.role)}
                  </span>
                </summary>
                <form
                  onSubmit={(event) => saveAccount(event, account.id)}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(2,minmax(140px,1fr))",
                    gap: 8,
                    marginTop: 12,
                  }}
                >
                  <input
                    name="firstName"
                    aria-label={tr("First name")}
                    defaultValue={account.first_name}
                    required
                    style={fieldStyle}
                  />
                  <input
                    name="lastName"
                    aria-label={tr("Last name")}
                    defaultValue={account.last_name ?? ""}
                    style={fieldStyle}
                  />
                  <input
                    name="email"
                    aria-label={tr("Email")}
                    type="email"
                    defaultValue={account.email ?? ""}
                    style={fieldStyle}
                  />
                  <input
                    name="phone"
                    aria-label={tr("Phone")}
                    defaultValue={account.phone ?? ""}
                    style={fieldStyle}
                  />
                  <select
                    name="language"
                    aria-label={tr("Preferred language")}
                    defaultValue={account.language}
                    style={fieldStyle}
                  >
                    <option value="ha">Hausa</option>
                    <option value="yo">Yorùbá</option>
                    <option value="pcm">Nigerian Pidgin</option>
                    <option value="en">English</option>
                    <option value="ig">Igbo</option>
                  </select>
                  <AccountLocation
                    state={account.state || ""}
                    lga={account.lga || ""}
                  />
                  <input
                    name="password"
                    aria-label={tr("New password (optional)")}
                    type="password"
                    placeholder={tr("New password (optional)")}
                    minLength={8}
                    style={fieldStyle}
                  />
                  <div style={{ display: "flex", gap: 8 }}>
                    <button
                      type="submit"
                      style={{
                        ...fieldStyle,
                        background: "var(--c-plum)",
                        color: "white",
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      {tr("Save")}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeAccount(account)}
                      style={{
                        ...fieldStyle,
                        width: "auto",
                        color: "var(--c-danger)",
                        cursor: "pointer",
                      }}
                    >
                      {tr("Remove")}
                    </button>
                  </div>
                </form>
              </details>
            ))}
          </div>
          {error && users.length === 0 && (
            <ErrorState message={error} onRetry={load} />
          )}
        </section>
      </div>
    </AdminShell>
  );
}

function AccountLocation({ state, lga }: { state: string; lga: string }) {
  const [value, setValue] = useState({ state, lga });
  return (
    <div className="sr-programme">
      <LocationFields
        state={value.state}
        lga={value.lga}
        onChange={(state, lga) => setValue({ state, lga })}
      />
      <input type="hidden" name="state" value={value.state} />
      <input type="hidden" name="lga" value={value.lga} />
    </div>
  );
}
