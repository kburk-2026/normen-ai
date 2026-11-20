"use client";

import { useCallback, useEffect, useId, useState } from "react";
import { IconUsers } from "@tabler/icons-react";
import Dialog, { inputClass, primaryButton } from "@/components/ui/Dialog";
import { LOCAL_SPACE, useWorkspace } from "@/state/ProjectProvider";
import type { Member, Role } from "@/state/cloud";

const ROLES: { id: Role; label: string; hint: string }[] = [
  { id: "viewer", label: "Viewer", hint: "Reads projects" },
  { id: "editor", label: "Editor", hint: "Reads and edits projects" },
  { id: "owner", label: "Owner", hint: "Also deletes projects and manages people" },
];

/** Who is in the open shared workspace. Owners invite people, change roles and remove people. */
export default function MembersDialog() {
  const { cloud, session, refreshWorkspaces, switchSpace } = useWorkspace();
  const [open, setOpen] = useState(false);
  const [members, setMembers] = useState<Member[]>([]);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("editor");
  const [busy, setBusy] = useState(false);
  const emailId = useId();
  const roleId = useId();
  const isOwner = cloud?.role === "owner";

  const load = useCallback(async () => {
    if (!cloud) return;
    const { listMembers } = await import("@/state/cloud");
    try {
      setMembers(await listMembers(cloud.id));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, [cloud]);

  useEffect(() => {
    if (open) {
      setError("");
      setStatus("");
      void load();
    }
  }, [open, load]);

  if (!cloud || !session) return null;

  /** Run a change, then re-read the list. Changes to your own membership also re-read your workspaces. */
  const act = async (fn: () => Promise<string>, self = false) => {
    setBusy(true);
    setError("");
    setStatus("");
    try {
      setStatus(await fn());
      if (self) await refreshWorkspaces();
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
    setBusy(false);
  };

  const invite = (e: React.FormEvent) => {
    e.preventDefault();
    const address = email.trim();
    void act(async () => {
      const { inviteMember } = await import("@/state/cloud");
      const { existed } = await inviteMember(cloud.id, address, role);
      setEmail("");
      const signIn = `${window.location.origin}/sign-in`;
      return existed
        ? `${address} is in as ${role}. They already had an account and can sign in at ${signIn}.`
        : `${address} is in as ${role}. Tell them to sign in at ${signIn} with this email; Normen does not email them about it.`;
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-muted transition-colors hover:bg-surface hover:text-ink"
      >
        <IconUsers size={16} aria-hidden /> Members
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} title={`People in ${cloud.name}`}>
        <ul className="mt-3 divide-y divide-line text-sm">
          {members.map((m) => {
            const me = m.userId === session.id;
            return (
              <li key={m.userId} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span className="min-w-0 break-all">
                  {m.email || "Unknown account"}
                  {me && <span className="ml-1 text-faint">(you)</span>}
                </span>
                {isOwner ? (
                  <span className="flex items-center gap-2">
                    <select
                      aria-label={`Role for ${m.email}`}
                      value={m.role}
                      disabled={busy}
                      onChange={(e) => {
                        // Read the choice now: the list re-renders with the saved role before the change lands.
                        const next = e.target.value as Role;
                        void act(async () => {
                          const { setMemberRole } = await import("@/state/cloud");
                          await setMemberRole(cloud.id, m.userId, next);
                          return `${m.email} is now ${ROLES.find((r) => r.id === next)?.label.toLowerCase()}.`;
                        }, me);
                      }}
                      className="rounded-full bg-canvas px-2.5 py-1 text-ink ring-1 ring-line focus:outline-none focus-visible:ring-2 focus-visible:ring-orange"
                    >
                      {ROLES.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        void act(async () => {
                          const { removeMember } = await import("@/state/cloud");
                          await removeMember(cloud.id, m.userId);
                          if (me) await switchSpace(LOCAL_SPACE);
                          return `${m.email} was removed.`;
                        }, me)
                      }
                      className="text-xs text-muted underline underline-offset-2 hover:text-ink"
                      aria-label={`Remove ${m.email}`}
                    >
                      Remove
                    </button>
                  </span>
                ) : (
                  <span className="text-muted">{ROLES.find((r) => r.id === m.role)?.label}</span>
                )}
              </li>
            );
          })}
        </ul>

        {isOwner && (
          <form onSubmit={invite} className="mt-4 border-t border-line pt-4">
            <p className="text-sm font-medium">Add someone</p>
            <label htmlFor={emailId} className="mt-2 block text-xs text-muted">
              Email
            </label>
            <input id={emailId} type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
            <label htmlFor={roleId} className="mt-3 block text-xs text-muted">
              Role
            </label>
            <select
              id={roleId}
              value={role}
              onChange={(e) => setRole(e.target.value as Role)}
              className="mt-1.5 rounded-full bg-canvas px-3 py-1.5 text-sm text-ink ring-1 ring-line focus:outline-none focus-visible:ring-2 focus-visible:ring-orange"
            >
              {ROLES.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}: {r.hint.toLowerCase()}
                </option>
              ))}
            </select>
            <p className="mt-3 text-xs text-faint">
              Only add people whose organization allows its project work to be stored here. Normen holds governance work only: no student
              records or other personal data.
            </p>
            <button type="submit" disabled={busy || !/^\S+@\S+\.\S+$/.test(email.trim())} className={`mt-3 ${primaryButton}`}>
              {busy ? "Working…" : "Add to workspace"}
            </button>
          </form>
        )}

        {(error || status) && (
          <p role={error ? "alert" : "status"} className={`mt-3 text-sm ${error ? "text-tan-soft" : "text-steel-soft"}`}>
            {error || status}
          </p>
        )}
      </Dialog>
    </>
  );
}
