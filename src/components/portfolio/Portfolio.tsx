"use client";

import Link from "next/link";
import { IconArrowRight, IconBriefcase } from "@tabler/icons-react";
import { STATUS_STYLE } from "@/components/projects/ProjectDialogs";
import { TIER_PILL } from "@/components/guardrails/ProjectGuardrails";
import { projectKind, type Project } from "@/content/demo";
import { PHASES } from "@/content/phases";
import { isReady, money, roiResult } from "@/lib/roi";
import { tierOf } from "@/state/guardrails";
import { useWorkspace } from "@/state/ProjectProvider";
import { phaseState } from "@/state/project";
import { pulseSummary } from "@/state/pulse";

/** The phase a project is in, or Retired once every checkpoint is passed. */
function phaseOf(p: Project) {
  const current = PHASES.find((ph) => phaseState(p, ph.id) === "current");
  return current ? `0${current.number} ${current.name}` : "Retired";
}

/** Every project in the open workspace: phase, risk tier, yearly net ROI and Pulse, each linking to the project (P1-4). */
export default function Portfolio() {
  const { loaded, projects, cloud } = useWorkspace();
  return (
    <div className="mx-auto max-w-6xl px-5 py-12">
      <h1 className="flex items-center gap-2 font-display text-3xl font-medium tracking-tight">
        <IconBriefcase size={26} className="text-orange" aria-hidden /> Portfolio
      </h1>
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
          {projects.map((p) => {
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
