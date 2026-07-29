"use client";

import { useMemo, useState } from "react";
import { ClipboardList } from "lucide-react";
import type { InferSelectModel } from "drizzle-orm";
import type { vehicleChecklists, vehicleChecklistItems } from "@/db/schema";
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

type ChecklistRow = InferSelectModel<typeof vehicleChecklists>;
type ChecklistItemRow = InferSelectModel<typeof vehicleChecklistItems>;
export type ChecklistWithItems = ChecklistRow & { items: ChecklistItemRow[] };

function ChecklistEntry({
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
            {checklist.checklistDate} — {checklist.checklistType}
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
          {groups.map((group) => (
            <div key={group.sectionLabel} className="space-y-1.5">
              <div className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
                {group.sectionLabel}
              </div>
              {group.entries.map((entry) => (
                <div key={entry.itemKey} className="flex items-start gap-2">
                  <span
                    className={entry.checked ? "text-emerald-500" : "text-red-500"}
                  >
                    {entry.checked ? "✓" : "✗"}
                  </span>
                  <div className="flex-1">
                    <div>{entry.label}</div>
                    {entry.comment && (
                      <div className="text-muted-foreground text-xs">
                        {entry.comment}
                      </div>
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

export function ChecklistHistoryDialog({
  registrationNumber,
  checklists,
  vehicleRegById,
}: {
  registrationNumber: string;
  checklists: ChecklistWithItems[];
  vehicleRegById: Map<number, string>;
}) {
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const filtered = checklists.filter((c) => {
    if (dateFrom && c.checklistDate < dateFrom) return false;
    if (dateTo && c.checklistDate > dateTo) return false;
    return true;
  });

  return (
    <Dialog>
      <DialogTrigger asChild>
        <button className="text-muted-foreground flex cursor-pointer items-center gap-1.5 underline-offset-4 hover:underline">
          <ClipboardList className="size-4" />({checklists.length})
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
        <div>
          {filtered.length === 0 ? (
            <p className="text-muted-foreground py-4 text-center text-xs">
              {checklists.length === 0
                ? "No checklists submitted yet."
                : "No checklists in this date range."}
            </p>
          ) : (
            filtered.map((c) => (
              <ChecklistEntry
                key={c.id}
                checklist={c}
                trailerRegistration={
                  c.trailerId ? (vehicleRegById.get(c.trailerId) ?? null) : null
                }
              />
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
