"use client";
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
  return (
    <div className="sr-programme-grid">
      <label>
        State
        <select
          required={required}
          value={state}
          onChange={(e) => onChange(e.target.value, "")}
        >
          <option value="">{required ? "Select state" : "All states"}</option>
          {NIGERIA_STATES.map((s) => (
            <option key={s.name}>{s.name}</option>
          ))}
        </select>
      </label>
      <label>
        Local government
        <select
          required={required}
          value={lga}
          disabled={!state}
          onChange={(e) => onChange(state, e.target.value)}
        >
          <option value="">{required ? "Select LGA" : "All LGAs"}</option>
          {NIGERIA_STATES.find((s) => s.name === state)?.lgas.map((l) => (
            <option key={l}>{l}</option>
          ))}
        </select>
      </label>
    </div>
  );
}
