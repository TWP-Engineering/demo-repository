"use client";

import { useMemo, useState } from "react";
import { ClipboardList } from "lucide-react";
import type { InferSelectModel } from "drizzle-orm";
import type {
  vehicleChecklists,
  vehicleChecklistItems,
  toolkitChecklists,
  toolkitChecklistItems,
} from "@/db/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { groupChecklistAnswers } from "@/lib/vehicle-checklist-items";
import { formatDisplayDate } from "@/lib/utils";
import { TOOLKIT_CHECKLIST_SECTIONS } from "@/lib/toolkit-checklist-items";
import { VehicleChecklistDialog } from "@/components/vehicle-checklist-dialog";
import { ToolkitChecklistDialog } from "@/components/toolkit-checklist-dialog";
import type { VehicleOption } from "@/components/vehicle-checklist-form";

type ChecklistRow = InferSelectModel<typeof vehicleChecklists>;
type ChecklistItemRow = InferSelectModel<typeof vehicleChecklistItems>;
export type ChecklistWithItems = ChecklistRow & { items: ChecklistItemRow[] };

type ToolkitChecklistRow = InferSelectModel<typeof toolkitChecklists>;
type ToolkitChecklistItemRow = InferSelectModel<typeof toolkitChecklistItems>;
export type ToolkitChecklistWithItems = ToolkitChecklistRow & {
  items: ToolkitChecklistItemRow[];
};

type HistoryEntry =
  | { kind: "vehicle"; date: string; id: number; checklist: ChecklistWithItems }
  | { kind: "toolkit"; date: string; id: number; checklist: ToolkitChecklistWithItems };

function AnswerGroups({
  groups,
}: {
  groups: ReturnType<typeof groupChecklistAnswers>;
}) {
  return (
    <>
      {groups.map((group) => (
        <div key={group.sectionLabel} className="space-y-1.5">
          <div className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
            {group.sectionLabel}
          </div>
          {group.entries.map((entry) => (
            <div key={entry.itemKey} className="flex items-start gap-2">
              <span className={entry.checked ? "text-emerald-500" : "text-red-500"}>
                {entry.checked ? "✓" : "✗"}
              </span>
              <div className="flex-1">
                <div>{entry.label}</div>
                {entry.comment && (
                  <div className="text-muted-foreground text-xs">{entry.comment}</div>
                )}
                {entry.photoKey && (
                  <a
                    href={`/api/checklist-photos/${entry.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary text-xs underline-offset-4 hover:underline"
                  >
                    View Photo
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      ))}
    </>
  );
}

function VehicleChecklistEntry({
  checklist,
  trailerRegistration,
}: {
  checklist: ChecklistWithItems;
  trailerRegistration: string | null;
}) {
  const [expanded, setExpanded] = useState(false);
  const groups = useMemo(
    () => groupChecklistAnswers(checklist.items, checklist.checklistType),
    [checklist.items, checklist.checklistType]
  );

  return (
    <div className="border-b py-3 last:border-0">
      <button
        type="button"
        className="flex w-full cursor-pointer items-center justify-between gap-3 text-left"
        onClick={() => setExpanded((v) => !v)}
      >
        <div>
          <div className="text-sm font-medium">
            {formatDisplayDate(checklist.checklistDate)} — Vehicle Checklist ({checklist.checklistType})
          </div>
          <div className="text-muted-foreground text-xs">
            {checklist.driverName}
            {checklist.tripName ? ` · ${checklist.tripName}` : ""}
            {" · "}
            {checklist.mileage.toLocaleString()} km
          </div>
        </div>
        <span className="text-muted-foreground shrink-0 text-xs">
          {expanded ? "Hide" : "View"}
        </span>
      </button>

      {expanded && (
        <div className="mt-3 space-y-3 text-sm">
          {checklist.currentLocation && (
            <p>
              <span className="text-muted-foreground">Location:</span>{" "}
              {checklist.currentLocation}
            </p>
          )}
          {checklist.towingTrailer && (
            <p>
              <span className="text-muted-foreground">Towing trailer:</span>{" "}
              {trailerRegistration ?? "Yes"}
            </p>
          )}
          <AnswerGroups groups={groups} />
          {checklist.damagesNotes && (
            <div>
              <div className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
                Damages/Defects
              </div>
              <p>{checklist.damagesNotes}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function ToolkitChecklistEntry({ checklist }: { checklist: ToolkitChecklistWithItems }) {
  const [expanded, setExpanded] = useState(false);
  const groups = useMemo(
    () => groupChecklistAnswers(checklist.items, "", TOOLKIT_CHECKLIST_SECTIONS),
    [checklist.items]
  );

  return (
    <div className="border-b py-3 last:border-0">
      <button
        type="button"
        className="flex w-full cursor-pointer items-center justify-between gap-3 text-left"
        onClick={() => setExpanded((v) => !v)}
      >
        <div>
          <div className="text-sm font-medium">
            {formatDisplayDate(checklist.checklistDate)} — Toolkit Checklist
          </div>
          <div className="text-muted-foreground text-xs">{checklist.driverName}</div>
        </div>
        <span className="text-muted-foreground shrink-0 text-xs">
          {expanded ? "Hide" : "View"}
        </span>
      </button>

      {expanded && (
        <div className="mt-3 space-y-3 text-sm">
          <AnswerGroups groups={groups} />
          {checklist.notes && (
            <div>
              <div className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
                Notes
              </div>
              <p>{checklist.notes}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function ChecklistHistoryDialog({
  vehicleId,
  registrationNumber,
  checklists,
  toolkitChecklists: toolkitChecklistEntries,
  vehicleRegById,
  trailers,
}: {
  vehicleId: number;
  registrationNumber: string;
  checklists: ChecklistWithItems[];
  toolkitChecklists: ToolkitChecklistWithItems[];
  vehicleRegById: Map<number, string>;
  trailers: VehicleOption[];
}) {
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const merged: HistoryEntry[] = useMemo(() => {
    const vehicleEntries: HistoryEntry[] = checklists.map((c) => ({
      kind: "vehicle",
      date: c.checklistDate,
      id: c.id,
      checklist: c,
    }));
    const toolkitEntries: HistoryEntry[] = toolkitChecklistEntries.map((c) => ({
      kind: "toolkit",
      date: c.checklistDate,
      id: c.id,
      checklist: c,
    }));
    return [...vehicleEntries, ...toolkitEntries].sort((a, b) => {
      if (a.date !== b.date) return a.date < b.date ? 1 : -1;
      return b.id - a.id;
    });
  }, [checklists, toolkitChecklistEntries]);

  const filtered = merged.filter((entry) => {
    if (dateFrom && entry.date < dateFrom) return false;
    if (dateTo && entry.date > dateTo) return false;
    return true;
  });

  return (
    <Dialog>
      <DialogTrigger asChild>
        <button className="text-muted-foreground flex cursor-pointer items-center gap-1.5 underline-offset-4 hover:underline">
          <ClipboardList className="size-4" />({merged.length})
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{registrationNumber} - Checklist History</DialogTitle>
        </DialogHeader>
        <div className="flex items-end gap-2">
          <div className="flex-1 space-y-1">
            <label className="text-muted-foreground text-xs">From</label>
            <Input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
            />
          </div>
          <div className="flex-1 space-y-1">
            <label className="text-muted-foreground text-xs">To</label>
            <Input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
            />
          </div>
          {(dateFrom || dateTo) && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setDateFrom("");
                setDateTo("");
              }}
            >
              Clear
            </Button>
          )}
        </div>
        <div className="flex gap-2">
          <VehicleChecklistDialog
            vehicleId={vehicleId}
            registrationNumber={registrationNumber}
            trailers={trailers}
          />
          <ToolkitChecklistDialog
            vehicleId={vehicleId}
            registrationNumber={registrationNumber}
          />
        </div>
        <div>
          {filtered.length === 0 ? (
            <p className="text-muted-foreground py-4 text-center text-xs">
              {merged.length === 0
                ? "No checklists submitted yet."
                : "No checklists in this date range."}
            </p>
          ) : (
            filtered.map((entry) =>
              entry.kind === "vehicle" ? (
                <VehicleChecklistEntry
                  key={`vehicle-${entry.id}`}
                  checklist={entry.checklist}
                  trailerRegistration={
                    entry.checklist.trailerId
                      ? (vehicleRegById.get(entry.checklist.trailerId) ?? null)
                      : null
                  }
                />
              ) : (
                <ToolkitChecklistEntry
                  key={`toolkit-${entry.id}`}
                  checklist={entry.checklist}
                />
              )
            )
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
