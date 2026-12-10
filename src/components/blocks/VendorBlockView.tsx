"use client";

import { IconBuildingStore, IconCheck, IconCircleDashed, IconExternalLink, IconMinus, IconX } from "@tabler/icons-react";
import {
  EVIDENCE_STATUSES,
  VENDOR_EVIDENCE,
  evidenceInHand,
  evidenceNeeded,
  type Block,
  type EvidenceKey,
  type EvidenceStatus,
  type VendorBlock,
} from "@/content/blocks";
import { formatDate, today } from "@/lib/format";
import { useWorkspace } from "@/state/ProjectProvider";
import { isWebUrl } from "@/lib/media";
import { Card, DateField, field } from "./GovernanceBlocks";

type Props = { block: VendorBlock; edit: boolean; onChange: (next: Block) => void };

/** Status colors. Every status also shows its word and an icon, so color is never the only signal. */
const PILL: Record<EvidenceStatus, string> = {
  "Have it": "bg-steel-bg text-steel-soft",
  Requested: "bg-tan-bg text-tan-soft",
  Missing: "bg-orange-bg text-orange-soft",
  "Not needed": "bg-canvas text-muted ring-1 ring-line",
};
const ICON = { "Have it": IconCheck, Requested: IconCircleDashed, Missing: IconX, "Not needed": IconMinus };

const DETAILS = [
  { key: "vendor", label: "Vendor", placeholder: "Company" },
  { key: "product", label: "Product", placeholder: "Tool name" },
  { key: "model", label: "Model it uses, as the vendor states", placeholder: "For example, a licensed large language model" },
  { key: "terms", label: "Data terms in one line", placeholder: "For example, no training on our content" },
] as const;

/** A vendor's AI tool: who makes it, what it runs on, and the evidence the team holds. Vendors never log in. */
export default function VendorBlockView({ block: b, edit, onChange }: Props) {
  const set = (p: Partial<VendorBlock>) => onChange({ ...b, ...p });
  const setEvidence = (key: EvidenceKey, p: Partial<VendorBlock["evidence"][EvidenceKey]>) =>
    set({ evidence: { ...b.evidence, [key]: { ...b.evidence[key], ...p } } });
  const name = b.product || b.vendor || "this vendor";

  return (
    <Card icon={IconBuildingStore} title="Vendor" note={`${evidenceInHand(b)} of ${evidenceNeeded(b)} in hand`}>
      {edit && <LinkVendor block={b} onPick={set} />}
      {b.linkedFrom && (
        <p className="mb-3 rounded-lg bg-canvas px-3 py-2 text-xs text-muted">
          Copied from {b.linkedFrom.project} on {formatDate(b.linkedFrom.at)}.
          {b.nextReview ? ` Review it again by ${formatDate(b.nextReview)}.` : " Set a review date below."}
        </p>
      )}
      <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
        {DETAILS.map((d) =>
          edit || b[d.key].trim() ? (
            <div key={d.key}>
              <dt className="text-xs text-faint">{d.label}</dt>
              <dd>
                {edit ? (
                  <input aria-label={d.label} className={field} value={b[d.key]} placeholder={d.placeholder} onChange={(e) => set({ [d.key]: e.target.value })} />
                ) : (
                  b[d.key]
                )}
              </dd>
            </div>
          ) : null,
        )}
        {(edit || b.reviewed) && (
          <div>
            <dt className="text-xs text-faint">Reviewed</dt>
            <dd>
              {edit ? <DateField edit value={b.reviewed} label="Date reviewed" onChange={(reviewed) => set({ reviewed })} /> : formatDate(b.reviewed)}
            </dd>
          </div>
        )}
        {(edit || b.nextReview) && (
          <div>
            <dt className="text-xs text-faint">Next review</dt>
            <dd>
              {edit ? <DateField edit value={b.nextReview} label="Next review date" onChange={(nextReview) => set({ nextReview })} /> : formatDate(b.nextReview)}
            </dd>
          </div>
        )}
      </dl>

      <h3 className="mt-4 text-xs font-medium uppercase tracking-wide text-faint">Evidence</h3>
      <ul className="mt-1 divide-y divide-line text-sm">
        {VENDOR_EVIDENCE.map((e) => {
          const item = b.evidence[e.key];
          const Icon = ICON[item.status];
          return (
            <li key={e.key} className="flex flex-wrap items-start justify-between gap-2 py-2">
              <span className="min-w-0 flex-1">
                {e.label}
                <span className="block text-xs text-faint">{e.why}</span>
                {edit ? (
                  <input
                    aria-label={`Link or location for ${e.label}`}
                    className={`${field} mt-1 text-xs`}
                    value={item.link}
                    placeholder="Web address, or where to find it"
                    onChange={(ev) => setEvidence(e.key, { link: ev.target.value })}
                  />
                ) : item.link.trim() ? (
                  isWebUrl(item.link) ? (
                    <a href={item.link} target="_blank" rel="noopener noreferrer" className="mt-0.5 inline-flex items-center gap-1 break-all text-xs text-orange-soft underline underline-offset-2 hover:text-ink">
                      <IconExternalLink size={12} aria-hidden /> {item.link}
                      <span className="sr-only">(opens in a new tab)</span>
                    </a>
                  ) : (
                    <span className="mt-0.5 block text-xs text-muted">{item.link}</span>
                  )
                ) : null}
              </span>
              {edit ? (
                <select
                  aria-label={`Status of ${e.label} for ${name}`}
                  value={item.status}
                  onChange={(ev) => setEvidence(e.key, { status: ev.target.value as EvidenceStatus })}
                  className="rounded-full bg-canvas px-2.5 py-1 text-xs text-ink ring-1 ring-line focus:outline-none focus-visible:ring-2 focus-visible:ring-orange"
                >
                  {EVIDENCE_STATUSES.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              ) : (
                <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs ${PILL[item.status]}`}>
                  <Icon size={12} aria-hidden /> {item.status}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

/** A year from today, YYYY-MM-DD: the default review date for a copied vendor. */
function inAYear() {
  const d = new Date(`${today()}T12:00:00`);
  d.setFullYear(d.getFullYear() + 1);
  return d.toISOString().slice(0, 10);
}

/**
 * C-5: start from a vendor already reviewed in another project of this
 * workspace. Copies the details and evidence, keeps its review date or sets
 * one a year out, and records where it came from.
 */
function LinkVendor({ block, onPick }: { block: VendorBlock; onPick: (p: Partial<VendorBlock>) => void }) {
  const { projects } = useWorkspace();
  const options = projects.flatMap((p) =>
    Object.values(p.sections)
      .flat()
      .flatMap((s) => s.blocks ?? [])
      .filter((x): x is VendorBlock => x.type === "vendor" && x.id !== block.id && !!(x.vendor + x.product).trim())
      .map((v) => ({ key: `${p.id}:${v.id}`, label: `${v.product || v.vendor}${v.vendor && v.product ? `, ${v.vendor}` : ""} (${p.name})`, project: p.name, v })),
  );
  if (!options.length) return null;
  return (
    <label className="mb-3 block text-xs text-muted">
      Start from a vendor already reviewed
      <select
        className={`${field} mt-1`}
        value=""
        onChange={(e) => {
          const o = options.find((x) => x.key === e.target.value);
          if (!o) return;
          onPick({
            vendor: o.v.vendor,
            product: o.v.product,
            model: o.v.model,
            terms: o.v.terms,
            reviewed: o.v.reviewed,
            nextReview: o.v.nextReview && o.v.nextReview > today() ? o.v.nextReview : inAYear(),
            evidence: structuredClone(o.v.evidence),
            linkedFrom: { project: o.project, at: today() },
          });
        }}
      >
        <option value="">Choose a vendor profile to copy</option>
        {options.map((o) => (
          <option key={o.key} value={o.key}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
