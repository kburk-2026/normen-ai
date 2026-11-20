"use client";

import { useWorkspace } from "@/state/ProjectProvider";

/** A banner when the latest change could not be saved (with Reload when someone else saved first), or a note for viewers. */
export default function SaveProblem({ className = "" }: { className?: string }) {
  const { saveState, saveError, reloadSpace, cloud } = useWorkspace();
  if (saveState === "readonly")
    return (
      <p className={`max-w-2xl rounded-xl bg-surface px-3 py-2 text-sm text-muted ${className}`}>
        View only: you are a viewer in {cloud?.name ?? "this workspace"}, so you can read projects but not change them.
      </p>
    );
  if (!saveError || (saveState !== "error" && saveState !== "conflict")) return null;
  return (
    <p role="alert" className={`max-w-2xl rounded-xl bg-tan-bg px-3 py-2 text-sm text-tan-soft ${className}`}>
      Not saved: {saveError}
      {saveState === "conflict" && (
        <button type="button" onClick={() => void reloadSpace()} className="ml-2 text-orange underline underline-offset-2 hover:text-orange-soft">
          Reload
        </button>
      )}
    </p>
  );
}
