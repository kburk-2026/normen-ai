"use client";

import { useEffect, useState } from "react";
import type { Project } from "@/content/demo";
import { LOCAL_SPACE, useWorkspace } from "./ProjectProvider";

const KEY = "normen:hideDemos";
const EVENT = "normen:hideDemos";

export const isSample = (p: Pick<Project, "isDemo" | "caseStudy">) => !!(p.isDemo || p.caseStudy);

/**
 * P2-3: hide the demo and case study in the Console and Portfolio. Shown by
 * default in this browser (the public portfolio site), hidden by default in
 * a shared workspace. Saved in this browser and shared by both pages.
 */
export function useHideDemos(): [boolean, (hide: boolean) => void] {
  const { space } = useWorkspace();
  const fallback = space !== LOCAL_SPACE;
  const [hide, setHide] = useState(fallback);
  useEffect(() => {
    const read = () => {
      const v = localStorage.getItem(KEY);
      setHide(v === null ? fallback : v === "1");
    };
    read();
    window.addEventListener(EVENT, read);
    return () => window.removeEventListener(EVENT, read);
  }, [fallback]);
  const set = (h: boolean) => {
    localStorage.setItem(KEY, h ? "1" : "0");
    window.dispatchEvent(new Event(EVENT));
  };
  return [hide, set];
}

/** A pressed-state button; only drawn when there is a sample to hide. */
export function HideDemosButton({ projects, hide, onChange }: { projects: Project[]; hide: boolean; onChange: (h: boolean) => void }) {
  const n = projects.filter(isSample).length;
  if (!n) return null;
  return (
    <button
      type="button"
      aria-pressed={hide}
      onClick={() => onChange(!hide)}
      className={`rounded-full px-3 py-1 text-sm transition-colors ${hide ? "bg-ink text-canvas" : "text-muted hover:bg-surface hover:text-ink"}`}
    >
      Hide demos ({n})
    </button>
  );
}
