/**
 * The Shipped log: what changed in Normen AI, newest first. Written by hand
 * in plain language at each release; add a new entry at the top.
 */
export type ShippedEntry = {
  /** ISO date. */
  date: string;
  kind: "Milestone" | "Fix" | "Design";
  label: string;
  title: string;
  body: string;
};

export const SHIPPED: ShippedEntry[] = [
  {
    date: "2026-12-08",
    kind: "Fix",
    label: "P1-2",
    title: "Checkpoint counts that match",
    body: "A saved Fit Check of 70 or above now meets the Conceive criterion \"AI is the right answer\" by itself, marked \"Met by the Fit Check\". The checkpoint count, the Pass button, print and Markdown export all count it. Below 70 it stays a manual tick after a written reason, and the count reads \"of 3 met\" so it is plainly about criteria.",
  },
  {
    date: "2026-12-08",
    kind: "Fix",
    label: "P1-1",
    title: "Status that agrees with the work",
    body: "A phase now says Not started until someone moves an activity or ticks a checkpoint criterion, so a new project no longer reads Draft beside In progress. When the project status and the phases disagree (work has started on a Draft, every checkpoint is passed, or a Complete project still has a phase open), the sidebar asks, with one click to change it or keep it. The status never changes by itself.",
  },
  {
    date: "2026-12-07",
    kind: "Design",
    label: "P1-10",
    title: "A new Field Guide",
    body: "The Field Guide now starts with how to use Normen: the Console, phases and checkpoints, blocks, the Fit Check, Guardrails, the Scorecard, ROI, Pulse, the Timeline and export. A second part explains why it works this way: seven phases, four AI stages, checkpoints, risk tiers and human review. The phase reference follows, now including the higher-ed pack, without source labels.",
  },
  {
    date: "2026-12-04",
    kind: "Milestone",
    label: "P0-4",
    title: "Higher-ed guardrail pack",
    body: "New projects now include six guardrails a provost, registrar or counsel asks about first: academic integrity, faculty governance sign-off, FERPA and student data, a vendor data agreement, copyright and IP of AI output, and accessibility to WCAG 2.1 AA. They follow the risk tier rules, show in the checklists and exports, and can be switched off per project from the Guardrails page. Existing projects can switch the pack on there.",
  },
  {
    date: "2026-12-03",
    kind: "Milestone",
    label: "P0-3",
    title: "Activity details",
    body: "Click any activity to open its details: an owner, a due date, notes, links to the files where the work lives, and comments. Owners show on Board cards, due dates show on the Timeline and turn to overdue when they pass, and changes to owner or due date go in the changelog. In a shared workspace, the owner is picked from the workspace's members and comments carry the commenter's email.",
  },
  {
    date: "2026-12-02",
    kind: "Milestone",
    label: "P0-2",
    title: "Build or Adopt",
    body: "Most teams license a vendor's AI tool instead of training a model. New projects now say which they are. Adopt projects get vendor-shaped activities (shortlist vendors, run a sandbox trial, configure the tool), checkpoints and Scorecard measures, Fit Check questions that never ask for labeled training data, and a Vendor block for the evidence a team collects: data agreement, accessibility report, security report, retention terms and training opt-out.",
  },
  {
    date: "2026-11-20",
    kind: "Milestone",
    label: "P0-1",
    title: "Shared workspaces",
    body: "Invited people can sign in with an emailed link and keep a team's projects in a shared workspace, as owners, editors or viewers. If two people save the same project, the second save is refused instead of overwriting the first. Without signing in, nothing changes: projects stay in your browser.",
  },
  {
    date: "2026-11-20",
    kind: "Fix",
    label: "P0-5",
    title: "Fit Check saves only where you choose",
    body: "Opened from the top menu, the Fit Check no longer picks a project to save to. You choose one, so a result can't land on the demo by accident.",
  },
  {
    date: "2026-11-16",
    kind: "Milestone",
    label: "Milestone 18",
    title: "Career Studio case study",
    body: "A second demo project beside Expense triage: Career Studio, a real AI job-search workspace, written up in Normen from its public case study and anonymized. It shows a project in Launch, with its decisions, risks, model card, test results, guardrails and the five incidents that changed how it works.",
  },
  {
    date: "2026-11-15",
    kind: "Milestone",
    label: "Milestone 17",
    title: "Timeline view",
    body: "A third view beside List and Board: each phase as a bar from start to pass, the current phase running to today, and a target date you can set for every phase still ahead. Dated milestones, decisions and approvals from the project's blocks line up underneath, with overdue milestones marked.",
  },
  {
    date: "2026-11-15",
    kind: "Milestone",
    label: "Milestone 16",
    title: "ROI model",
    body: "Each project has an ROI page: enter what the system saves and what it costs, and see yearly net, payback and the three-year result, with a cautious case beside the expected one and every sum shown. The same calculator is a block for any section.",
  },
  {
    date: "2026-11-15",
    kind: "Milestone",
    label: "Milestone 15",
    title: "Guardrails and risk tiers",
    body: "Five questions set each project's risk tier: Low, Medium or High. The tier decides which of the 14 guardrails are required, and each guardrail gets a status. Each phase's Checklist shows the same, and the Field Guide explains the rules.",
  },
  {
    date: "2026-11-15",
    kind: "Milestone",
    label: "Milestone 14",
    title: "Pulse",
    body: "Once a project is in use, log a check-in each week: uses, flagged outputs and accuracy on a reviewed sample. Set two alert lines and Pulse marks the weeks that cross them. An incident log tracks every report from first notice to fix.",
  },
  {
    date: "2026-11-15",
    kind: "Milestone",
    label: "Milestone 13",
    title: "Scorecard",
    body: "Each project has a Scorecard: the Field Guide's measures plus your own, with your targets, a log of readings, and your call on each one. Open it from the project sidebar; the Scorecard page lists every project's totals.",
  },
  {
    date: "2026-11-15",
    kind: "Fix",
    label: "Fix",
    title: "Fit Check form appeared twice",
    body: "Since milestone 12 the Fit Check page held a hidden second copy of its questions, which made the browser report an error with each answer. It now has one.",
  },
  {
    date: "2026-11-15",
    kind: "Milestone",
    label: "Milestone 12",
    title: "Tools, changelog and a Fit Check that remembers",
    body: "Every project page has a Tools menu: status, export, backup and restore in one place. Each project keeps a changelog that writes itself. The Fit Check can save its score to a project, where it shows as evidence on the Conceive checkpoint. Press ? for keyboard shortcuts.",
  },
  {
    date: "2026-11-14",
    kind: "Milestone",
    label: "Milestone 11",
    title: "Media blocks",
    body: "Add images, videos and lists of files and links to any section, by web address. Videos from YouTube, Vimeo and Loom load nothing until you press play. The demo's Develop phase has a Prototype page showing an image and links.",
  },
  {
    date: "2026-11-14",
    kind: "Design",
    label: "Design",
    title: "Home, Project Console and phase colors",
    body: "Overview is now Home and the Workbench is now the Project Console. The top menu is down to Home, Console and Pulse; Guardrails, Scorecard and the Field Guide are a click away from Home. Each of the seven phases has its own color, so they are easy to tell apart.",
  },
  {
    date: "2026-11-14",
    kind: "Fix",
    label: "Fix",
    title: "New demo pages reach returning visitors",
    body: "If you had opened the demo before, its newer pages (Governance, and Model and data) were missing until you reset it. They now appear on your next visit, and your own edits stay.",
  },
  {
    date: "2026-11-14",
    kind: "Milestone",
    label: "Milestone 10",
    title: "AI blocks",
    body: "Three blocks for the AI side of a project: a Risk Register that works out each risk's level from likelihood and impact, a Model Card with the same questions for every project, and Data Sources, which records who owns the data, whether it holds personal data and whether access is approved.",
  },
  {
    date: "2026-11-14",
    kind: "Milestone",
    label: "Milestone 9",
    title: "Governance blocks",
    body: "Four new blocks for the record of a project: a Decision Log, an Approval Tracker, a Timeline that sorts itself by date, and a SWOT. The demo's Plan phase has a Governance page showing all four.",
  },
  {
    date: "2026-11-04",
    kind: "Milestone",
    label: "Milestone 8",
    title: "Write in every phase",
    body: "Overview and your own sections now hold blocks: text, callouts, dividers and tables. Move them by dragging or with Alt + arrow keys, undo a delete, and switch between Edit and View. Everything saves as you type and appears in the Markdown and PDF exports.",
  },
  {
    date: "2026-11-04",
    kind: "Design",
    label: "Design",
    title: "Norm in your browser tab",
    body: "The browser tab and home screen icon is now Norm, waving.",
  },
  {
    date: "2026-11-04",
    kind: "Milestone",
    label: "Milestone 7",
    title: "Projects",
    body: "The Workbench holds many projects now, each with its phases as tabs and your own sections inside each phase. Back up and restore everything as one file.",
  },
  {
    date: "2026-11-04",
    kind: "Milestone",
    label: "Milestone 6",
    title: "Accessibility pass",
    body: "Every page now meets WCAG AA contrast, has headings and labels in order for screen readers, and respects reduced motion.",
  },
  {
    date: "2026-11-04",
    kind: "Milestone",
    label: "Milestone 5",
    title: "Field Guide, Shipped and export",
    body: "The full method with every item labeled by source, this log, and project export to Markdown or PDF.",
  },
  {
    date: "2026-11-04",
    kind: "Milestone",
    label: "Milestone 4",
    title: "Fit Check",
    body: "Ten weighted questions tell you whether a problem needs AI. A serious-harm answer caps the result.",
  },
  {
    date: "2026-11-04",
    kind: "Milestone",
    label: "Milestone 3",
    title: "Board view and checkpoints",
    body: "Pass a phase's checkpoint to unlock the next, or override with a logged reason.",
  },
  {
    date: "2026-11-04",
    kind: "Fix",
    label: "Fix",
    title: "Fonts ship with the app",
    body: "Builds no longer depend on Google Fonts.",
  },
  {
    date: "2026-11-04",
    kind: "Milestone",
    label: "Milestone 2",
    title: "Workbench",
    body: "Every phase's activities, guardrails and checkpoint, with progress saved in your browser.",
  },
  {
    date: "2026-11-04",
    kind: "Design",
    label: "Design",
    title: "Norm joins the header",
    body: "The mascot peeks over the header next to the wordmark.",
  },
  {
    date: "2026-11-04",
    kind: "Milestone",
    label: "Milestone 1",
    title: "First release",
    body: "Theme, navigation and the Overview page, live on Vercel.",
  },
];
