import Link from "next/link";
import { IconBook } from "@tabler/icons-react";
import TierRules from "@/components/guardrails/TierRules";
import { PHASES, STAGES, type StageId } from "@/content/phases";
import { ACTIVITIES, CHECKPOINTS, GUARDRAILS, GUARDRAIL_LABELS, HIGHER_ED_GUARDRAILS, SCORECARD } from "@/content/lifecycle";

/**
 * The Field Guide: how to use Normen, why the method works the way it does,
 * and a phase-by-phase reference. Plain language; no product or author credits.
 */

const STAGE_NOTES: Record<StageId, string> = {
  ideation: "Find the problem, decide whether AI fits, and agree what success looks like.",
  data: "Find the data, check you may use it, and get it ready.",
  rnd: "Try approaches, test them, and prove one works in practice.",
  deployment: "Release it, run it, watch it, and retire it when it stops earning its place.",
};

type Topic = { id: string; title: string; body: React.ReactNode };

const USING: Topic[] = [
  {
    id: "console",
    title: "Projects and the Console",
    body: (
      <>
        <p>
          The <Link href="/workbench">Console</Link> lists your projects. Each one is either <b>Building a model</b> or{" "}
          <b>Adopting a vendor AI tool</b>; the activities and checks are worded to match, and Tools &gt; Project type
          switches it later.
        </p>
        <p>
          Without signing in, projects are saved in this browser only. Signed-in people can also open shared workspaces,
          where owners and editors make changes and viewers can only look. If two people save the same project, the second
          save is refused rather than overwriting the first.
        </p>
      </>
    ),
  },
  {
    id: "phases",
    title: "Phases, activities and checkpoints",
    body: (
      <>
        <p>
          A project moves through seven phases. Each has a short list of activities: click the circle to cycle To do, In
          progress and Done, and click the title to open its details (owner, due date, notes, links and comments).
        </p>
        <p>
          Each phase ends at a checkpoint: a few criteria to tick before the next phase unlocks. If you must go ahead
          without meeting them, unlock with an override and write down why. The reason is saved on the phase, the
          Timeline and the changelog. A saved Fit Check of 70 or above meets the Conceive criterion on AI fit by itself.
        </p>
      </>
    ),
  },
  {
    id: "blocks",
    title: "Sections and blocks",
    body: (
      <p>
        Every phase has an Overview and a Checklist, and you can add your own sections. A section holds blocks: text,
        tables, decision logs, approvals, risks, a model card, data sources, a vendor record, images and links. Use Add a
        block at the end of a section.
      </p>
    ),
  },
  {
    id: "fit-check",
    title: "Fit Check",
    body: (
      <p>
        Ten questions on whether AI is the right answer to the problem, scored out of 100. Opened from a project, the result
        saves to that project and shows on its Conceive checkpoint. Opened from the top menu, you choose where to save it.
      </p>
    ),
  },
  {
    id: "guardrails",
    title: "Guardrails",
    body: (
      <p>
        Five questions set the project&apos;s risk tier: Low, Medium or High. The tier decides which guardrails are required;
        the rest are recommended. Mark each one To do, In progress, In place or Not needed, and say why when it is not
        needed. New projects include the higher-ed pack (academic integrity, faculty governance, FERPA, vendor data
        agreements, copyright and IP, accessibility), which can be switched off per project.
      </p>
    ),
  },
  {
    id: "scorecard",
    title: "Scorecard",
    body: (
      <p>
        The measures that say whether the project is working, phase by phase: a baseline before you build, agreed targets,
        then readings over time. Each measure shows On target, Close or Off target from its latest reading.
      </p>
    ),
  },
  {
    id: "roi",
    title: "ROI",
    body: (
      <p>
        A simple model of time saved and what it costs to build and run, with an expected and a cautious case. It shows the
        working, so anyone can check the numbers.
      </p>
    ),
  },
  {
    id: "pulse",
    title: "Pulse",
    body: (
      <p>
        Once the system is in use: weekly check-ins on accuracy, use and flagged outputs, alert lines that show when a
        number drifts too far, and an incident log. Before Launch the page is dimmed but stays editable. The Portfolio, in
        the top bar, lists every project in the workspace with its phase, risk tier, yearly net ROI and Pulse.
      </p>
    ),
  },
  {
    id: "timeline",
    title: "Timeline",
    body: (
      <p>
        Phases over time, with target dates for the phases still ahead. Dated milestones, decisions, approvals, vendor
        reviews and activity due dates appear on it, and turn to overdue when they pass.
      </p>
    ),
  },
  {
    id: "export",
    title: "Export and backup",
    body: (
      <p>
        Markdown and PDF buttons export a whole project for sharing or filing. A backup file saves every project in the
        space you are in; restoring one replaces what is there, so download a fresh backup first. Every change worth
        knowing about is also kept in the project&apos;s changelog.
      </p>
    ),
  },
];

const WHY: Topic[] = [
  {
    id: "why-phases",
    title: "Why seven phases",
    body: (
      <p>
        Most AI projects that fail do so before any model is built (the wrong problem, no usable data) or after launch
        (nobody watching it drift). Seven phases give the beginning and the end as much weight as the build: three phases
        before anything ships, and two for running and retiring it.
      </p>
    ),
  },
  {
    id: "why-stages",
    title: "The four AI stages",
    body: (
      <>
        <p>
          Underneath the phases, the work itself falls into four stages. A phase can draw on more than one, which is why
          each shows its stage tags.
        </p>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {Object.values(STAGES).map((s) => {
            const Icon = s.icon;
            return (
              <li key={s.id} className="rounded-xl bg-surface p-4">
                <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs ${s.tag}`}>
                  <Icon size={12} aria-hidden /> {s.label}
                </span>
                <p className="mt-2 text-sm text-muted">{STAGE_NOTES[s.id]}</p>
              </li>
            );
          })}
        </ul>
      </>
    ),
  },
  {
    id: "why-gates",
    title: "Why checkpoints",
    body: (
      <p>
        A checkpoint is a moment to stop and agree, with the sponsor, that the evidence is good enough to spend more. It
        catches the project that is drifting before it is expensive. Overrides are allowed because real work rarely waits,
        but each one is written down, so the risk is taken on purpose and can be revisited.
      </p>
    ),
  },
  {
    id: "why-tiers",
    title: "Why risk tiers",
    body: (
      <p>
        A tool that drafts internal notes and one that shapes decisions about students do not need the same controls.
        Tiers scale the guardrails to the stakes. The tier is the highest any answer reaches, so one serious answer is
        enough to raise it. The questions are a starting point, not legal advice: check the tier with your legal or
        compliance team.
      </p>
    ),
  },
  {
    id: "why-review",
    title: "Why human review",
    body: (
      <p>
        AI systems are wrong in ways that are hard to predict, and the people affected deserve someone accountable. Normen
        asks you to name where a person approves outputs, keep an off switch, and run an incident process, so a mistake is
        caught and fixed rather than repeated.
      </p>
    ),
  },
];

const H3 = ({ children }: { children: React.ReactNode }) => (
  <h4 className="mt-5 text-xs font-medium uppercase tracking-wide text-faint">{children}</h4>
);

function Topics({ topics }: { topics: Topic[] }) {
  return (
    <div className="mt-4 space-y-6">
      {topics.map((t) => (
        <section key={t.id} id={t.id} aria-labelledby={`${t.id}-h`} className="scroll-mt-24">
          <h3 id={`${t.id}-h`} className="font-display text-lg font-medium">
            {t.title}
          </h3>
          <div className="mt-1.5 max-w-2xl space-y-2 text-sm leading-relaxed text-muted [&_a]:text-orange [&_a]:underline [&_a]:underline-offset-2 [&_b]:font-medium [&_b]:text-ink">
            {t.body}
          </div>
        </section>
      ))}
    </div>
  );
}

export default function FieldGuide() {
  return (
    <section className="mx-auto grid max-w-6xl gap-10 px-5 py-12 md:grid-cols-[200px_1fr]">
      <nav aria-label="Field Guide contents" className="text-sm md:sticky md:top-24 md:self-start">
        <p className="font-mono text-xs text-faint">Contents</p>
        <p className="mt-3 text-xs font-medium text-ink">Using Normen</p>
        <ul className="mt-1.5 space-y-1.5 text-muted">
          {USING.map((t) => (
            <li key={t.id}>
              <a href={`#${t.id}`} className="hover:text-ink">
                {t.title}
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-xs font-medium text-ink">Why it works this way</p>
        <ul className="mt-1.5 space-y-1.5 text-muted">
          {WHY.map((t) => (
            <li key={t.id}>
              <a href={`#${t.id}`} className="hover:text-ink">
                {t.title}
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-xs font-medium text-ink">Reference</p>
        <ul className="mt-1.5 space-y-1.5 text-muted">
          {PHASES.map((p) => (
            <li key={p.id}>
              <a href={`#${p.id}`} className="hover:text-ink">
                0{p.number} {p.name}
              </a>
            </li>
          ))}
          <li>
            <a href="#tiers" className="hover:text-ink">
              Risk tiers
            </a>
          </li>
        </ul>
      </nav>

      <div className="min-w-0">
        <h1 className="flex items-center gap-3 font-display text-3xl font-medium tracking-tight">
          <IconBook size={28} stroke={1.75} className="text-orange" aria-hidden /> Field Guide
        </h1>
        <p className="mt-3 max-w-2xl leading-relaxed text-muted">
          How to use Normen, why its method works the way it does, and what each phase asks of you.
        </p>

        <h2 className="mt-10 border-b border-line pb-2 font-display text-2xl font-medium">Using Normen</h2>
        <Topics topics={USING} />

        <h2 className="mt-14 border-b border-line pb-2 font-display text-2xl font-medium">Why it works this way</h2>
        <Topics topics={WHY} />

        <h2 className="mt-14 border-b border-line pb-2 font-display text-2xl font-medium">Phase reference</h2>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          Every phase&apos;s activities, guardrails, measures and checkpoint, as a new Build project shows them. Scorecard
          targets are examples, not recommendations.
        </p>
        {PHASES.map((phase) => (
          <section
            key={phase.id}
            id={phase.id}
            aria-labelledby={`${phase.id}-title`}
            className={`mt-10 scroll-mt-24 border-l-[3px] pl-5 ${phase.strip}`}
          >
            <p className="font-mono text-xs text-faint">Phase 0{phase.number}</p>
            <h3 id={`${phase.id}-title`} className="font-display text-xl font-medium">
              {phase.name}
            </h3>
            <p className="mt-1 text-muted">{phase.summary}</p>
            <p className="mt-2 flex flex-wrap gap-1.5">
              {phase.stages.map((s) => (
                <span key={s} className={`rounded-full px-2 py-0.5 text-xs ${STAGES[s].tag}`}>
                  {STAGES[s].label}
                </span>
              ))}
            </p>

            <H3>Activities</H3>
            <ul className="mt-2 space-y-3">
              {ACTIVITIES.filter((a) => a.phase === phase.id).map((a) => (
                <li key={a.id}>
                  <p className="text-sm font-medium">
                    <span className="mr-2 font-mono text-xs font-normal text-faint">{a.id}</span>
                    {a.title}
                  </p>
                  <p className="mt-0.5 text-sm text-muted">{a.detail}</p>
                </li>
              ))}
            </ul>

            <H3>Guardrails</H3>
            <ul className="mt-2 space-y-3">
              {[...GUARDRAILS, ...HIGHER_ED_GUARDRAILS]
                .filter((g) => g.phase === phase.id)
                .map((g) => (
                  <li key={g.id}>
                    <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                      {g.title} <span className="text-xs font-normal text-faint">{GUARDRAIL_LABELS[g.category]}</span>
                      {g.id.startsWith("HE-") && <span className="text-xs font-normal text-orange-soft">Higher-ed pack</span>}
                    </p>
                    <p className="mt-0.5 text-sm text-muted">{g.detail}</p>
                  </li>
                ))}
            </ul>

            <H3>Scorecard</H3>
            <ul className="mt-2 space-y-3">
              {SCORECARD.filter((s) => s.phase === phase.id).map((s) => (
                <li key={s.id} className="text-sm">
                  <p className="font-medium">{s.metric}</p>
                  <p className="mt-0.5 text-muted">
                    {s.measure}. Example target: {s.exampleTarget}.
                  </p>
                </li>
              ))}
            </ul>

            <H3>Checkpoint</H3>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm">
              {CHECKPOINTS.filter((c) => c.phase === phase.id).map((c) => (
                <li key={c.id}>{c.text}</li>
              ))}
            </ul>
          </section>
        ))}

        <section id="tiers" className="mt-12 scroll-mt-24">
          <TierRules />
        </section>
      </div>
    </section>
  );
}
