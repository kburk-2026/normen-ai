"use client";

import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from "react";
import { IconCalendar, IconExternalLink, IconLink, IconMessage, IconTrash, IconUser, IconX } from "@tabler/icons-react";
import { inputClass, primaryButton } from "@/components/ui/Dialog";
import { PHASES } from "@/content/phases";
import { lifecycleFor } from "@/content/lifecycle";
import { formatDate, localDay, today } from "@/lib/format";
import { useProject, useWorkspace } from "@/state/ProjectProvider";
import { isWebLink, ownerLabel } from "@/state/details";
import { STATUS } from "./StatusButton";
import { displayId } from "@/state/project";

/**
 * The activity detail drawer: owner, due date, notes, links and comments.
 * Any activity title in the Workbench opens it through `useActivityDrawer`.
 */

const DrawerContext = createContext<(activityId: string) => void>(() => {});
export const useActivityDrawer = () => useContext(DrawerContext);

export function ActivityDrawerProvider({ children }: { children: React.ReactNode }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const open = useCallback((id: string) => setOpenId(id), []);
  return (
    <DrawerContext.Provider value={open}>
      {children}
      <Drawer activityId={openId} onClose={() => setOpenId(null)} />
    </DrawerContext.Provider>
  );
}

/** An activity title that opens its drawer. */
export function ActivityTitle({ id, title, className = "" }: { id: string; title: string; className?: string }) {
  const open = useActivityDrawer();
  return (
    <button
      type="button"
      onClick={() => open(id)}
      aria-haspopup="dialog"
      className={`text-left font-medium underline-offset-2 hover:text-orange-soft hover:underline ${className}`}
    >
      {title}
    </button>
  );
}

function Drawer({ activityId, onClose }: { activityId: string | null; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const { project, statusOf } = useProject();
  const activity = activityId ? lifecycleFor(project.track).activities.find((a) => a.id === activityId) : undefined;
  const isOpen = !!activity;

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (isOpen && !d.open) d.showModal();
    if (!isOpen && d.open) d.close();
  }, [isOpen]);

  // Closing: let the focused field save first (blur), then close.
  const close = () => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    onClose();
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby="activity-drawer-title"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && close()}
      className="m-0 ml-auto h-dvh max-h-none w-[min(30rem,100vw)] overflow-hidden border-l border-line bg-surface p-0 text-ink shadow-2xl backdrop:bg-black/50"
    >
      {activity && (
        <div className="flex h-full flex-col">
          <div className="flex items-start justify-between gap-3 border-b border-line p-5">
            <div>
              <p className="font-mono text-xs text-faint">
                {displayId(project, activity.id)} · {PHASES.find((p) => p.id === activity.phase)?.name} · {STATUS[statusOf(activity.id)].label}
              </p>
              <h2 id="activity-drawer-title" className="mt-1 font-display text-xl font-medium">
                {activity.title}
              </h2>
              <p className="mt-1 text-sm text-muted">{activity.detail}</p>
            </div>
            <button type="button" onClick={close} aria-label="Close" className="text-faint hover:text-ink">
              <IconX size={20} aria-hidden />
            </button>
          </div>
          {/* Keyed so each activity starts with its own field values. */}
          <DrawerBody key={activity.id} activityId={activity.id} />
        </div>
      )}
    </dialog>
  );
}

function DrawerBody({ activityId }: { activityId: string }) {
  const { detailOf, setOwner, setDue, setNotes, addLink, removeLink, addComment, deleteComment, me, readOnly } = useProject();
  const { cloud, saveState } = useWorkspace();
  const d = detailOf(activityId);
  const ids = { owner: useId(), due: useId(), notes: useId(), label: useId(), url: useId(), comment: useId() };

  // Owner and due date save when the field is left, so the changelog gets one line, not one per keystroke.
  const [owner, setOwnerText] = useState(d.owner ?? "");
  const [due, setDueText] = useState(d.due ?? "");
  const [link, setLink] = useState({ label: "", url: "" });
  const [comment, setComment] = useState("");
  const members = useMembers(cloud?.id);

  const ownerOptions = members && d.owner && !members.includes(d.owner) ? [d.owner, ...members] : (members ?? []);

  return (
    <>
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5">
        {readOnly && <p className="rounded-lg bg-canvas px-3 py-2 text-sm text-muted">You can view this workspace but not change it.</p>}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor={ids.owner} className="text-sm font-medium">
              Owner
            </label>
            {cloud ? (
              <select
                id={ids.owner}
                value={d.owner ?? ""}
                disabled={readOnly || !members}
                onChange={(e) => setOwner(activityId, e.target.value)}
                className={inputClass}
              >
                <option value="">{members ? "No owner" : "Loading members…"}</option>
                {ownerOptions.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            ) : (
              <input
                id={ids.owner}
                value={owner}
                disabled={readOnly}
                placeholder="A name"
                onChange={(e) => setOwnerText(e.target.value)}
                onBlur={() => setOwner(activityId, owner)}
                onKeyDown={(e) => e.key === "Enter" && setOwner(activityId, owner)}
                className={inputClass}
              />
            )}
          </div>
          <div>
            <label htmlFor={ids.due} className="text-sm font-medium">
              Due date
            </label>
            <input
              id={ids.due}
              type="date"
              value={due}
              disabled={readOnly}
              onChange={(e) => setDueText(e.target.value)}
              onBlur={() => setDue(activityId, due)}
              onKeyDown={(e) => e.key === "Enter" && setDue(activityId, due)}
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label htmlFor={ids.notes} className="text-sm font-medium">
            Notes
          </label>
          <textarea
            id={ids.notes}
            rows={4}
            value={d.notes ?? ""}
            disabled={readOnly}
            onChange={(e) => setNotes(activityId, e.target.value)}
            placeholder="What's been done, what's blocking it, decisions made."
            className={inputClass}
          />
        </div>

        <section aria-labelledby={`${ids.url}-h`}>
          <h3 id={`${ids.url}-h`} className="text-sm font-medium">
            Links and files
          </h3>
          <p className="text-xs text-muted">Link to the file where it lives (SharePoint, Drive, Box). Normen doesn&apos;t store files.</p>
          {!!d.links?.length && (
            <ul className="mt-2 space-y-1.5">
              {d.links.map((l) => (
                <li key={l.id} className="flex items-center gap-2 rounded-lg bg-canvas px-3 py-2 text-sm">
                  <a href={l.url} target="_blank" rel="noreferrer noopener" className="flex-1 truncate text-orange-soft underline underline-offset-2">
                    {l.label} <IconExternalLink size={13} className="inline" aria-label="(opens in a new tab)" />
                  </a>
                  {!readOnly && (
                    <button
                      type="button"
                      aria-label={`Remove link ${l.label}`}
                      onClick={() => removeLink(activityId, l.id)}
                      className="text-faint hover:text-ink"
                    >
                      <IconTrash size={15} aria-hidden />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
          {!readOnly && (
            <form
              className="mt-2 grid gap-2 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
              onSubmit={(e) => {
                e.preventDefault();
                if (!isWebLink(link.url)) return;
                addLink(activityId, link.label, link.url);
                setLink({ label: "", url: "" });
              }}
            >
              <div>
                <label htmlFor={ids.label} className="text-xs text-muted">
                  Name
                </label>
                <input id={ids.label} value={link.label} onChange={(e) => setLink({ ...link, label: e.target.value })} className={inputClass} />
              </div>
              <div>
                <label htmlFor={ids.url} className="text-xs text-muted">
                  Address
                </label>
                <input
                  id={ids.url}
                  type="url"
                  placeholder="https://"
                  value={link.url}
                  onChange={(e) => setLink({ ...link, url: e.target.value })}
                  className={inputClass}
                />
              </div>
              <button
                type="submit"
                disabled={!isWebLink(link.url)}
                className="rounded-full border border-line px-4 py-1.5 text-sm text-muted hover:text-ink disabled:cursor-not-allowed disabled:text-faint"
              >
                Add link
              </button>
            </form>
          )}
        </section>

        <section aria-labelledby={`${ids.comment}-h`}>
          <h3 id={`${ids.comment}-h`} className="text-sm font-medium">
            Comments
          </h3>
          {!d.comments?.length ? (
            <p className="mt-1 text-sm text-faint">No comments yet.</p>
          ) : (
            <ol className="mt-2 space-y-3">
              {d.comments.map((c) => (
                <li key={c.id} className="text-sm">
                  <p className="flex items-center gap-2 text-xs text-faint">
                    <span className="font-medium text-muted">{c.by ? ownerLabel(c.by) : cloud ? "Added in a browser" : "You"}</span>
                    <span>· {c.at ? formatDate(localDay(c.at)) : ""}</span>
                    {!readOnly && c.by === me && (
                      <button
                        type="button"
                        onClick={() => deleteComment(activityId, c.id)}
                        className="ml-auto text-faint hover:text-ink"
                        aria-label={`Delete your comment: ${c.text.slice(0, 40)}`}
                      >
                        <IconTrash size={14} aria-hidden />
                      </button>
                    )}
                  </p>
                  <p className="mt-0.5 whitespace-pre-wrap">{c.text}</p>
                </li>
              ))}
            </ol>
          )}
          {!readOnly && (
            <form
              className="mt-2"
              onSubmit={(e) => {
                e.preventDefault();
                addComment(activityId, comment);
                setComment("");
              }}
            >
              <label htmlFor={ids.comment} className="sr-only">
                Add a comment
              </label>
              <textarea
                id={ids.comment}
                rows={2}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Add a comment"
                className={inputClass}
              />
              <button type="submit" disabled={!comment.trim()} className={`${primaryButton} mt-2`}>
                Comment
              </button>
            </form>
          )}
        </section>
      </div>

      <p className="border-t border-line px-5 py-3 text-xs text-faint">
        {saveState === "error" || saveState === "conflict" ? (
          <span className="text-tan-soft">Not saved. Close this panel to see why. </span>
        ) : saveState === "saving" ? (
          "Saving… "
        ) : saveState === "saved" ? (
          "Saved. "
        ) : (
          ""
        )}
        Owner and due date changes go in the changelog.
      </p>
    </>
  );
}

/** The open shared workspace's member emails, or null while loading. Undefined workspace: none needed. */
function useMembers(workspaceId: string | undefined) {
  const [members, setMembers] = useState<string[] | null>(null);
  useEffect(() => {
    if (!workspaceId) return;
    let live = true;
    void import("@/state/cloud")
      .then((c) => c.listMembers(workspaceId))
      .then((list) => live && setMembers(list.map((m) => m.email).filter(Boolean)))
      .catch(() => live && setMembers([]));
    return () => {
      live = false;
    };
  }, [workspaceId]);
  return members;
}

/** Past its due date and not done. */
export function isOverdue(due: string | undefined, done: boolean) {
  return !!due && !done && due < today();
}

/** Owner, due date, and link and comment counts under an activity title. Nothing when none is set. */
export function ActivityMeta({ id }: { id: string }) {
  const { detailOf, statusOf } = useProject();
  const d = detailOf(id);
  const links = d.links?.length ?? 0;
  const comments = d.comments?.length ?? 0;
  if (!d.owner && !d.due && !links && !comments) return null;
  const overdue = isOverdue(d.due, statusOf(id) === "done");
  return (
    <span className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-faint">
      {d.owner && (
        <span className="inline-flex items-center gap-1">
          <IconUser size={13} aria-hidden />
          <span className="sr-only">Owner:</span> {ownerLabel(d.owner)}
        </span>
      )}
      {d.due && (
        <span className={`inline-flex items-center gap-1 ${overdue ? "text-tan-soft" : ""}`}>
          <IconCalendar size={13} aria-hidden /> {overdue ? "Overdue, was due" : "Due"} {formatDate(d.due)}
        </span>
      )}
      {links > 0 && (
        <span className="inline-flex items-center gap-1">
          <IconLink size={13} aria-hidden /> {links} {links === 1 ? "link" : "links"}
        </span>
      )}
      {comments > 0 && (
        <span className="inline-flex items-center gap-1">
          <IconMessage size={13} aria-hidden /> {comments} {comments === 1 ? "comment" : "comments"}
        </span>
      )}
    </span>
  );
}
