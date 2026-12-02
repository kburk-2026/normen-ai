"use client";

import type { Track } from "@/content/lifecycle";

const OPTIONS: { id: Track; label: string; hint: string }[] = [
  { id: "build", label: "Building a model", hint: "Your team trains or fine-tunes a model on your own data." },
  { id: "adopt", label: "Adopting a vendor AI tool", hint: "You license a tool someone else built, such as a writing assistant or a course design tool." },
];

/** Build or Adopt, as large radio cards. Used when creating a project and in Tools > Project type. */
export default function TrackChoice({ value, onChange, name }: { value: Track; onChange: (t: Track) => void; name: string }) {
  return (
    <fieldset className="mt-3">
      <legend className="text-sm font-medium">What kind of project is this?</legend>
      <div className="mt-1.5 space-y-2 text-sm">
        {OPTIONS.map((o) => (
          <label
            key={o.id}
            className={`flex cursor-pointer items-start gap-3 rounded-xl border px-3 py-2 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-orange ${
              value === o.id ? "border-orange bg-orange-bg" : "border-line"
            }`}
          >
            <input type="radio" name={name} className="sr-only" checked={value === o.id} onChange={() => onChange(o.id)} />
            <span aria-hidden className={`mt-0.5 h-4 w-4 shrink-0 rounded-full border-2 ${value === o.id ? "border-orange bg-orange" : "border-faint"}`} />
            <span>
              {o.label}
              <span className="block text-xs text-faint">{o.hint}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
