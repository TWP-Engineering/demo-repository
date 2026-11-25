"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ClipboardList } from "lucide-react";
import type { InferSelectModel } from "drizzle-orm";
import type {
  vehicleChecklists,
  vehicleChecklistItems,
  vehicleChecklistPhotos,
  toolkitChecklists,
  toolkitChecklistItems,
  toolkitChecklistPhotos,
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
import { deleteChecklists } from "@/app/(protected)/dashboard/actions";
import { EditChecklistDetails } from "@/components/edit-checklist-details";

type ChecklistRow = InferSelectModel<typeof vehicleChecklists>;
type ChecklistItemRow = InferSelectModel<typeof vehicleChecklistItems>;
type ChecklistPhotoRow = InferSelectModel<typeof vehicleChecklistPhotos>;
export type ChecklistWithItems = ChecklistRow & {
  items: ChecklistItemRow[];
  photos: ChecklistPhotoRow[];
};

type ToolkitChecklistRow = InferSelectModel<typeof toolkitChecklists>;
type ToolkitChecklistItemRow = InferSelectModel<typeof toolkitChecklistItems>;
type ToolkitChecklistPhotoRow = InferSelectModel<typeof toolkitChecklistPhotos>;
export type ToolkitChecklistWithItems = ToolkitChecklistRow & {
  items: ToolkitChecklistItemRow[];
  photos: ToolkitChecklistPhotoRow[];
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

function PhotoLinks({
  photos,
  hrefPrefix,
}: {
  photos: { id: number; fileName: string }[];
  hrefPrefix: string;
}) {
  if (photos.length === 0) return null;
  return (
    <div>
      <div className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
        Photos
      </div>
      <div className="flex flex-wrap gap-3">
        {photos.map((photo) => (
          <a
            key={photo.id}
            href={`${hrefPrefix}/${photo.id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary text-xs underline-offset-4 hover:underline"
          >
            {photo.fileName}
          </a>
        ))}
      </div>
    </div>
  );
}

function VehicleChecklistEntry({
  checklist,
  trailerRegistration,
  tripSuggestions,
  selected,
  onToggleSelect,
}: {
  checklist: ChecklistWithItems;
  trailerRegistration: string | null;
  tripSuggestions: string[];
  selected: boolean;
  onToggleSelect: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const groups = useMemo(
    () => groupChecklistAnswers(checklist.items, checklist.checklistType),
    [checklist.items, checklist.checklistType]
  );

  return (
    <div className="border-b py-3 last:border-0">
      <div className="flex items-center gap-3">
        <input
          type="checkbox"
          className="size-4 shrink-0"
          checked={selected}
          onChange={onToggleSelect}
        />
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
      </div>

      {expanded && (
        <div className="mt-3 space-y-3 text-sm">
          <EditChecklistDetails
            checklistId={checklist.id}
            checklistType={checklist.checklistType}
            tripName={checklist.tripName}
            tripSuggestions={tripSuggestions}
          />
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
          <PhotoLinks photos={checklist.photos} hrefPrefix="/api/vehicle-checklist-photos" />
        </div>
      )}
    </div>
  );
}

function ToolkitChecklistEntry({
  checklist,
  selected,
  onToggleSelect,
}: {
  checklist: ToolkitChecklistWithItems;
  selected: boolean;
  onToggleSelect: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const groups = useMemo(
    () => groupChecklistAnswers(checklist.items, "", TOOLKIT_CHECKLIST_SECTIONS),
    [checklist.items]
  );

  return (
    <div className="border-b py-3 last:border-0">
      <div className="flex items-center gap-3">
        <input
          type="checkbox"
          className="size-4 shrink-0"
          checked={selected}
          onChange={onToggleSelect}
        />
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
      </div>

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
          <PhotoLinks photos={checklist.photos} hrefPrefix="/api/toolkit-checklist-photos" />
        </div>
      )}
    </div>
  );
}

function entryKey(entry: HistoryEntry): string {
  return `${entry.kind}:${entry.id}`;
}

function DeleteSelectedChecklistsButton({
  vehicleId,
  selectedEntries,
  onDeleted,
}: {
  vehicleId: number;
  selectedEntries: { kind: "vehicle" | "toolkit"; id: number }[];
  onDeleted: () => void;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleConfirm() {
    setError(null);
    startTransition(async () => {
      try {
        await deleteChecklists(vehicleId, selectedEntries);
        setOpen(false);
        onDeleted();
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Delete failed.");
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="destructive" size="sm">
          Delete Selected ({selectedEntries.length})
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            Delete {selectedEntries.length} checklist
            {selectedEntries.length === 1 ? "" : "s"}?
          </DialogTitle>
        </DialogHeader>
        <p className="text-muted-foreground text-sm">
          This permanently deletes the selected checklist
          {selectedEntries.length === 1 ? "" : "s"}, including any answers and
          photos. This cannot be undone.
        </p>
        {error && <p className="text-destructive text-sm">{error}</p>}
        <div className="flex gap-2">
          <Button variant="outline" className="flex-1" onClick={() => setOpen(false)}>
            No
          </Button>
          <Button
            variant="destructive"
            className="flex-1"
            onClick={handleConfirm}
            disabled={isPending}
          >
            {isPending ? "Deleting..." : "Yes"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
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
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);

  function toggleSelected(key: string) {
    setSelectedKeys((prev) =>
      prev.includes(key) ? prev.filter((v) => v !== key) : [...prev, key]
    );
  }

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

  // This vehicle's trip names, offered when correcting a checklist's trip.
  const tripSuggestions = [
    ...new Set(checklists.map((c) => c.tripName?.trim()).filter((name): name is string => !!name)),
  ];

  const filtered = merged.filter((entry) => {
    if (dateFrom && entry.date < dateFrom) return false;
    if (dateTo && entry.date > dateTo) return false;
    return true;
  });

  const selectedEntries = merged
    .filter((entry) => selectedKeys.includes(entryKey(entry)))
    .map((entry) => ({ kind: entry.kind, id: entry.id }));

  return (
    <Dialog onOpenChange={(nextOpen) => { if (!nextOpen) setSelectedKeys([]); }}>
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
        {selectedEntries.length > 0 && (
          <DeleteSelectedChecklistsButton
            vehicleId={vehicleId}
            selectedEntries={selectedEntries}
            onDeleted={() => setSelectedKeys([])}
          />
        )}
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
                  tripSuggestions={tripSuggestions}
                  selected={selectedKeys.includes(entryKey(entry))}
                  onToggleSelect={() => toggleSelected(entryKey(entry))}
                />
              ) : (
                <ToolkitChecklistEntry
                  key={`toolkit-${entry.id}`}
                  checklist={entry.checklist}
                  selected={selectedKeys.includes(entryKey(entry))}
                  onToggleSelect={() => toggleSelected(entryKey(entry))}
                />
              )
            )
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
