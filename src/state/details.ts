import type { ActivityComment, ActivityDetail, ActivityLink, Project } from "@/content/demo";
import { formatDate } from "@/lib/format";
import { addLog } from "./log";

/**
 * Activity details: owner, due date, notes, links and comments, kept in the
 * project by activity ID. An activity with nothing set has no entry, so
 * older saves need no repair.
 */

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const str = (v: unknown) => (typeof v === "string" ? v : "");

export const detailOf = (p: Project, activityId: string): ActivityDetail => p.details?.[activityId] ?? {};

/** True when nothing is set, so the entry can be dropped. */
const isEmpty = (d: ActivityDetail) => !d.owner && !d.due && !d.notes && !d.links?.length && !d.comments?.length;

/** Write one activity's details, dropping the entry (and the whole map) when empty. */
function put(p: Project, activityId: string, d: ActivityDetail): Project {
  const details = { ...(p.details ?? {}) };
  if (isEmpty(d)) delete details[activityId];
  else details[activityId] = d;
  const next = { ...p };
  if (Object.keys(details).length) next.details = details;
  else delete next.details;
  return next;
}

/** "a.b@x.edu" shows as "a.b"; a typed name shows as it is. */
export const ownerLabel = (owner: string) => (owner.includes("@") ? owner.split("@")[0] : owner);

/** Two letters for a Board card. */
export function ownerInitials(owner: string) {
  const parts = ownerLabel(owner).split(/[\s._-]+/).filter(Boolean);
  return (parts.length > 1 ? parts[0][0] + parts[1][0] : (parts[0] ?? "?").slice(0, 2)).toUpperCase();
}

/** Owner changes are logged. "" clears it. */
export function setOwner(p: Project, activityId: string, owner: string): Project {
  const d = detailOf(p, activityId);
  const v = owner.trim();
  if ((d.owner ?? "") === v) return p;
  const next = put(p, activityId, { ...d, owner: v || undefined });
  return addLog(next, v ? `${activityId} owner set to ${v}` : `${activityId} owner cleared`);
}

/** Due date changes are logged. "" clears it. */
export function setDue(p: Project, activityId: string, due: string): Project {
  const d = detailOf(p, activityId);
  const v = DAY.test(due) ? due : "";
  if ((d.due ?? "") === v) return p;
  const next = put(p, activityId, { ...d, due: v || undefined });
  return addLog(next, v ? `${activityId} due date set to ${formatDate(v)}` : `${activityId} due date cleared`);
}

/** Notes are not logged: they change on every keystroke. */
export function setNotes(p: Project, activityId: string, notes: string): Project {
  const d = detailOf(p, activityId);
  if ((d.notes ?? "") === notes) return p;
  return put(p, activityId, { ...d, notes: notes || undefined });
}

export function addLink(p: Project, activityId: string, link: ActivityLink): Project {
  const d = detailOf(p, activityId);
  return put(p, activityId, { ...d, links: [...(d.links ?? []), link] });
}

export function removeLink(p: Project, activityId: string, linkId: string): Project {
  const d = detailOf(p, activityId);
  return put(p, activityId, { ...d, links: (d.links ?? []).filter((l) => l.id !== linkId) });
}

export function addComment(p: Project, activityId: string, c: ActivityComment): Project {
  const d = detailOf(p, activityId);
  return put(p, activityId, { ...d, comments: [...(d.comments ?? []), c] });
}

export function deleteComment(p: Project, activityId: string, commentId: string): Project {
  const d = detailOf(p, activityId);
  return put(p, activityId, { ...d, comments: (d.comments ?? []).filter((c) => c.id !== commentId) });
}

/** Only http and https links are kept, so a saved link can never run script. */
export const isWebLink = (url: string) => /^https?:\/\/\S+$/i.test(url.trim());

/** Repair saved details: known shapes only, empty entries dropped. */
export function normalizeDetails(raw: unknown): Record<string, ActivityDetail> | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const out: Record<string, ActivityDetail> = {};
  for (const [id, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!v || typeof v !== "object") continue;
    const r = v as Record<string, unknown>;
    const links = Array.isArray(r.links)
      ? r.links
          .map((l) => l as Record<string, unknown>)
          .filter((l) => l && isWebLink(str(l.url)))
          .map((l, i) => ({ id: str(l.id) || `ln-${i}`, label: str(l.label) || str(l.url), url: str(l.url).trim() }))
      : [];
    const comments = Array.isArray(r.comments)
      ? r.comments
          .map((c) => c as Record<string, unknown>)
          .filter((c) => c && str(c.text).trim())
          .map((c, i) => ({ id: str(c.id) || `cm-${i}`, by: str(c.by), at: str(c.at), text: str(c.text) }))
      : [];
    const d: ActivityDetail = {
      ...(str(r.owner).trim() ? { owner: str(r.owner).trim() } : {}),
      ...(DAY.test(str(r.due)) ? { due: str(r.due) } : {}),
      ...(str(r.notes) ? { notes: str(r.notes) } : {}),
      ...(links.length ? { links } : {}),
      ...(comments.length ? { comments } : {}),
    };
    if (!isEmpty(d)) out[id] = d;
  }
  return Object.keys(out).length ? out : undefined;
}
