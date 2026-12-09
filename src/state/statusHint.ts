import { PHASES, type PhaseId } from "@/content/phases";
import { ACTIVITIES, CHECKPOINTS } from "@/content/lifecycle";
import type { Project, ProjectStatus } from "@/content/demo";
import { criterionMet, phaseState } from "./project";

/**
 * P1-1: the project status is set by hand, so it can disagree with the
 * phases. These helpers spot the disagreement; the sidebar asks, and the
 * status never changes on its own.
 */

/** Work has started in a phase: an activity moved off To do, or a criterion is met. */
export function phaseStarted(p: Project, phase: PhaseId): boolean {
  return (
    p.passed.includes(phase) ||
    ACTIVITIES.some((a) => a.phase === phase && (p.activities[a.id] ?? "todo") !== "todo") ||
    CHECKPOINTS.some((c) => c.phase === phase && criterionMet(p, c.id))
  );
}

/** What a phase header says: passed, In progress, Not started or Locked. */
export type PhaseLabel = "passed" | "in-progress" | "not-started" | "locked";

export function phaseLabel(p: Project, phase: PhaseId): PhaseLabel {
  const s = phaseState(p, phase);
  if (s === "passed") return "passed";
  if (s === "locked") return "locked";
  return phaseStarted(p, phase) ? "in-progress" : "not-started";
}

export type StatusHintKind = "draft-started" | "all-passed" | "complete-open";

export type StatusHint = { kind: StatusHintKind; note: string; to: ProjectStatus; keep: string };

/** The disagreement to ask about, if any. In Review never prompts. */
export function statusHint(p: Project): StatusHint | null {
  const allPassed = PHASES.every((ph) => p.passed.includes(ph.id));
  const current = PHASES.find((ph) => phaseState(p, ph.id) === "current");
  if (p.status === "Draft" && PHASES.some((ph) => phaseStarted(p, ph.id))) {
    const where = PHASES.filter((ph) => phaseStarted(p, ph.id)).pop();
    return { kind: "draft-started", note: `Work has started in ${where?.name ?? "this project"}.`, to: "In Progress", keep: "Keep Draft" };
  }
  if (allPassed && p.status !== "Complete" && p.status !== "In Review") {
    return { kind: "all-passed", note: "Every checkpoint is passed, through Retire.", to: "Complete", keep: "Not yet" };
  }
  if (p.status === "Complete" && !allPassed && current) {
    return { kind: "complete-open", note: `${current.name} is still open, so not every phase is done.`, to: "In Progress", keep: "Keep Complete" };
  }
  return null;
}

/** The hint to show: none when this kind was answered with Keep. */
export function visibleHint(p: Project): StatusHint | null {
  const h = statusHint(p);
  return h && !p.statusKept?.includes(h.kind) ? h : null;
}

/** Keep: hide this kind of prompt for the project. Changing the status clears every Keep. */
export function keepStatus(p: Project, kind: StatusHintKind): Project {
  return p.statusKept?.includes(kind) ? p : { ...p, statusKept: [...(p.statusKept ?? []), kind] };
}
