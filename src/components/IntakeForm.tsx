"use client";
import { useLanguage } from "@/i18n/LanguageProvider";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { LocationFields } from "./LocationFields";
import { postJson } from "@/lib/apiClient";
export function IntakeForm({
  kind,
}: {
  kind: "referral" | "community" | "participant";
}) {
  const { tr } = useLanguage();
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
      <Link href={kind === "participant" ? "/programme" : "/"}>
        {tr("Back")}
      </Link>
      <h1>
        {kind === "referral"
          ? tr("Refer someone to SheRISE")
          : kind === "participant"
            ? tr("Your community experience")
            : tr("Community perception survey")}
      </h1>
      <p>
        {kind === "referral"
          ? tr(
              "With their permission, introduce someone who could benefit from training and business support.",
            )
          : tr(
              "Tell us about acceptance, opportunities and support in your community. Responses inform programme planning and are reported in aggregate.",
            )}
      </p>
      {!done && (
        <form className="sr-programme-card" onSubmit={submit}>
          {kind === "referral" ? (
            <>
              <label>
                {tr("Participant full name")}
                <input name="fullName" required maxLength={150} />
              </label>
              <label>
                {tr("Participant phone")}
                <input name="phone" required type="tel" />
              </label>
              <label>
                {tr("Participant email (optional)")}
                <input name="email" type="email" />
              </label>
              <label>
                {tr("Referral source")}
                <select name="source">
                  <option value="Self referral">{tr("Self referral")}</option>
                  <option value="Community leader">
                    {tr("Community leader")}
                  </option>
                  <option value="Faith organisation">
                    {tr("Faith organisation")}
                  </option>
                  <option value="Programme partner">
                    {tr("Programme partner")}
                  </option>
                  <option value="Friend or family">
                    {tr("Friend or family")}
                  </option>
                </select>
              </label>
              <label>
                {tr("Training interests and support needed")}
                <textarea name="interest" required maxLength={500} />
              </label>
            </>
          ) : (
            <>
              <label>
                {tr("Survey stage")}
                <select name="wave">
                  <option value="baseline">
                    {tr("Baseline — getting started")}
                  </option>
                  <option value="midline">
                    {tr("Midline — during the programme")}
                  </option>
                  <option value="endline">
                    {tr("Endline — programme completion")}
                  </option>
                </select>
              </label>
              <label>
                {tr("Community name")}
                <input name="community" maxLength={150} />
              </label>
              <label>
                {tr("How accepted do you feel in your community?")}
                <select name="acceptance" required>
                  <option value="">{tr("Select")}</option>
                  <option value="high">{tr("Highly accepted")}</option>
                  <option value="medium">{tr("Somewhat accepted")}</option>
                  <option value="low">{tr("Little acceptance")}</option>
                </select>
              </label>
              {Object.entries({
                stigma: "Have you experienced stigma or discrimination?",
                counselling: "Would you like counselling support?",
                support: "Would you support others in the programme?",
                refer: "Would you refer someone to the programme?",
              }).map(([name, label]) => (
                <label key={name}>
                  {tr(label)}
                  <select name={name} required>
                    <option value="">{tr("Select")}</option>
                    <option value="yes">{tr("Yes")}</option>
                    <option value="no">{tr("No")}</option>
                  </select>
                </label>
              ))}
              <label>
                {tr("Type of discrimination, if any")}
                <input name="discrimination" maxLength={500} />
              </label>
              <label>
                {tr("Main challenge")}
                <textarea name="challenge" required maxLength={500} />
              </label>
              <label>
                {tr("Skill you most want to learn")}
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
              ? tr(
                  "I have permission to share these details and for the team to contact this participant.",
                )
              : tr(
                  "I consent to this response being used for programme evaluation.",
                )}
          </label>
          <button disabled={busy}>
            {busy ? tr("Submitting…") : tr("Submit")}
          </button>
        </form>
      )}
      <p role="status">{tr(message)}</p>
    </main>
  );
}
