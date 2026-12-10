import { GUARDRAILS, HIGHER_ED_GUARDRAILS, guardrailsFor, type Track } from "@/content/lifecycle";
import type { Project } from "@/content/demo";
import {
  GUARDRAIL_STATUSES,
  HIGHER_ED_TIER_ADDS,
  TIERS,
  TIER_ADDS,
  TIER_QUESTIONS,
  emptyGuardrailPlan,
  type GuardrailPlan,
  type GuardrailState,
  type GuardrailStatus,
  type Tier,
} from "@/content/riskTier";
import { addLog } from "./log";

/** The tier, once every question is answered: the highest tier any answer reaches. */
export function tierOf(plan: GuardrailPlan): Tier | null {
  let tier: Tier = "Low";
  for (const q of TIER_QUESTIONS) {
    const a = q.answers[plan.answers[q.id]];
    if (!a) return null;
    if (TIERS.indexOf(a.tier) > TIERS.indexOf(tier)) tier = a.tier;
  }
  return tier;
}

/** The answers that set the tier, in words. */
export function tierReasons(plan: GuardrailPlan): string[] {
  const tier = tierOf(plan);
  if (!tier) return [];
  return TIER_QUESTIONS.map((q) => q.answers[plan.answers[q.id]]).filter((a) => a.tier === tier).map((a) => a.label);
}

/** One sentence on what set the tier, for the page and the exports. */
export function tierExplanation(plan: GuardrailPlan): string {
  const tier = tierOf(plan);
  if (!tier) return "";
  return tier === "Low" ? "Every answer points to Low" : `Set by: ${tierReasons(plan).join("; ")}`;
}

/** The guardrails a tier requires: its own and every lower tier's, plus the higher-ed pack's when it is on. */
export const requiredFor = (tier: Tier, higherEd = false): string[] =>
  TIERS.slice(0, TIERS.indexOf(tier) + 1).flatMap((t) => [...TIER_ADDS[t], ...(higherEd ? HIGHER_ED_TIER_ADDS[t] : [])]);

export const stateOf = (plan: GuardrailPlan, id: string): GuardrailState => plan.statuses[id] ?? { status: "To do", reason: "" };

export function coverage(plan: GuardrailPlan) {
  const tier = tierOf(plan);
  const required = tier ? requiredFor(tier, plan.higherEd) : [];
  return {
    tier,
    required: required.length,
    inPlace: required.filter((id) => stateOf(plan, id).status === "In place").length,
    answered: TIER_QUESTIONS.filter((q) => q.answers[plan.answers[q.id]]).length,
  };
}

const titleOf = (id: string, track?: Track) => guardrailsFor(track, true).find((g) => g.id === id)?.title ?? id;
const withPlan = (p: Project, plan: GuardrailPlan): Project => ({ ...p, guardrails: plan });

export function setAnswer(p: Project, questionId: string, answer: number, today: string): Project {
  if (p.guardrails.answers[questionId] === answer) return p;
  const before = tierOf(p.guardrails);
  const plan = { ...p.guardrails, answers: { ...p.guardrails.answers, [questionId]: answer } };
  const after = tierOf(plan);
  let next = addLog(withPlan(p, plan), "Risk tier questions answered", `tier-answers:${today}`);
  if (after !== before && after) next = addLog(next, before ? `Risk tier changed: ${before} to ${after}` : `Risk tier set: ${after}`);
  return next;
}

/** C-2: In place needs evidence. */
export const hasEvidence = (s: GuardrailState) => !!s.evidence?.trim();

export function setGuardrailStatus(p: Project, id: string, status: GuardrailStatus): Project {
  const prev = stateOf(p.guardrails, id);
  if (prev.status === status) return p;
  if (status === "In place" && !hasEvidence(prev)) return p;
  const plan = { ...p.guardrails, statuses: { ...p.guardrails.statuses, [id]: { ...prev, status } } };
  return addLog(withPlan(p, plan), `Guardrail: ${titleOf(id, p.track)}, ${prev.status} to ${status}`);
}

export function setGuardrailReason(p: Project, id: string, reason: string, today: string): Project {
  const prev = stateOf(p.guardrails, id);
  if (prev.reason === reason) return p;
  const plan = { ...p.guardrails, statuses: { ...p.guardrails.statuses, [id]: { ...prev, reason } } };
  return addLog(withPlan(p, plan), `Guardrail reason edited: ${titleOf(id, p.track)}`, `guard-reason:${id}:${today}`);
}

/** Evidence edits are logged once a day. Clearing it on an In place guardrail moves it back to In progress. */
export function setGuardrailEvidence(p: Project, id: string, evidence: string, today: string): Project {
  const prev = stateOf(p.guardrails, id);
  if ((prev.evidence ?? "") === evidence) return p;
  const demote = prev.status === "In place" && !evidence.trim();
  const state: GuardrailState = { ...prev, evidence: evidence || undefined, ...(demote ? { status: "In progress" as const } : {}) };
  if (!state.evidence) delete state.evidence;
  const plan = { ...p.guardrails, statuses: { ...p.guardrails.statuses, [id]: state } };
  const next = addLog(withPlan(p, plan), `Guardrail evidence edited: ${titleOf(id, p.track)}`, `guard-evidence:${id}:${today}`);
  return demote ? addLog(next, `Guardrail: ${titleOf(id, p.track)}, In place to In progress (evidence removed)`) : next;
}

/** Switch the higher-ed pack on or off. Statuses are kept either way, so switching back restores them. */
export function setHigherEd(p: Project, on: boolean): Project {
  if (!!p.guardrails.higherEd === on) return p;
  const plan = { ...p.guardrails };
  if (on) plan.higherEd = true;
  else delete plan.higherEd;
  return addLog(withPlan(p, plan), on ? "Higher-ed guardrail pack switched on" : "Higher-ed guardrail pack switched off");
}

/** Repair a saved plan: unknown questions, answers and guardrails are dropped. */
export function normalizeGuardrailPlan(raw: unknown): GuardrailPlan {
  if (!raw || typeof raw !== "object") return emptyGuardrailPlan();
  const r = raw as Partial<GuardrailPlan>;
  const answers: Record<string, number> = {};
  for (const q of TIER_QUESTIONS) {
    const a = (r.answers ?? {})[q.id];
    if (typeof a === "number" && Number.isInteger(a) && a >= 0 && a < q.answers.length) answers[q.id] = a;
  }
  const statuses: Record<string, GuardrailState> = {};
  for (const g of [...GUARDRAILS, ...HIGHER_ED_GUARDRAILS]) {
    const s = (r.statuses ?? {})[g.id] as Partial<GuardrailState> | undefined;
    if (s && GUARDRAIL_STATUSES.includes(s.status as GuardrailStatus)) {
      statuses[g.id] = {
        status: s.status as GuardrailStatus,
        reason: typeof s.reason === "string" ? s.reason : "",
        ...(typeof s.evidence === "string" && s.evidence ? { evidence: s.evidence } : {}),
      };
    }
  }
  return { answers, statuses, ...(r.higherEd === true ? { higherEd: true } : {}) };
}
