"use client";

import { useState } from "react";
import { IconChevronLeft, IconChevronRight, IconLock } from "@tabler/icons-react";
import { PHASES, STAGES, type PhaseId } from "@/content/phases";
import { lifecycleFor } from "@/content/lifecycle";
import type { ActivityStatus } from "@/content/demo";
import { useProject } from "@/state/ProjectProvider";
import { displayId, phaseState } from "@/state/project";
import StatusButton, { STATUS } from "./StatusButton";
import { ActivityTitle, isOverdue } from "./ActivityDrawer";
import { ownerInitials } from "@/state/details";
import { formatDate } from "@/lib/format";

type Filter = PhaseId | "open";
const COLUMNS: ActivityStatus[] = ["todo", "doing", "done"];

/** Same data as the list: columns are status, chips pick the phase. */
export default function BoardView() {
  const { project, statusOf, setStatus, detailOf } = useProject();
  const { activities: ACTIVITIES } = lifecycleFor(project.track);
  const current = PHASES.find((p) => phaseState(project, p.id) === "current");
  const [filter, setFilter] = useState<Filter>(current?.id ?? "open");

  const shown = ACTIVITIES.filter((a) =>
    filter === "open" ? phaseState(project, a.phase) !== "locked" : a.phase === filter,
  );

  return (
    <>
      <div className="flex flex-wrap gap-1.5 text-sm" role="group" aria-label="Filter by phase">
        <Chip active={filter === "open"} onClick={() => setFilter("open")}>
          All open
        </Chip>
        {PHASES.map((p) => {
          const locked = phaseState(project, p.id) === "locked";
          return (
            <Chip key={p.id} active={filter === p.id} disabled={locked} onClick={() => setFilter(p.id)}>
              {locked && <IconLock size={12} aria-label="Locked:" />}
              {p.name}
            </Chip>
          );
        })}
      </div>

      <p className="mt-3 text-xs text-faint">
        Cards do not drag. Move one with the arrows on the card, or click its status circle.
      </p>

      <div className="mt-3 grid items-start gap-3 md:grid-cols-3">
        {COLUMNS.map((col) => {
          const cards = shown.filter((a) => statusOf(a.id) === col);
          return (
            <section key={col} aria-label={STATUS[col].label} className="rounded-2xl bg-surface p-3">
              <h2 className="flex items-center justify-between px-1 pb-3 text-sm font-medium">
                {STATUS[col].label} <span className="font-mono text-xs text-faint">{cards.length}</span>
              </h2>
              <ul className="space-y-2">
                {cards.map((a) => {
                  const phase = PHASES.find((p) => p.id === a.phase)!;
                  const d = detailOf(a.id);
                  const overdue = isOverdue(d.due, col === "done");
                  const locked = phaseState(project, a.phase) === "locked";
                  const i = COLUMNS.indexOf(col);
                  const left = COLUMNS[i - 1];
                  const right = COLUMNS[i + 1];
                  return (
                    <li key={a.id} className="flex items-start gap-2 rounded-xl bg-canvas p-3">
                      <StatusButton activity={a} locked={locked} size={18} />
                      <div className="min-w-0 flex-1">
                        <ActivityTitle id={a.id} title={a.title} className="text-sm" />
                        <p className="mt-2 flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-[11px] text-faint">{displayId(project, a.id)}</span>
                          <span className="text-[11px] text-faint">· {phase.name}</span>
                          <span className={`rounded-full px-2 py-0.5 text-[11px] ${STAGES[a.stage].tag}`}>
                            {STAGES[a.stage].label}
                          </span>
                          {d.due && (
                            <span className={`text-[11px] ${overdue ? "text-tan-soft" : "text-faint"}`}>
                              {overdue ? "Overdue, was due" : "Due"} {formatDate(d.due)}
                            </span>
                          )}
                          {d.owner && (
                            <span
                              className="ml-auto grid size-6 place-items-center rounded-full bg-steel-bg text-[10px] font-medium text-steel-soft"
                              title={`Owner: ${d.owner}`}
                            >
                              <span aria-hidden>{ownerInitials(d.owner)}</span>
                              <span className="sr-only">Owner: {d.owner}</span>
                            </span>
                          )}
                        </p>
                        {!locked && (
                          <p className="mt-2 flex gap-1">
                            {left && (
                              <button
                                type="button"
                                onClick={() => setStatus(a.id, left)}
                                aria-label={`Move ${displayId(project, a.id)} ${a.title} to ${STATUS[left].label}`}
                                className="inline-flex items-center gap-0.5 rounded-full border border-line px-2 py-0.5 text-[11px] text-muted transition-colors hover:text-ink"
                              >
                                <IconChevronLeft size={12} aria-hidden /> {STATUS[left].label}
                              </button>
                            )}
                            {right && (
                              <button
                                type="button"
                                onClick={() => setStatus(a.id, right)}
                                aria-label={`Move ${displayId(project, a.id)} ${a.title} to ${STATUS[right].label}`}
                                className="ml-auto inline-flex items-center gap-0.5 rounded-full border border-line px-2 py-0.5 text-[11px] text-muted transition-colors hover:text-ink"
                              >
                                {STATUS[right].label} <IconChevronRight size={12} aria-hidden />
                              </button>
                            )}
                          </p>
                        )}
                      </div>
                    </li>
                  );
                })}
                {cards.length === 0 && <li className="px-1 pb-1 text-sm text-faint">Nothing here.</li>}
              </ul>
            </section>
          );
        })}
      </div>
    </>
  );
}

function Chip({
  active,
  disabled,
  onClick,
  children,
}: {
  active: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 transition-colors disabled:cursor-not-allowed disabled:text-faint ${
        active ? "bg-ink text-canvas" : "text-muted enabled:hover:bg-surface enabled:hover:text-ink"
      }`}
    >
      {children}
    </button>
  );
}
