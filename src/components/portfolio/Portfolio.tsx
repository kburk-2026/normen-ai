"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { IconArrowRight, IconBriefcase, IconPlus } from "@tabler/icons-react";
import Dialog from "@/components/ui/Dialog";
import { today } from "@/lib/format";
import { HideDemosButton, isSample, useHideDemos } from "@/state/hideDemos";
import { registerInUse } from "@/state/register";
import { STATUS_STYLE } from "@/components/projects/ProjectDialogs";
import { TIER_PILL } from "@/components/guardrails/ProjectGuardrails";
import { projectKind, type Project } from "@/content/demo";
import { PHASES } from "@/content/phases";
import { isReady, money, roiResult } from "@/lib/roi";
import { tierOf } from "@/state/guardrails";
import { useWorkspace } from "@/state/ProjectProvider";
import { phaseState, suggestPrefix } from "@/state/project";
import { pulseSummary } from "@/state/pulse";

/** The phase a project is in, or Retired once every checkpoint is passed. */
function phaseOf(p: Project) {
  const current = PHASES.find((ph) => phaseState(p, ph.id) === "current");
  return current ? `0${current.number} ${current.name}` : "Retired";
}

/** Every project in the open workspace: phase, risk tier, yearly net ROI and Pulse, each linking to the project (P1-4). */
export default function Portfolio() {
  const { loaded, projects, cloud } = useWorkspace();
  const [registering, setRegistering] = useState(false);
  const [hideDemos, setHideDemos] = useHideDemos();
  const shown = projects.filter((p) => !(hideDemos && isSample(p)));
  const canEdit = cloud?.role !== "viewer";
  return (
    <div className="mx-auto max-w-6xl px-5 py-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="flex items-center gap-2 font-display text-3xl font-medium tracking-tight">
          <IconBriefcase size={26} className="text-orange" aria-hidden /> Portfolio
        </h1>
        <span className="flex flex-wrap items-center gap-2">
        <HideDemosButton projects={projects} hide={hideDemos} onChange={setHideDemos} />
        {canEdit && (
          <button
            type="button"
            onClick={() => setRegistering(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-sm transition-colors hover:bg-surface"
          >
            <IconPlus size={16} aria-hidden /> Register a tool already in use
          </button>
        )}
        </span>
      </div>
      <RegisterDialog open={registering} onClose={() => setRegistering(false)} />
      <p className="mt-2 max-w-2xl text-muted">
        Every project in {cloud ? <span className="text-ink">{cloud.name}</span> : "this browser"}: where it is, how risky it is,
        what it should return in a year, and how it is doing in use.
      </p>
      {!loaded ? (
        <p className="mt-8 text-sm text-faint">Loading your projects…</p>
      ) : projects.length === 0 ? (
        <p className="mt-8 text-sm text-muted">
          No projects yet.{" "}
          <Link href="/workbench" className="text-orange hover:text-orange-soft">
            Start one in the Project Console
          </Link>
          .
        </p>
      ) : (
        <ul className="mt-8 space-y-3">
          {shown.length === 0 && <li className="text-sm text-muted">Only demos here, and they are hidden.</li>}
          {shown.map((p) => {
            const s = pulseSummary(p.pulse);
            const tier = tierOf(p.guardrails);
            const roi = isReady(p.roi.inputs) ? roiResult(p.roi.inputs) : null;
            return (
              <li key={p.id}>
                <Link
                  href={`/workbench/${p.id}`}
                  className="group grid items-center gap-x-6 gap-y-3 rounded-2xl bg-surface p-4 ring-1 ring-transparent transition-shadow hover:ring-orange sm:grid-cols-[minmax(12rem,1.4fr)_1fr_1fr_1fr_auto]"
                >
                  <span className="min-w-0">
                    <span className="block font-medium">{p.name}</span>
                    <span className="mt-1 flex flex-wrap items-center gap-1.5">
                      <span className={`rounded-full px-2 py-0.5 text-xs ${STATUS_STYLE[p.status]}`}>{p.status}</span>
                      {(p.isDemo || p.caseStudy) && <span className="font-mono text-[11px] text-faint">{projectKind(p)}</span>}
                      {p.registeredAt && <span className="font-mono text-[11px] text-faint">Registered tool</span>}
                    </span>
                  </span>
                  <Cell label="Phase">{phaseOf(p)}</Cell>
                  <Cell label="Risk tier">
                    {tier ? (
                      <span className={`rounded-full px-2 py-0.5 text-xs ${TIER_PILL[tier]}`}>{tier}</span>
                    ) : (
                      <span className="text-faint">Not set</span>
                    )}
                  </Cell>
                  <Cell label="Net per year">
                    {roi ? (
                      <span className={roi.net < 0 ? "text-orange-soft" : ""}>{money(roi.net, p.roi.currency)}</span>
                    ) : (
                      <span className="text-faint">Not modeled</span>
                    )}
                  </Cell>
                  <IconArrowRight size={16} className="hidden text-faint group-hover:text-orange sm:block" aria-hidden />
                  <span className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted sm:col-span-5">
                    <span>Pulse:</span>
                    <span>{s.weeks} {s.weeks === 1 ? "week" : "weeks"} logged</span>
                    <span className={s.pastAlert ? "text-orange-soft" : ""}>{s.pastAlert} past an alert line</span>
                    <span className={s.openIncidents ? "text-orange-soft" : ""}>
                      {s.openIncidents} open {s.openIncidents === 1 ? "incident" : "incidents"}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function Cell({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <span className="text-sm">
      <span className="block text-xs text-faint">{label}</span>
      {children}
    </span>
  );
}

const field = "mt-1.5 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm focus:border-orange focus:outline-none";

/** C-4: record an AI tool people already use, so it gets the Deliver and Retire checks and its skipped checks stay visible. */
function RegisterDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { createProject, updateProject } = useWorkspace();
  const router = useRouter();
  const [name, setName] = useState("");
  const [use, setUse] = useState("");
  const [since, setSince] = useState("");
  const close = () => {
    setName("");
    setUse("");
    setSince("");
    onClose();
  };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const p = createProject(name.trim(), use.trim(), false, "adopt", suggestPrefix(name));
    updateProject(p.id, (x) => registerInUse(x, since, today()));
    close();
    router.push(`/workbench/${p.id}`);
  };
  return (
    <Dialog open={open} onClose={close} title="Register a tool already in use">
      <form onSubmit={submit} className="mt-3 space-y-4 text-sm">
        <p className="text-muted">
          For an AI tool people already use. It starts in Deliver. The earlier checkpoints are marked as skipped with a reason,
          so you can close them out after the fact.
        </p>
        <label className="block">
          <span className="font-medium">Tool name</span>
          <input required value={name} onChange={(e) => setName(e.target.value)} className={field} placeholder="For example, the writing assistant in the LMS" />
        </label>
        <label className="block">
          <span className="font-medium">What it is used for</span>
          <input value={use} onChange={(e) => setUse(e.target.value)} className={field} />
        </label>
        <label className="block">
          <span className="font-medium">In use since</span> <span className="text-faint">(optional)</span>
          <input type="date" value={since} max={today()} onChange={(e) => setSince(e.target.value)} className={field} />
        </label>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={close} className="rounded-full px-4 py-1.5 text-muted hover:text-ink">
            Cancel
          </button>
          <button
            type="submit"
            disabled={!name.trim()}
            className="rounded-full bg-orange px-4 py-1.5 font-medium text-orange-ink transition-colors hover:bg-orange-soft disabled:cursor-not-allowed disabled:bg-canvas disabled:font-normal disabled:text-faint"
          >
            Register
          </button>
        </div>
      </form>
    </Dialog>
  );
}
