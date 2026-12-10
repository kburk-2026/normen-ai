"use client";

import Link from "next/link";
import { IconAlertTriangle, IconLock, IconLockOpen, IconShieldCheck } from "@tabler/icons-react";
import { PHASES, STAGES, type PhaseId } from "@/content/phases";
import { GUARDRAIL_LABELS, guardrailsFor, isHigherEd, lifecycleFor } from "@/content/lifecycle";
import { useProject } from "@/state/ProjectProvider";
import { displayId, phaseState, type PhaseState } from "@/state/project";
import { requiredFor, stateOf, tierOf } from "@/state/guardrails";
import { GUARD_STATUS_PILL, HigherEdTag } from "@/components/guardrails/ProjectGuardrails";
import CheckpointPanel from "./CheckpointPanel";
import StatusButton from "./StatusButton";
import { ActivityMeta, ActivityTitle } from "./ActivityDrawer";

/** A phase's activities, guardrails and checkpoint. Used in the All phases list and each phase's Checklist section. */
export default function PhaseChecklist({
  phase: id,
  justPassed,
  onPassed,
}: {
  phase: PhaseId;
  justPassed: boolean;
  onPassed: (p: PhaseId) => void;
}) {
  const { project } = useProject();
  const { activities: ACTIVITIES } = lifecycleFor(project.track);
  const GUARDRAILS = guardrailsFor(project.track, project.guardrails.higherEd);
  const phase = PHASES.find((p) => p.id === id)!;
  const state = phaseState(project, id);
  const acts = ACTIVITIES.filter((a) => a.phase === id);
  const guards = GUARDRAILS.filter((g) => g.phase === id);
  const tier = tierOf(project.guardrails);
  const required = new Set(tier ? requiredFor(tier, project.guardrails.higherEd) : []);

  return (
    <>
      <p className="pt-4 text-sm text-muted">{phase.summary}</p>

      <ul className="mt-3 divide-y divide-line">
        {acts.map((a) => (
          <li key={a.id} className="grid grid-cols-[28px_72px_1fr_auto] items-start gap-3 py-3">
            <StatusButton activity={a} locked={state === "locked"} />
            <span className="pt-0.5 font-mono text-xs text-faint">{displayId(project, a.id)}</span>
            <span>
              <ActivityTitle id={a.id} title={a.title} className="block text-sm" />
              <span className="mt-0.5 block text-sm text-muted">{a.detail}</span>
              <ActivityMeta id={a.id} />
            </span>
            <span className={`rounded-full px-2 py-0.5 text-xs ${STAGES[a.stage].tag}`}>{STAGES[a.stage].label}</span>
          </li>
        ))}
      </ul>

      <div className="mt-4 grid items-start gap-3 md:grid-cols-2">
        <div className="rounded-xl bg-canvas p-4">
          <h3 className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-steel-soft">
            <IconShieldCheck size={14} aria-hidden /> Guardrails
          </h3>
          <ul className="mt-2 space-y-2">
            {guards.map((g) => {
              const st = stateOf(project.guardrails, g.id).status;
              return (
                <li key={g.id} className="text-sm">
                  <span className="mr-2 rounded-full bg-steel-bg px-2 py-0.5 text-xs text-steel-soft">
                    {GUARDRAIL_LABELS[g.category]}
                  </span>
                  {g.title}
                  {isHigherEd(g.id) && <HigherEdTag small />}
                  <span className="mt-1 flex flex-wrap gap-1.5">
                    {required.has(g.id) && <span className="rounded-full bg-orange-bg px-2 py-0.5 text-[11px] text-orange-soft">Required</span>}
                    <span className={`rounded-full px-2 py-0.5 text-[11px] ${GUARD_STATUS_PILL[st]}`}>{st}</span>
                  </span>
                </li>
              );
            })}
          </ul>
          <Link href={`/workbench/${project.id}/guardrails`} className="mt-3 inline-block text-xs text-orange hover:text-orange-soft">
            {tier ? `${tier} tier: update guardrails` : "Set the risk tier"}
          </Link>
        </div>
        <CheckpointPanel phase={id} justPassed={justPassed} onPassed={onPassed} />
      </div>
    </>
  );
}

/** started: false shows a current phase with nothing touched as Not started (P1-1). */
export function PhaseBadge({ state, flagged, started = true }: { state: PhaseState; flagged: boolean; started?: boolean }) {
  if (flagged)
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-tan-bg px-2.5 py-0.5 text-xs text-tan-soft">
        <IconAlertTriangle size={13} aria-hidden /> Passed with override
      </span>
    );
  if (state === "passed")
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-orange-bg px-2.5 py-0.5 text-xs text-orange-soft">
        <IconLockOpen size={13} aria-hidden /> Checkpoint passed
      </span>
    );
  if (state === "current" && !started)
    return <span className="rounded-full bg-canvas px-2.5 py-0.5 text-xs text-muted ring-1 ring-line">Not started</span>;
  if (state === "current")
    return <span className="rounded-full bg-steel-bg px-2.5 py-0.5 text-xs text-steel-soft">In progress</span>;
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-canvas px-2.5 py-0.5 text-xs text-faint">
      <IconLock size={13} aria-hidden /> Locked
    </span>
  );
}
