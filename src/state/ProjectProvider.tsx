"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { Block, BlockType } from "@/content/blocks";
import type { Reading } from "@/content/scorecard";
import type { AlertLines, CheckIn, Incident } from "@/content/pulse";
import type { GuardrailStatus } from "@/content/riskTier";
import type { RoiModel } from "@/content/roi";
import { keepStatus, type StatusHintKind } from "./statusHint";
import { CASE_STUDY_ID, CASE_STUDY_PROJECT } from "@/content/caseStudy";
import { DEMO_ID, DEMO_PROJECT, type ActivityDetail, type ActivityStatus, type FitResult, type Project, type ProjectStatus, type Section } from "@/content/demo";
import { FIT_BANDS } from "@/content/fitCheck";
import { TRACK_LABEL, type Track } from "@/content/lifecycle";
import type { PhaseId } from "@/content/phases";
import { today } from "@/lib/format";
import * as P from "./project";
import * as W from "./workspace";
import * as S from "./scorecard";
import * as PL from "./pulse";
import * as G from "./guardrails";
import * as T from "./timeline";
import * as D from "./details";
import type * as C from "./cloud";
import { addLog, logEdit, phaseName } from "./log";

// ---------- Workspace: every project, saved to localStorage ----------

export type SaveState = "saved" | "saving" | "error" | "conflict" | "readonly";
/** How long to wait after the last change before writing to storage. */
const SAVE_DELAY_MS = 500;
/** Where the projects on screen live: "local" (this browser) or a shared workspace's ID. */
const SPACE_KEY = "normen:space";
export const LOCAL_SPACE = "local";

export type Session = { id: string; email: string };

type WorkspaceValue = {
  /** False until saved projects have been read from this browser or the shared workspace. */
  loaded: boolean;
  /** "saving" while a change waits to be written; "error" or "conflict" when it could not be; "readonly" for viewers. */
  saveState: SaveState;
  /** Why the last load or save failed, in plain language, or "". */
  saveError: string;
  projects: Project[];
  getProject: (id: string) => Project | undefined;
  updateProject: (id: string, fn: (p: Project) => Project) => void;
  createProject: (name: string, blurb: string, fromDemo: boolean, track?: Track, idPrefix?: string) => Project;
  /** Build or Adopt. The wording of activities, checkpoints and measures follows it; progress is kept. */
  setProjectTrack: (id: string, track: Track) => void;
  duplicateProject: (id: string) => Project | undefined;
  deleteProject: (id: string) => void;
  renameProject: (id: string, name: string, blurb: string) => void;
  setProjectStatus: (id: string, status: ProjectStatus) => void;
  /** Save a Fit Check result to a project, replacing any earlier one. */
  saveFitCheck: (id: string, result: FitResult) => void;
  /** Replace every project, from a backup file. This browser only. */
  replaceWorkspace: (ws: W.Workspace) => void;
  /** Put a sample project (the demo by default, or the case study) back to its seeded state, adding it back if it was deleted. */
  resetDemo: (id?: string) => void;
  workspace: W.Workspace;
  /** The signed-in person, or null. */
  session: Session | null;
  /** Shared workspaces the signed-in person belongs to. */
  workspaces: C.CloudWorkspace[];
  /** LOCAL_SPACE or the open shared workspace's ID. */
  space: string;
  /** The open shared workspace, or undefined in this browser's own space. */
  cloud: C.CloudWorkspace | undefined;
  switchSpace: (space: string) => Promise<void>;
  /** Re-read the open shared workspace, dropping changes that could not be saved. */
  reloadSpace: () => Promise<void>;
  createWorkspace: (name: string) => Promise<void>;
  /** Copy projects (from this browser) into the open shared workspace. The originals are not touched. */
  copyIntoSpace: (projects: Project[]) => void;
  /** Re-read which workspaces the signed-in person belongs to, and their roles. */
  refreshWorkspaces: () => Promise<void>;
  signOut: () => Promise<void>;
};

const WorkspaceContext = createContext<WorkspaceValue | null>(null);

/** The cloud code loads only when someone signs in or has signed in before, so visitors never download it. */
const loadCloud = () => import("./cloud");
const hasSavedSession = () => {
  try {
    return Object.keys(localStorage).some((k) => k.startsWith("sb-") && k.includes("-auth-token"));
  } catch {
    return false;
  }
};

/**
 * Holds all projects of the open space. Starts from the seed so the server and
 * client render the same thing, then loads this browser's saved workspace after
 * mount (migrating the phase 1 single-project save the first time). A signed-in
 * person can switch to a shared workspace, whose projects load from and save to
 * Supabase instead.
 */
export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [ws, setWs] = useState<W.Workspace>(W.DEFAULT_WORKSPACE);
  const [space, setSpace] = useState<string>(LOCAL_SPACE);
  const [loaded, setLoaded] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [workspaces, setWorkspaces] = useState<C.CloudWorkspace[]>([]);
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [saveError, setSaveError] = useState("");
  const synced = useRef<C.Synced>(new Map());
  const syncing = useRef<Promise<unknown>>(Promise.resolve());
  const cloud = workspaces.find((w) => w.id === space);
  const readOnly = cloud?.role === "viewer";

  const loadLocal = useCallback(() => {
    try {
      return W.loadWorkspace(localStorage.getItem(W.WORKSPACE_KEY), localStorage.getItem(W.LEGACY_KEY));
    } catch {
      return W.DEFAULT_WORKSPACE; // Blocked storage: keep the seed.
    }
  }, []);

  // Save shortly after changes stop, so typing does not write on every key.
  const pending = useRef<{ space: string; ws: W.Workspace } | null>(null);
  const flush = useCallback(() => {
    const next = pending.current;
    if (!next) return;
    pending.current = null;
    if (next.space === LOCAL_SPACE) {
      try {
        localStorage.setItem(W.WORKSPACE_KEY, JSON.stringify(next.ws));
        setSaveState("saved");
      } catch {
        // Storage full or blocked: changes last for this visit only, and the page says so.
        setSaveState("error");
        setSaveError("this browser's storage is full or blocked");
      }
      return;
    }
    // Shared workspace: one sync at a time, in order.
    syncing.current = syncing.current.then(async () => {
      const { syncProjects, cloudErrorText } = await loadCloud();
      const r = await syncProjects(next.space, next.ws.projects, synced.current);
      if (r.ok) {
        setSaveState((s) => (s === "saving" ? "saved" : s));
        setSaveError("");
      } else if (r.kind === "conflict") {
        setSaveState("conflict");
        setSaveError(`someone else changed ${r.projectName}. Reload to see their changes; your latest edit to it is not saved.`);
      } else {
        setSaveState("error");
        setSaveError(cloudErrorText(r.message));
      }
    });
  }, []);

  useEffect(() => {
    if (!loaded) return;
    if (space !== LOCAL_SPACE && readOnly) {
      setSaveState("readonly");
      return;
    }
    pending.current = { space, ws };
    setSaveState((s) => (s === "error" || s === "conflict" ? s : "saving"));
    const t = window.setTimeout(flush, SAVE_DELAY_MS);
    return () => window.clearTimeout(t);
  }, [ws, space, loaded, readOnly, flush]);

  // Write anything still waiting when the tab is hidden or closed.
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === "hidden") flush();
    };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, [flush]);

  /** Open a space: this browser's projects, or a shared workspace's. */
  const switchSpace = useCallback(
    async (target: string) => {
      flush();
      await syncing.current;
      if (target === LOCAL_SPACE) {
        setWs(loadLocal());
        setSpace(LOCAL_SPACE);
        setSaveState("saved");
        setSaveError("");
        try {
          localStorage.setItem(SPACE_KEY, LOCAL_SPACE);
        } catch {}
        return;
      }
      setLoaded(false);
      const { loadProjects, cloudErrorText } = await loadCloud();
      try {
        const { projects, synced: fresh } = await loadProjects(target);
        synced.current = fresh;
        // Shared workspaces hold real work only: no seeded demos.
        setWs({ version: 2, projects, seeded: [CASE_STUDY_ID] });
        setSpace(target);
        setSaveState("saved");
        setSaveError("");
        try {
          localStorage.setItem(SPACE_KEY, target);
        } catch {}
      } catch (e) {
        setWs(loadLocal());
        setSpace(LOCAL_SPACE);
        setSaveState("error");
        setSaveError(cloudErrorText(e instanceof Error ? e.message : String(e)));
      }
      setLoaded(true);
    },
    [flush, loadLocal],
  );

  const refreshSession = useCallback(async () => {
    const { supabase } = await import("@/lib/supabase");
    const { data } = await supabase().auth.getSession();
    const user = data.session?.user;
    if (!user) {
      setSession(null);
      setWorkspaces([]);
      return null;
    }
    setSession({ id: user.id, email: user.email ?? "" });
    const { listWorkspaces } = await loadCloud();
    const list = await listWorkspaces().catch(() => [] as C.CloudWorkspace[]);
    setWorkspaces(list);
    return list;
  }, []);

  useEffect(() => {
    setWs(loadLocal());
    setLoaded(true);
    if (!hasSavedSession()) return;
    // Someone has signed in on this browser before: reopen the workspace they last used.
    void (async () => {
      const list = await refreshSession();
      let last = LOCAL_SPACE;
      try {
        last = localStorage.getItem(SPACE_KEY) ?? LOCAL_SPACE;
      } catch {}
      if (list && list.some((w) => w.id === last)) await switchSpace(last);
    })();
  }, [loadLocal, refreshSession, switchSpace]);

  // Viewers of a shared workspace can look but not change anything, so nothing on screen changes either.
  const readOnlyRef = useRef(false);
  readOnlyRef.current = space !== LOCAL_SPACE && readOnly;
  const setProjects = useCallback((fn: (list: Project[]) => Project[]) => {
    if (readOnlyRef.current) return;
    setWs((w) => ({ ...w, projects: fn(w.projects) }));
  }, []);

  const updateProject = useCallback(
    (id: string, fn: (p: Project) => Project) =>
      setProjects((list) =>
        list.map((p) => {
          if (p.id !== id) return p;
          const next = fn(p);
          return next === p ? p : { ...next, updatedAt: new Date().toISOString() };
        }),
      ),
    [setProjects],
  );

  const value = useMemo<WorkspaceValue>(
    () => ({
      loaded,
      saveState,
      saveError,
      session,
      workspaces,
      space,
      cloud,
      switchSpace,
      reloadSpace: () => switchSpace(space),
      copyIntoSpace: (incoming) =>
        setProjects((list) => {
          const taken = new Set(list.map((p) => p.id));
          const copies = incoming.map((p) => {
            const id = taken.has(p.id) ? W.newId("p") : p.id;
            taken.add(id);
            const copy: Project = { ...structuredClone(p), id, isDemo: false, caseStudy: undefined, demoVersion: undefined };
            return addLog(copy, `Copied from this browser into ${cloud?.name ?? "this workspace"}`);
          });
          return [...list, ...copies];
        }),
      refreshWorkspaces: async () => {
        await refreshSession();
      },
      createWorkspace: async (name) => {
        const { createWorkspace } = await loadCloud();
        const id = await createWorkspace(name);
        await refreshSession();
        await switchSpace(id);
      },
      signOut: async () => {
        await switchSpace(LOCAL_SPACE);
        const { supabase } = await import("@/lib/supabase");
        await supabase().auth.signOut();
        setSession(null);
        setWorkspaces([]);
      },
      projects: ws.projects,
      workspace: ws,
      getProject: (id) => ws.projects.find((p) => p.id === id),
      updateProject,
      setProjectTrack: (id, track) =>
        updateProject(id, (p) =>
          (p.track ?? "build") === track
            ? p
            : addLog({ ...p, track: track === "adopt" ? "adopt" : undefined }, `Project type changed: ${TRACK_LABEL[p.track ?? "build"]} to ${TRACK_LABEL[track]}`),
        ),
      createProject: (name, blurb, fromDemo, track, idPrefix) => {
        const p = W.createProject(name, blurb, fromDemo, track, idPrefix);
        setProjects((list) => [...list, p]);
        return p;
      },
      duplicateProject: (id) => {
        const src = ws.projects.find((p) => p.id === id);
        if (!src) return undefined;
        const copy = W.duplicateProject(src);
        setProjects((list) => [...list, copy]);
        return copy;
      },
      deleteProject: (id) => setProjects((list) => list.filter((p) => p.id !== id)),
      renameProject: (id, name, blurb) =>
        updateProject(id, (p) => {
          const next = { ...p, name: name.trim() || p.name, blurb: blurb.trim() };
          return next.name === p.name ? next : addLog(next, `Project renamed: ${p.name} to ${next.name}`);
        }),
      setProjectStatus: (id, status) =>
        updateProject(id, (p) => {
          if (p.status === status) return p;
          const next = { ...p, status };
          delete next.statusKept;
          return addLog(next, `Status changed: ${p.status} to ${status}`);
        }),
      saveFitCheck: (id, result) =>
        updateProject(id, (p) =>
          addLog({ ...p, fitCheck: result }, `Fit Check saved: ${result.score} out of 100 (${FIT_BANDS[result.band].title})`),
        ),
      replaceWorkspace: (next) => {
        if (space === LOCAL_SPACE) setWs(next);
      },
      resetDemo: (id = DEMO_ID) => {
        const seed = id === CASE_STUDY_ID ? CASE_STUDY_PROJECT : DEMO_PROJECT;
        setProjects((list) =>
          list.some((p) => p.id === seed.id) ? list.map((p) => (p.id === seed.id ? seed : p)) : [seed, ...list],
        );
      },
    }),
    [loaded, saveState, saveError, ws, updateProject, setProjects, session, workspaces, space, cloud, switchSpace, refreshSession],
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error("useWorkspace must be used inside WorkspaceProvider");
  return ctx;
}

// ---------- One project: what the Workbench components work with ----------

type ProjectValue = {
  project: Project;
  statusOf: (activityId: string) => ActivityStatus;
  setStatus: (activityId: string, status: ActivityStatus) => void;
  /** Owner, due date, notes, links and comments. Owner and due date changes are logged. */
  detailOf: (activityId: string) => ActivityDetail;
  setOwner: (activityId: string, owner: string) => void;
  setDue: (activityId: string, due: string) => void;
  setNotes: (activityId: string, notes: string) => void;
  addLink: (activityId: string, label: string, url: string) => void;
  removeLink: (activityId: string, linkId: string) => void;
  /** Signed with the person's email in a shared workspace, or "" in this browser. */
  addComment: (activityId: string, text: string) => void;
  deleteComment: (activityId: string, commentId: string) => void;
  /** Who is commenting: an email in a shared workspace, "" in this browser. */
  me: string;
  /** Viewers of a shared workspace can't change anything. */
  readOnly: boolean;
  toggleCheck: (criterionId: string) => void;
  pass: (phase: PhaseId) => void;
  passWithOverride: (phase: PhaseId, reason: string) => void;
  /** Only meaningful for the demo project. */
  reset: () => void;
  addSection: (phase: PhaseId) => Section;
  renameSection: (phase: PhaseId, sectionId: string, title: string) => void;
  moveSection: (phase: PhaseId, sectionId: string, delta: -1 | 1) => void;
  deleteSection: (phase: PhaseId, sectionId: string) => void;
  addBlock: (phase: PhaseId, sectionId: string, type: BlockType) => Block;
  insertBlock: (phase: PhaseId, sectionId: string, block: Block, index: number) => void;
  updateBlock: (phase: PhaseId, sectionId: string, blockId: string, fn: (b: Block) => Block) => void;
  moveBlock: (phase: PhaseId, sectionId: string, blockId: string, to: number) => void;
  deleteBlock: (phase: PhaseId, sectionId: string, blockId: string) => void;
  setTarget: (metricId: string, target: string) => void;
  addReading: (metricId: string, reading: Omit<Reading, "id">) => void;
  /** Returns the removed reading, for Undo. */
  deleteReading: (metricId: string, readingId: string) => Reading | undefined;
  restoreReading: (metricId: string, reading: Reading) => void;
  addCustomMetric: (phase: PhaseId, metric: string, measure: string) => void;
  /** Returns what Undo needs. */
  removeCustomMetric: (metricId: string) => S.RemovedMetric | null;
  restoreCustomMetric: (saved: S.RemovedMetric) => void;
  saveCheckIn: (c: Omit<CheckIn, "id">) => void;
  deleteCheckIn: (id: string) => CheckIn | undefined;
  restoreCheckIn: (c: CheckIn) => void;
  setAlerts: (alerts: AlertLines) => void;
  reportIncident: (i: Omit<Incident, "id" | "number">) => void;
  updateIncident: (id: string, patch: Partial<Omit<Incident, "id" | "number">>) => void;
  deleteIncident: (id: string) => { incident: Incident; index: number } | undefined;
  restoreIncident: (saved: { incident: Incident; index: number }) => void;
  setTierAnswer: (questionId: string, answer: number) => void;
  setGuardrailStatus: (id: string, status: GuardrailStatus) => void;
  setGuardrailReason: (id: string, reason: string) => void;
  /** C-2: what shows a guardrail is in place. */
  setGuardrailEvidence: (id: string, evidence: string) => void;
  /** Hide one kind of status prompt for this project (P1-1). */
  keepStatus: (kind: StatusHintKind) => void;
  /** Switch the higher-ed guardrail pack on or off. Logged. */
  setHigherEd: (on: boolean) => void;
  /** Replace the project's ROI model. Edits write one changelog line a day. */
  setRoi: (roi: RoiModel) => void;
  /** Set or clear ("") a target end date for a phase not yet passed. */
  setPhaseTarget: (phase: PhaseId, date: string) => void;
};

const ProjectContext = createContext<ProjectValue | null>(null);

/** Add a changelog line, but only if the rule actually changed the project. */
const logged = (before: Project, after: Project, text: string) => (after === before ? after : addLog(after, text));
/** A block change: one "Edited" line for that section today. */
const edited = (before: Project, after: Project, phase: PhaseId, sectionId: string) =>
  after === before ? after : logEdit(after, phase, sectionId, today());

/** Binds the Workbench components to one project from the workspace. */
export function ProjectScope({ project, children }: { project: Project; children: React.ReactNode }) {
  const { updateProject, resetDemo, session, space, cloud } = useWorkspace();
  const id = project.id;
  const me = space !== LOCAL_SPACE ? (session?.email ?? "") : "";
  const readOnly = space !== LOCAL_SPACE && cloud?.role === "viewer";
  const update = useCallback((fn: (p: Project) => Project) => updateProject(id, fn), [updateProject, id]);

  const value = useMemo<ProjectValue>(
    () => ({
      project,
      statusOf: (activityId) => project.activities[activityId] ?? "todo",
      setStatus: (activityId, status) =>
        update((p) => ({ ...p, activities: { ...p.activities, [activityId]: status } })),
      detailOf: (activityId) => D.detailOf(project, activityId),
      setOwner: (activityId, owner) => update((p) => D.setOwner(p, activityId, owner)),
      setDue: (activityId, due) => update((p) => D.setDue(p, activityId, due)),
      setNotes: (activityId, notes) => update((p) => D.setNotes(p, activityId, notes)),
      addLink: (activityId, label, url) => {
        if (!D.isWebLink(url)) return;
        const u = url.trim();
        update((p) => D.addLink(p, activityId, { id: W.newId("ln"), label: label.trim() || u, url: u }));
      },
      removeLink: (activityId, linkId) => update((p) => D.removeLink(p, activityId, linkId)),
      addComment: (activityId, text) => {
        if (!text.trim()) return;
        update((p) => D.addComment(p, activityId, { id: W.newId("cm"), by: me, at: new Date().toISOString(), text: text.trim() }));
      },
      deleteComment: (activityId, commentId) => update((p) => D.deleteComment(p, activityId, commentId)),
      me,
      readOnly,
      toggleCheck: (criterionId) => update((p) => P.toggleCheck(p, criterionId)),
      pass: (phase) => update((p) => logged(p, P.pass(p, phase, today()), `${phaseName(phase)} checkpoint passed`)),
      passWithOverride: (phase, reason) =>
        update((p) =>
          logged(p, P.passWithOverride(p, phase, reason, today()), `${phaseName(phase)} checkpoint passed with an override`),
        ),
      reset: () => {
        if (project.isDemo || project.caseStudy) resetDemo(project.id);
      },
      addSection: (phase) => {
        const [, section] = W.addSection(project, phase);
        update((p) =>
          addLog(
            { ...p, sections: { ...p.sections, [phase]: [...p.sections[phase], section] } },
            `Section added in ${phaseName(phase)}: ${section.title}`,
          ),
        );
        return section;
      },
      renameSection: (phase, sectionId, title) =>
        update((p) => {
          const before = p.sections[phase].find((x) => x.id === sectionId)?.title;
          return logged(p, W.renameSection(p, phase, sectionId, title), `Section renamed in ${phaseName(phase)}: ${before} to ${title}`);
        }),
      moveSection: (phase, sectionId, delta) => update((p) => W.moveSection(p, phase, sectionId, delta)),
      deleteSection: (phase, sectionId) =>
        update((p) => {
          const before = p.sections[phase].find((x) => x.id === sectionId)?.title || "Untitled section";
          return logged(p, W.deleteSection(p, phase, sectionId), `Section deleted in ${phaseName(phase)}: ${before}`);
        }),
      addBlock: (phase, sectionId, type) => {
        const [, block] = W.addBlock(project, phase, sectionId, type);
        update((p) => edited(p, W.insertBlock(p, phase, sectionId, block, Infinity), phase, sectionId));
        return block;
      },
      insertBlock: (phase, sectionId, block, index) =>
        update((p) => edited(p, W.insertBlock(p, phase, sectionId, block, index), phase, sectionId)),
      updateBlock: (phase, sectionId, blockId, fn) =>
        update((p) => edited(p, W.updateBlock(p, phase, sectionId, blockId, fn), phase, sectionId)),
      moveBlock: (phase, sectionId, blockId, to) =>
        update((p) => edited(p, W.moveBlock(p, phase, sectionId, blockId, to), phase, sectionId)),
      deleteBlock: (phase, sectionId, blockId) =>
        update((p) => edited(p, W.deleteBlock(p, phase, sectionId, blockId), phase, sectionId)),
      setTarget: (metricId, target) => update((p) => S.setTarget(p, metricId, target, today())),
      addReading: (metricId, reading) => update((p) => S.addReading(p, metricId, { ...reading, id: W.newId("rd") })),
      deleteReading: (metricId, readingId) => {
        const gone = S.recordOf(project.scorecard, metricId).readings.find((r) => r.id === readingId);
        update((p) => S.deleteReading(p, metricId, readingId));
        return gone;
      },
      restoreReading: (metricId, reading) => update((p) => S.restoreReading(p, metricId, reading)),
      addCustomMetric: (phase, metric, measure) =>
        update((p) => S.addCustomMetric(p, { id: W.newId("m"), phase, metric: metric.trim(), measure: measure.trim() })),
      removeCustomMetric: (metricId) => {
        const [, saved] = S.removeCustomMetric(project, metricId);
        update((p) => S.removeCustomMetric(p, metricId)[0]);
        return saved;
      },
      restoreCustomMetric: (saved) => update((p) => S.restoreCustomMetric(p, saved)),
      saveCheckIn: (c) => update((p) => PL.saveCheckIn(p, { ...c, id: W.newId("ci") })),
      deleteCheckIn: (id) => {
        const [, gone] = PL.deleteCheckIn(project, id);
        update((p) => PL.deleteCheckIn(p, id)[0]);
        return gone;
      },
      restoreCheckIn: (c) => update((p) => PL.restoreCheckIn(p, c)),
      setAlerts: (alerts) => update((p) => PL.setAlerts(p, alerts, today())),
      reportIncident: (i) => update((p) => PL.reportIncident(p, { ...i, id: W.newId("inc") })),
      updateIncident: (id, patch) => update((p) => PL.updateIncident(p, id, patch, today())),
      deleteIncident: (id) => {
        const [, saved] = PL.deleteIncident(project, id);
        update((p) => PL.deleteIncident(p, id)[0]);
        return saved;
      },
      restoreIncident: (saved) => update((p) => PL.restoreIncident(p, saved)),
      setTierAnswer: (questionId, answer) => update((p) => G.setAnswer(p, questionId, answer, today())),
      setGuardrailStatus: (id, status) => update((p) => G.setGuardrailStatus(p, id, status)),
      setGuardrailReason: (id, reason) => update((p) => G.setGuardrailReason(p, id, reason, today())),
      setGuardrailEvidence: (id, evidence) => update((p) => G.setGuardrailEvidence(p, id, evidence, today())),
      setHigherEd: (on) => update((p) => G.setHigherEd(p, on)),
      keepStatus: (kind) => update((p) => keepStatus(p, kind)),
      setRoi: (roi) => update((p) => addLog({ ...p, roi }, "ROI model edited", `roi:${today()}`)),
      setPhaseTarget: (phase, date) => update((p) => T.setPhaseTarget(p, phase, date)),
    }),
    [project, update, resetDemo, me, readOnly],
  );

  return <ProjectContext.Provider value={value}>{children}</ProjectContext.Provider>;
}

export function useProject() {
  const ctx = useContext(ProjectContext);
  if (!ctx) throw new Error("useProject must be used inside ProjectScope");
  return ctx;
}
