"use client";

import { useId, useState } from "react";
import { IconPlus } from "@tabler/icons-react";
import Dialog, { inputClass, primaryButton, quietButton } from "@/components/ui/Dialog";
import { LOCAL_SPACE, useWorkspace } from "@/state/ProjectProvider";
import MembersDialog from "./MembersDialog";
import CopyLocalDialog from "./CopyLocalDialog";

const ROLE: Record<string, string> = { owner: "Owner", editor: "Editor", viewer: "Viewer" };

/** Signed in only: choose between this browser's projects and the shared workspaces, or start a workspace. */
export default function WorkspaceSwitcher() {
  const { session, workspaces, space, switchSpace, createWorkspace, loaded } = useWorkspace();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const selectId = useId();
  const nameId = useId();
  if (!session) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await createWorkspace(name.trim());
      setCreating(false);
      setName("");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
    setBusy(false);
  };

  return (
    <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
      <label htmlFor={selectId} className="text-muted">
        Workspace
      </label>
      <select
        id={selectId}
        value={space}
        disabled={!loaded}
        onChange={(e) => void switchSpace(e.target.value)}
        className="max-w-full rounded-full bg-surface px-3 py-1.5 text-ink ring-1 ring-line focus:outline-none focus-visible:ring-2 focus-visible:ring-orange disabled:text-faint"
      >
        <option value={LOCAL_SPACE}>This browser (only you)</option>
        {workspaces.map((w) => (
          <option key={w.id} value={w.id}>
            {w.name} ({ROLE[w.role]})
          </option>
        ))}
      </select>
      <button
        type="button"
        onClick={() => setCreating(true)}
        className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-muted transition-colors hover:bg-surface hover:text-ink"
      >
        <IconPlus size={16} aria-hidden /> New workspace
      </button>
      <MembersDialog />
      <CopyLocalDialog />

      <Dialog open={creating} onClose={() => setCreating(false)} title="New shared workspace">
        <form onSubmit={submit} className="mt-3">
          <p className="text-sm text-muted">You will be its owner. Projects in it are saved online and shared with the people you add.</p>
          <label htmlFor={nameId} className="mt-4 block text-sm font-medium">
            Name
          </label>
          <input id={nameId} value={name} onChange={(e) => setName(e.target.value)} maxLength={120} className={inputClass} />
          {error && (
            <p role="alert" className="mt-2 text-sm text-tan-soft">
              {error}
            </p>
          )}
          <div className="mt-4 flex justify-end gap-2">
            <button type="button" onClick={() => setCreating(false)} className={quietButton}>
              Cancel
            </button>
            <button type="submit" disabled={busy || !name.trim()} className={primaryButton}>
              {busy ? "Creating…" : "Create workspace"}
            </button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
