import { CHECKPOINTS } from "@/content/lifecycle";
import { PHASES, type PhaseId } from "@/content/phases";
import type { Project } from "@/content/demo";
import { formatDate } from "@/lib/format";
import { addLog } from "./log";
import { criterionMet } from "./project";

/** Phases a tool already in use has been through without Normen: everything before Deliver. */
const BEFORE_DELIVER: PhaseId[] = PHASES.slice(0, PHASES.findIndex((p) => p.id === "deliver")).map((p) => p.id);

/**
 * C-4: register an AI tool already in use. It becomes an Adopt project in
 * Deliver. The earlier checkpoints are recorded as overrides with a plain
 * reason, so their open criteria stay visible to close out after the fact.
 */
export function registerInUse(p: Project, since: string, today: string): Project {
  const reason = `Registered as already in use${since ? ` since ${formatDate(since)}` : ""}. These checks were not run in Normen before it went live.`;
  const day = since || today;
  const next: Project = {
    ...p,
    status: "In Progress",
    registeredAt: today,
    passed: BEFORE_DELIVER,
    passedAt: Object.fromEntries(BEFORE_DELIVER.map((ph) => [ph, day])),
    overrides: BEFORE_DELIVER.map((phase) => ({
      phase,
      reason,
      at: today,
      openCriteria: CHECKPOINTS.filter((c) => c.phase === phase && !criterionMet(p, c.id)).map((c) => c.id),
    })),
  };
  return addLog(next, "Registered as a tool already in use");
}
