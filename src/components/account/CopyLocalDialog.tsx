"use client";

import { useState } from "react";
import { IconCopy } from "@tabler/icons-react";
import Dialog, { primaryButton, quietButton } from "@/components/ui/Dialog";
import type { Project } from "@/content/demo";
import { useWorkspace } from "@/state/ProjectProvider";
import { LEGACY_KEY, WORKSPACE_KEY, loadWorkspace, type Workspace } from "@/state/workspace";
import { downloadBackup } from "@/components/projects/ProjectDialogs";

/** This browser's own projects (not the demos), read straight from storage. */
function readLocal(): Workspace | null {
  try {
    return loadWorkspace(localStorage.getItem(WORKSPACE_KEY), localStorage.getItem(LEGACY_KEY));
  } catch {
    return null;
  }
}
const ownProjects = (ws: Workspace | null): Project[] => (ws?.projects ?? []).filter((p) => !p.isDemo && !p.caseStudy);

/**
 * Copy projects from this browser into the open shared workspace. A backup
 * of this browser downloads first; the browser's projects are not changed.
 */
export default function CopyLocalDialog() {
  const { cloud, copyIntoSpace } = useWorkspace();
  const [open, setOpen] = useState(false);
  const [local, setLocal] = useState<Workspace | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [done, setDone] = useState("");
  if (!cloud || cloud.role === "viewer") return null;
  const mine = ownProjects(local);

  const start = () => {
    const ws = readLocal();
    setLocal(ws);
    setPicked(new Set(ownProjects(ws).map((p) => p.id)));
    setDone("");
    setOpen(true);
  };

  const copy = () => {
    if (!local) return;
    downloadBackup(local, "this-browser");
    const chosen = mine.filter((p) => picked.has(p.id));
    copyIntoSpace(chosen);
    setDone(
      `Copied ${chosen.length} ${chosen.length === 1 ? "project" : "projects"} into ${cloud.name}. A backup of this browser was downloaded first, and the originals are still in this browser.`,
    );
  };

  return (
    <>
      <button
        type="button"
        onClick={start}
        className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-muted transition-colors hover:bg-surface hover:text-ink"
      >
        <IconCopy size={16} aria-hidden /> Copy from this browser
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} title={`Copy projects into ${cloud.name}`}>
        {done ? (
          <>
            <p role="status" className="mt-3 text-sm text-steel-soft">
              {done}
            </p>
            <div className="mt-4 flex justify-end">
              <button type="button" onClick={() => setOpen(false)} className={primaryButton}>
                Done
              </button>
            </div>
          </>
        ) : mine.length === 0 ? (
          <p className="mt-3 text-sm text-muted">This browser has no projects of its own to copy. The demos stay out of shared workspaces.</p>
        ) : (
          <>
            <p className="mt-3 text-sm text-muted">
              Copies are shared with everyone in {cloud.name}. A backup of this browser downloads first, and the projects stay in this
              browser too. Only copy governance work: no student records or other personal data.
            </p>
            <fieldset className="mt-4">
              <legend className="text-sm font-medium">Projects in this browser</legend>
              <ul className="mt-2 space-y-1.5 text-sm">
                {mine.map((p) => (
                  <li key={p.id}>
                    <label className="flex cursor-pointer items-start gap-2">
                      <input
                        type="checkbox"
                        checked={picked.has(p.id)}
                        onChange={(e) => {
                          const next = new Set(picked);
                          if (e.target.checked) next.add(p.id);
                          else next.delete(p.id);
                          setPicked(next);
                        }}
                        className="mt-1 accent-orange"
                      />
                      <span>
                        {p.name}
                        {p.blurb && <span className="block text-xs text-faint">{p.blurb}</span>}
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            </fieldset>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setOpen(false)} className={quietButton}>
                Cancel
              </button>
              <button type="button" onClick={copy} disabled={picked.size === 0} className={primaryButton}>
                Download backup and copy {picked.size}
              </button>
            </div>
          </>
        )}
      </Dialog>
    </>
  );
}
