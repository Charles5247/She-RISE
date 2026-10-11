"use client";
import { useLanguage } from "@/i18n/LanguageProvider";

import { NIGERIA_STATES } from "@/lib/nigeria-locations";
export function LocationFields({
  state,
  lga,
  onChange,
  required = false,
}: {
  state: string;
  lga: string;
  onChange: (state: string, lga: string) => void;
  required?: boolean;
}) {
  const { tr } = useLanguage();
  return (
    <div className="sr-programme-grid">
      <label>
        {tr("State")}
        <select
          required={required}
          value={state}
          onChange={(e) => onChange(e.target.value, "")}
        >
          <option value="">
            {required ? tr("Select state") : tr("All states")}
          </option>
          {NIGERIA_STATES.map((s) => (
            <option key={s.name}>{s.name}</option>
          ))}
        </select>
      </label>
      <label>
        {tr("Local government")}
        <select
          required={required}
          value={lga}
          disabled={!state}
          onChange={(e) => onChange(state, e.target.value)}
        >
          <option value="">
            {required ? tr("Select LGA") : tr("All LGAs")}
          </option>
          {NIGERIA_STATES.find((s) => s.name === state)?.lgas.map((l) => (
            <option key={l}>{l}</option>
          ))}
        </select>
      </label>
    </div>
  );
}
