import type { Project } from "@/content/demo";
import { supabase } from "@/lib/supabase";
import { normalizeProject } from "./project";

/**
 * Shared workspaces in Supabase. Each project is one row holding the whole
 * Project as JSON, plus a revision number. A save names the revision it
 * started from; if someone else saved first, nothing is written and the
 * caller is told, so an edit is never silently overwritten.
 */

export type Role = "owner" | "editor" | "viewer";
export type CloudWorkspace = { id: string; name: string; role: Role };

/** What was last read from or written to the database, per project ID. */
export type Synced = Map<string, { rev: number; json: string }>;

export type SyncResult =
  | { ok: true }
  | { ok: false; kind: "conflict"; projectName: string }
  | { ok: false; kind: "error"; message: string };

export async function listWorkspaces(): Promise<CloudWorkspace[]> {
  const { data: auth } = await supabase().auth.getUser();
  if (!auth.user) return [];
  const { data, error } = await supabase()
    .from("memberships")
    .select("role, workspaces(id, name)")
    .eq("user_id", auth.user.id);
  if (error) throw new Error(error.message);
  return (data ?? [])
    .map((r) => {
      const w = r.workspaces as unknown as { id: string; name: string } | null;
      return w ? { id: w.id, name: w.name, role: r.role as Role } : null;
    })
    .filter((w): w is CloudWorkspace => w !== null)
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function createWorkspace(name: string): Promise<string> {
  const { data, error } = await supabase().rpc("create_workspace", { workspace_name: name });
  if (error) throw new Error(error.message);
  return data as string;
}

/** Every project in a workspace, repaired the same way local saves are. */
export async function loadProjects(workspaceId: string): Promise<{ projects: Project[]; synced: Synced }> {
  const { data, error } = await supabase()
    .from("projects")
    .select("id, data, rev, updated_at")
    .eq("workspace_id", workspaceId)
    .order("updated_at", { ascending: true });
  if (error) throw new Error(error.message);
  const synced: Synced = new Map();
  const projects = (data ?? []).map((row) => {
    const p = normalizeProject({ ...(row.data as Partial<Project>), id: row.id as string });
    // Remember the repaired form, so a repair alone does not count as an edit.
    synced.set(p.id, { rev: row.rev as number, json: JSON.stringify(p) });
    return p;
  });
  return { projects, synced };
}

/**
 * Write what changed since the last sync: new projects, edited projects
 * (only if nobody else saved first) and deleted projects. Updates `synced`
 * as each write lands.
 */
export async function syncProjects(workspaceId: string, projects: Project[], synced: Synced): Promise<SyncResult> {
  const db = supabase();
  try {
    for (const p of projects) {
      const json = JSON.stringify(p);
      const was = synced.get(p.id);
      if (was && was.json === json) continue;
      if (!was) {
        const { data, error } = await db.from("projects").insert({ workspace_id: workspaceId, id: p.id, data: p }).select("rev").single();
        if (error) return { ok: false, kind: "error", message: error.message };
        synced.set(p.id, { rev: data.rev as number, json });
        continue;
      }
      const { data, error } = await db
        .from("projects")
        .update({ data: p })
        .eq("workspace_id", workspaceId)
        .eq("id", p.id)
        .eq("rev", was.rev)
        .select("rev");
      if (error) return { ok: false, kind: "error", message: error.message };
      if (!data || data.length === 0) return { ok: false, kind: "conflict", projectName: p.name };
      synced.set(p.id, { rev: data[0].rev as number, json });
    }
    const kept = new Set(projects.map((p) => p.id));
    for (const id of [...synced.keys()]) {
      if (kept.has(id)) continue;
      const { data, error } = await db.from("projects").delete().eq("workspace_id", workspaceId).eq("id", id).select("id");
      if (error) return { ok: false, kind: "error", message: error.message };
      if (!data || data.length === 0) return { ok: false, kind: "error", message: "Only workspace owners can delete projects." };
      synced.delete(id);
    }
    return { ok: true };
  } catch (e) {
    return { ok: false, kind: "error", message: e instanceof Error ? e.message : String(e) };
  }
}

/** Plain-language text for a failed load or save. */
export function cloudErrorText(message: string): string {
  if (/fetch|network|Failed to fetch|Load failed/i.test(message))
    return "Can't reach the shared workspace. Check your connection. If it has gone a week without use, Supabase may have paused it; the workspace owner can restore it.";
  return message;
}

// ---------- Members ----------

export type Member = { userId: string; email: string; role: Role };

export async function listMembers(workspaceId: string): Promise<Member[]> {
  const { data, error } = await supabase()
    .from("memberships")
    .select("user_id, email, role")
    .eq("workspace_id", workspaceId)
    .order("email");
  if (error) throw new Error(error.message);
  return (data ?? []).map((r) => ({ userId: r.user_id as string, email: (r.email as string) ?? "", role: r.role as Role }));
}

/** Owners only (row-level security). A workspace always keeps one owner. */
export async function setMemberRole(workspaceId: string, userId: string, role: Role): Promise<void> {
  const { data, error } = await supabase()
    .from("memberships")
    .update({ role })
    .eq("workspace_id", workspaceId)
    .eq("user_id", userId)
    .select("user_id");
  if (error) throw new Error(friendly(error.message));
  if (!data?.length) throw new Error("Only owners can change roles.");
}

export async function removeMember(workspaceId: string, userId: string): Promise<void> {
  const { data, error } = await supabase().from("memberships").delete().eq("workspace_id", workspaceId).eq("user_id", userId).select("user_id");
  if (error) throw new Error(friendly(error.message));
  if (!data?.length) throw new Error("Only owners can remove people.");
}

/** Add someone by email, through the server route that holds the secret key. */
export async function inviteMember(workspaceId: string, email: string, role: Role): Promise<{ existed: boolean }> {
  const { data } = await supabase().auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error("Your sign-in has expired. Sign in again.");
  const res = await fetch("/api/invite", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ workspaceId, email, role }),
  });
  const body = (await res.json().catch(() => ({}))) as { error?: string; existed?: boolean };
  if (!res.ok) throw new Error(body.error ?? `Inviting failed (HTTP ${res.status}).`);
  return { existed: !!body.existed };
}

const friendly = (m: string) => (/at least one owner/i.test(m) ? "A workspace needs at least one owner. Make someone else an owner first." : m);
