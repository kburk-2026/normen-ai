import type { PhaseId, StageId } from "./phases";

export type Activity = {
  /** Display ID, NRM-<phase><nn>. */
  id: string;
  phase: PhaseId;
  stage: StageId;
  title: string;
  detail: string;
};

export type GuardrailCategory =
  | "privacy"
  | "bias"
  | "human-review"
  | "security"
  | "transparency"
  | "compliance"
  | "academic"
  | "accessibility";

export const GUARDRAIL_LABELS: Record<GuardrailCategory, string> = {
  privacy: "Privacy",
  bias: "Bias",
  "human-review": "Human review",
  security: "Security",
  transparency: "Transparency",
  compliance: "Compliance",
  academic: "Academic",
  accessibility: "Accessibility",
};

export type Guardrail = {
  id: string;
  phase: PhaseId;
  category: GuardrailCategory;
  title: string;
  detail: string;
};

export type ScorecardItem = {
  id: string;
  phase: PhaseId;
  metric: string;
  /** How it is measured. */
  measure: string;
  /** An example target. Teams set their own; these are illustrations. */
  exampleTarget: string;
};

export type CheckpointCriterion = {
  id: string;
  phase: PhaseId;
  text: string;
};

export const ACTIVITIES: Activity[] = [
  // 1 Conceive
  { id: "NRM-101", phase: "conceive", stage: "ideation", title: "Confirm the problem", detail: "Write the problem in the words of the people who have it, with how often it happens and what it costs today." },
  { id: "NRM-102", phase: "conceive", stage: "ideation", title: "Decide whether AI belongs in the answer", detail: "Weigh AI against rules, automation or a process fix. Run the Fit Check and keep the result." },
  { id: "NRM-103", phase: "conceive", stage: "ideation", title: "Form the team", detail: "Name a product owner, a business sponsor, a data owner and an engineering lead." },
  { id: "NRM-104", phase: "conceive", stage: "data", title: "Find the data", detail: "List where the data lives, who owns it, and whether you are allowed to use it for this." },
  { id: "NRM-105", phase: "conceive", stage: "ideation", title: "Measure the baseline", detail: "Record how the work performs today, so there is something to beat." },

  // 2 Plan
  { id: "NRM-201", phase: "plan", stage: "data", title: "Set data requirements", detail: "Sources, volume, labels, freshness and who keeps them up to date." },
  { id: "NRM-202", phase: "plan", stage: "ideation", title: "Set functional requirements", detail: "What it does for the user, its inputs and outputs, and where it sits in their workflow." },
  { id: "NRM-203", phase: "plan", stage: "ideation", title: "Set model requirements", detail: "Accuracy floor, speed, cost per run and how explainable the output must be." },
  { id: "NRM-204", phase: "plan", stage: "ideation", title: "Plan the human fallback", detail: "Decide what happens when the model is wrong, unsure or down." },
  { id: "NRM-205", phase: "plan", stage: "ideation", title: "Win approval to build", detail: "Take the business case, risks and requirements to the sponsor for a go or no-go." },

  // 3 Develop
  { id: "NRM-301", phase: "develop", stage: "data", title: "Prepare and label the data", detail: "Clean, label and split the data. Record the version you train on." },
  { id: "NRM-302", phase: "develop", stage: "rnd", title: "Run model experiments", detail: "Start with a simple baseline, then try a few candidates. Log every run." },
  { id: "NRM-303", phase: "develop", stage: "rnd", title: "Guard the MVP from scope creep", detail: "Keep a cut list. New asks go to the backlog, not the build." },
  { id: "NRM-304", phase: "develop", stage: "rnd", title: "Build the prototype", detail: "Put the best model into the real workflow behind a simple interface." },

  // 4 Qualify
  { id: "NRM-401", phase: "qualify", stage: "deployment", title: "Pilot with real users", detail: "A small group uses it on real work with real data." },
  { id: "NRM-402", phase: "qualify", stage: "rnd", title: "Compare pilot results to lab results", detail: "Find where the model does worse in real use than it did in testing, and why." },
  { id: "NRM-403", phase: "qualify", stage: "rnd", title: "Test the edge cases", detail: "Bad inputs, missing fields, unusual cases and deliberate misuse." },
  { id: "NRM-404", phase: "qualify", stage: "deployment", title: "Write the user guidance", detail: "What it is for, what it is not for, and how to report a bad output." },

  // 5 Launch
  { id: "NRM-501", phase: "launch", stage: "deployment", title: "Soft launch to a small group", detail: "Release to one team or region first and watch closely." },
  { id: "NRM-502", phase: "launch", stage: "deployment", title: "Train users and support", detail: "Short training for users; a runbook for whoever takes the support calls." },
  { id: "NRM-503", phase: "launch", stage: "deployment", title: "Turn on monitoring", detail: "Accuracy, drift, usage and errors on a dashboard, each with an alert owner." },
  { id: "NRM-504", phase: "launch", stage: "deployment", title: "Widen the rollout", detail: "Expand in steps, checking the numbers before each one." },

  // 6 Deliver
  { id: "NRM-601", phase: "deliver", stage: "deployment", title: "Run it in production", detail: "A named owner, a support rota and a target for uptime and response time." },
  { id: "NRM-602", phase: "deliver", stage: "deployment", title: "Watch for drift", detail: "Track whether the inputs or the accuracy are moving away from what you trained on." },
  { id: "NRM-603", phase: "deliver", stage: "rnd", title: "Keep improving", detail: "Retrain on a schedule or when drift alerts fire. Log every model change." },
  { id: "NRM-604", phase: "deliver", stage: "deployment", title: "Collect user feedback", detail: "A one-click way to flag a bad output, reviewed every week." },

  // 7 Retire
  { id: "NRM-701", phase: "retire", stage: "deployment", title: "Decide to retire", detail: "Value has dropped below cost, a better option exists, or the rules have changed." },
  { id: "NRM-702", phase: "retire", stage: "deployment", title: "Plan the switch-over", detail: "Tell users early and move them to the replacement or the old process." },
  { id: "NRM-703", phase: "retire", stage: "deployment", title: "Decommission the model", detail: "Turn it off, remove its access and shut down what it runs on." },
  { id: "NRM-704", phase: "retire", stage: "data", title: "Delete or archive the data", detail: "Training data, logs and outputs, each handled under your retention policy." },
];

export const GUARDRAILS: Guardrail[] = [
  { id: "G-101", phase: "conceive", category: "bias", title: "Name everyone it affects", detail: "List the people the system makes decisions about, not only the people who use it." },
  { id: "G-102", phase: "conceive", category: "compliance", title: "Check the use case against policy", detail: "Confirm with legal or compliance that the use is allowed and how much risk it carries." },
  { id: "G-201", phase: "plan", category: "privacy", title: "Privacy review", detail: "Map the personal data, collect only what you need, and set how long you keep it." },
  { id: "G-202", phase: "plan", category: "human-review", title: "Choose the human review points", detail: "Decide which outputs a person must approve before they take effect." },
  { id: "G-301", phase: "develop", category: "bias", title: "Bias testing", detail: "Compare error rates across the groups that matter, such as region, role or language." },
  { id: "G-302", phase: "develop", category: "transparency", title: "Keep an experiment log", detail: "Record the data version, model, settings and results of every run so they can be repeated." },
  { id: "G-401", phase: "qualify", category: "human-review", title: "Review pilot outputs", detail: "Reviewers check a sample of outputs every week of the pilot." },
  { id: "G-402", phase: "qualify", category: "security", title: "Security review", detail: "Access controls, misuse of inputs, and where data goes when it leaves your systems." },
  { id: "G-501", phase: "launch", category: "transparency", title: "Tell people it is AI", detail: "Label AI outputs and explain how to reach a person." },
  { id: "G-502", phase: "launch", category: "human-review", title: "Have an off switch", detail: "Someone named can turn it off and fall back to the old process within the hour." },
  { id: "G-601", phase: "deliver", category: "bias", title: "Repeat the bias tests", detail: "Rerun the Develop bias tests every quarter and after every retrain." },
  { id: "G-602", phase: "deliver", category: "human-review", title: "Incident process", detail: "A way to report harm, a person who triages it, and a record of what was done." },
  { id: "G-701", phase: "retire", category: "privacy", title: "Follow the retention policy", detail: "Delete what must go and keep only what you are required to keep." },
  { id: "G-702", phase: "retire", category: "transparency", title: "Write down the lessons", detail: "What worked, what did not, and what the next team should know." },
];

export const SCORECARD: ScorecardItem[] = [
  { id: "S-101", phase: "conceive", metric: "Baseline cost of the problem", measure: "Hours per month or error rate today", exampleTarget: "Measured before any build" },
  { id: "S-201", phase: "plan", metric: "Agreed model targets", measure: "Accuracy, speed and cost targets in the requirements", exampleTarget: "Signed off by the sponsor" },
  { id: "S-301", phase: "develop", metric: "Offline accuracy", measure: "Score on held-out test data", exampleTarget: "Meets the Plan target" },
  { id: "S-302", phase: "develop", metric: "Fairness gap", measure: "Largest error rate difference between groups", exampleTarget: "Under 5 points" },
  { id: "S-401", phase: "qualify", metric: "Pilot accuracy", measure: "Reviewed sample of real outputs", exampleTarget: "Within 5 points of lab accuracy" },
  { id: "S-402", phase: "qualify", metric: "Time saved", measure: "Minutes per task, pilot group against baseline", exampleTarget: "At least 20% faster" },
  { id: "S-501", phase: "launch", metric: "Adoption", measure: "Share of eligible users active weekly", exampleTarget: "60% by week four" },
  { id: "S-502", phase: "launch", metric: "Incidents", measure: "Reported harms or serious errors", exampleTarget: "None unresolved after 48 hours" },
  { id: "S-601", phase: "deliver", metric: "Drift", measure: "Change in input mix or accuracy since the last retrain", exampleTarget: "Alert when accuracy drops 3 points" },
  { id: "S-602", phase: "deliver", metric: "Flagged outputs", measure: "Share of outputs users mark as wrong", exampleTarget: "Under 2%" },
  { id: "S-701", phase: "retire", metric: "Clean shutdown", measure: "Data stores, keys and jobs left running", exampleTarget: "Zero" },
];

export const CHECKPOINTS: CheckpointCriterion[] = [
  { id: "C-101", phase: "conceive", text: "The sponsor agrees the problem is real and worth solving." },
  { id: "C-102", phase: "conceive", text: "AI is the right answer: Fit Check 70 or above, or a written reason to go ahead." },
  { id: "C-103", phase: "conceive", text: "The team is named." },
  { id: "C-201", phase: "plan", text: "Data, functional and model requirements are approved." },
  { id: "C-202", phase: "plan", text: "The privacy review is done." },
  { id: "C-203", phase: "plan", text: "The sponsor approves the build." },
  { id: "C-301", phase: "develop", text: "The model meets the offline targets." },
  { id: "C-302", phase: "develop", text: "Bias tests pass, or every gap has a written fix." },
  { id: "C-303", phase: "develop", text: "The prototype is demoed to the sponsor." },
  { id: "C-401", phase: "qualify", text: "Pilot results hold up against lab results." },
  { id: "C-402", phase: "qualify", text: "Reviewers and security sign off." },
  { id: "C-403", phase: "qualify", text: "The rollback plan has been tested." },
  { id: "C-501", phase: "launch", text: "The soft launch meets its targets." },
  { id: "C-502", phase: "launch", text: "Monitoring is live and every alert has an owner." },
  { id: "C-601", phase: "deliver", text: "Quarterly reviews are held and every model change is logged." },
  { id: "C-602", phase: "deliver", text: "A retirement trigger is met and the sponsor agrees." },
  { id: "C-701", phase: "retire", text: "The model is off and nothing depends on it." },
  { id: "C-702", phase: "retire", text: "Data is deleted or archived under policy." },
  { id: "C-703", phase: "retire", text: "Lessons are written up and shared." },
];

// ---------- Build or Adopt (P0-2) ----------

/**
 * A project either builds a model or adopts a vendor's AI tool. Adopt keeps
 * every ID (so progress carries over if a project switches) and swaps the
 * wording of the items that assume model building. Approved with the P0-2
 * mockup on 2026-12-02.
 */
export type Track = "build" | "adopt";

export const TRACK_LABEL: Record<Track, string> = { build: "Build", adopt: "Adopt" };

const ADOPT_ACTIVITIES: Record<string, Pick<Activity, "title" | "detail">> = {
  "NRM-201": { title: "Decide what data the tool may see", detail: "What it needs to do the job, and what must never go into it." },
  "NRM-203": { title: "Set tool requirements", detail: "Quality bar, cost per seat, and the data terms and accessibility you require." },
  "NRM-301": { title: "Shortlist vendors", detail: "Compare two or three tools against your requirements. Collect each vendor's evidence in a Vendor block." },
  "NRM-302": { title: "Run a sandbox trial", detail: "Try the shortlist on your own examples, with no live data, and record the results." },
  "NRM-304": { title: "Configure the chosen tool", detail: "Settings, prompts or templates, who has access, and where it sits in the work." },
  "NRM-402": { title: "Compare pilot results to the sandbox trial", detail: "Find where the tool does worse on real work than it did in the trial, and why." },
  "NRM-403": { title: "Test the edge cases", detail: "Bad inputs, unusual cases, and prompts that try to get around its rules." },
};

const ADOPT_CHECKPOINTS: Record<string, string> = {
  "C-301": "The chosen tool meets the trial targets on your own examples.",
  "C-302": "Outputs are checked across the groups that matter, such as course level or language, or every gap has a written fix.",
  "C-303": "The configured tool is demoed to the sponsor, and the vendor's data terms are signed off.",
  "C-401": "Pilot results hold up against the sandbox trial.",
};

const ADOPT_SCORECARD: Record<string, Pick<ScorecardItem, "metric" | "measure" | "exampleTarget">> = {
  "S-301": { metric: "Output quality", measure: "Share of trial outputs reviewers rate usable", exampleTarget: "80% or more" },
  "S-302": { metric: "Accessibility pass rate", measure: "Share of outputs that pass an accessibility check", exampleTarget: "100%" },
  "S-401": { metric: "Pilot output quality", measure: "Reviewed sample of real outputs", exampleTarget: "Within 5 points of the trial" },
};

/**
 * The higher-ed pack: guardrails a provost, registrar or counsel asks about
 * first. On for every new project; a project can switch it off. Not legal
 * advice: each one points to counsel or the registrar.
 */
export const HIGHER_ED_GUARDRAILS: Guardrail[] = [
  { id: "HE-101", phase: "conceive", category: "academic", title: "Academic integrity", detail: "Check the use against the academic integrity policy: how students may use it, how use is disclosed, and how suspected misuse is handled." },
  { id: "HE-102", phase: "conceive", category: "compliance", title: "Faculty governance sign-off", detail: "Find which body (faculty senate, curriculum or academic policy committee) must review uses that touch teaching, grading or academic policy, and record its sign-off." },
  { id: "HE-201", phase: "plan", category: "privacy", title: "FERPA and student data", detail: "List any student education records it uses. Confirm with the registrar and counsel which FERPA exception covers the use, and that the data goes no further." },
  { id: "HE-202", phase: "plan", category: "compliance", title: "Vendor data agreement", detail: "If a vendor touches institution data: a signed agreement on use of student data, no training on it without consent, breach notice, and return or deletion at the end." },
  { id: "HE-203", phase: "plan", category: "compliance", title: "Copyright and IP of AI output", detail: "Decide who owns what it produces, check that course materials and other inputs may be used this way, and follow the institution's IP policy for faculty and student work." },
  { id: "HE-401", phase: "qualify", category: "accessibility", title: "Accessibility (WCAG 2.1 AA)", detail: "Test that the tool and what it produces meet WCAG 2.1 AA, including screen readers and keyboard use. Confirm current ADA Title II deadlines with counsel." },
];

export const isHigherEd = (id: string) => id.startsWith("HE-");

const ADOPT_GUARDRAILS: Record<string, Pick<Guardrail, "title" | "detail">> = {
  "G-302": { title: "Keep a trial log", detail: "Record the tool and version, settings, examples used and results, so the trial can be repeated." },
};

export type Lifecycle = {
  activities: Activity[];
  checkpoints: CheckpointCriterion[];
  scorecard: ScorecardItem[];
  guardrails: Guardrail[];
};

const BUILD: Lifecycle = { activities: ACTIVITIES, checkpoints: CHECKPOINTS, scorecard: SCORECARD, guardrails: GUARDRAILS };
const ADOPT: Lifecycle = {
  activities: ACTIVITIES.map((a) => ({ ...a, ...ADOPT_ACTIVITIES[a.id] })),
  checkpoints: CHECKPOINTS.map((c) => (ADOPT_CHECKPOINTS[c.id] ? { ...c, text: ADOPT_CHECKPOINTS[c.id] } : c)),
  scorecard: SCORECARD.map((s) => ({ ...s, ...ADOPT_SCORECARD[s.id] })),
  guardrails: GUARDRAILS.map((g) => ({ ...g, ...ADOPT_GUARDRAILS[g.id] })),
};

/**
 * A project's guardrails: its track's list plus, when the pack is on, the
 * higher-ed pack, in phase order (the pack after the base list in each phase).
 */
export function guardrailsFor(track: Track | undefined, higherEd: boolean | undefined): Guardrail[] {
  const base = lifecycleFor(track).guardrails;
  if (!higherEd) return base;
  return PHASE_ORDER.flatMap((ph) => [...base.filter((g) => g.phase === ph), ...HIGHER_ED_GUARDRAILS.filter((g) => g.phase === ph)]);
}

const PHASE_ORDER: PhaseId[] = ["conceive", "plan", "develop", "qualify", "launch", "deliver", "retire"];

/** The activities, checkpoints, measures and guardrails, worded for a project's track. */
export function lifecycleFor(track: Track | undefined): Lifecycle {
  return track === "adopt" ? ADOPT : BUILD;
}

/**
 * C-3: the NIST AI RMF 1.0 function each guardrail mainly serves
 * (Govern, Map, Measure, Manage). Karen confirmed every tag 2026-12-11; a
 * new guardrail needs a tag she has confirmed too.
 */
export type NistFunction = "Govern" | "Map" | "Measure" | "Manage";
export const NIST_FUNCTION: Record<string, NistFunction> = {
  "G-101": "Map",
  "G-102": "Govern",
  "G-201": "Measure",
  "G-202": "Map",
  "G-301": "Measure",
  "G-302": "Measure",
  "G-401": "Measure",
  "G-402": "Measure",
  "G-501": "Govern",
  "G-502": "Manage",
  "G-601": "Manage",
  "G-602": "Manage",
  "G-701": "Govern",
  "G-702": "Manage",
  "HE-101": "Govern",
  "HE-102": "Govern",
  "HE-201": "Govern",
  "HE-202": "Govern",
  "HE-203": "Govern",
  "HE-401": "Measure",
};
