"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { LocationFields } from "./LocationFields";
import { postJson } from "@/lib/apiClient";
export function IntakeForm({
  kind,
}: {
  kind: "referral" | "community" | "participant";
}) {
  const [location, setLocation] = useState({ state: "", lga: "" }),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false),
    [done, setDone] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const b = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    const payload = {
      ...b,
      ...location,
      consent: b.consent === "on",
      ...(kind !== "referral"
        ? {
            respondentType: kind,
            stigma: b.stigma === "yes",
            counselling: b.counselling === "yes",
            support: b.support === "yes",
            refer: b.refer === "yes",
          }
        : {}),
    };
    const r = await postJson(
      kind === "referral" ? "/api/referral-intake" : "/api/surveys",
      payload,
    );
    setMessage(
      r.ok
        ? kind === "referral"
          ? "Referral received. The programme team will contact the participant for screening."
          : "Thank you. Your response has been recorded."
        : r.message,
    );
    setDone(r.ok);
    setBusy(false);
  }
  return (
    <main className="sr-programme-page sr-programme">
      <Link href={kind === "participant" ? "/programme" : "/"}>? Back</Link>
      <h1>
        {kind === "referral"
          ? "Refer someone to SheRISE"
          : kind === "participant"
            ? "Your community experience"
            : "Community perception survey"}
      </h1>
      <p>
        {kind === "referral"
          ? "With their permission, introduce someone who could benefit from training and business support."
          : "Tell us about acceptance, opportunities and support in your community. Responses inform programme planning and are reported in aggregate."}
      </p>
      {!done && (
        <form className="sr-programme-card" onSubmit={submit}>
          {kind === "referral" ? (
            <>
              <label>
                Participant full name
                <input name="fullName" required maxLength={150} />
              </label>
              <label>
                Participant phone
                <input name="phone" required type="tel" />
              </label>
              <label>
                Participant email (optional)
                <input name="email" type="email" />
              </label>
              <label>
                Referral source
                <select name="source">
                  <option>Self referral</option>
                  <option>Community leader</option>
                  <option>Faith organisation</option>
                  <option>Programme partner</option>
                  <option>Friend or family</option>
                </select>
              </label>
              <label>
                Training interests and support needed
                <textarea name="interest" required maxLength={500} />
              </label>
            </>
          ) : (
            <>
              <label>
                Survey stage
                <select name="wave">
                  <option value="baseline">Baseline — getting started</option>
                  <option value="midline">
                    Midline — during the programme
                  </option>
                  <option value="endline">
                    Endline — programme completion
                  </option>
                </select>
              </label>
              <label>
                Community name
                <input name="community" maxLength={150} />
              </label>
              <label>
                How accepted do you feel in your community?
                <select name="acceptance" required>
                  <option value="">Select</option>
                  <option value="high">Highly accepted</option>
                  <option value="medium">Somewhat accepted</option>
                  <option value="low">Little acceptance</option>
                </select>
              </label>
              {Object.entries({
                stigma: "Have you experienced stigma or discrimination?",
                counselling: "Would you like counselling support?",
                support: "Would you support others in the programme?",
                refer: "Would you refer someone to the programme?",
              }).map(([name, label]) => (
                <label key={name}>
                  {label}
                  <select name={name} required>
                    <option value="">Select</option>
                    <option value="yes">Yes</option>
                    <option value="no">No</option>
                  </select>
                </label>
              ))}
              <label>
                Type of discrimination, if any
                <input name="discrimination" maxLength={500} />
              </label>
              <label>
                Main challenge
                <textarea name="challenge" required maxLength={500} />
              </label>
              <label>
                Skill you most want to learn
                <input name="skill" required maxLength={150} />
              </label>
            </>
          )}
          <LocationFields
            state={location.state}
            lga={location.lga}
            required
            onChange={(state, lga) => setLocation({ state, lga })}
          />
          <label className="sr-programme-check">
            <input type="checkbox" name="consent" required />
            {kind === "referral"
              ? "I have permission to share these details and for the team to contact this participant."
              : "I consent to this response being used for programme evaluation."}
          </label>
          <button disabled={busy}>{busy ? "Submitting…" : "Submit"}</button>
        </form>
      )}
      <p role="status">{message}</p>
    </main>
  );
}
