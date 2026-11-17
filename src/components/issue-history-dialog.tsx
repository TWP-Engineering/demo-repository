"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ReportIssueDialog } from "@/components/report-issue-dialog";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatDisplayDate } from "@/lib/utils";
import {
  resolveVehicleIssues,
  resolveChecklistItems,
  restoreVehicleIssues,
  restoreChecklistItems,
} from "@/app/(protected)/dashboard/actions";
import type { ChecklistFlagEntry } from "@/lib/checklist-flags";

export type VehicleIssueEntry = {
  id: number;
  driverName: string;
  mileage: number | null;
  description: string;
  severity: "Minor" | "Major";
  location: string | null;
  incidentAt: Date | null;
  isMotorVehicleAccident: boolean;
  reportedAt: Date;
  photos: { id: number; fileName: string }[];
};

type MergedEntry =
  | { kind: "issue"; date: Date; data: VehicleIssueEntry }
  | { kind: "checklist"; date: Date; data: ChecklistFlagEntry };

function shortDate(date: Date): string {
  return formatDisplayDate(date.toISOString().slice(0, 10));
}

function mergeAndSort(
  issues: VehicleIssueEntry[],
  checklistFlags: ChecklistFlagEntry[]
): MergedEntry[] {
  return [
    ...issues.map((issue) => ({ kind: "issue" as const, date: issue.reportedAt, data: issue })),
    ...checklistFlags.map((flag) => ({ kind: "checklist" as const, date: flag.date, data: flag })),
  ].sort((a, b) => b.date.getTime() - a.date.getTime());
}

function EntryContent({ entry }: { entry: MergedEntry }) {
  if (entry.kind === "issue") {
    return (
      <div className="flex-1 space-y-1">
        <div className="text-muted-foreground flex flex-wrap justify-between gap-2 text-xs">
          <span>{shortDate(entry.data.reportedAt)}</span>
          <span>{entry.data.driverName}</span>
          {entry.data.mileage != null && (
            <span>{entry.data.mileage.toLocaleString()} km</span>
          )}
        </div>
        {entry.data.severity === "Major" && (
          <div className="space-y-0.5 rounded-md bg-[#f2a2a0]/30 p-2 text-xs">
            <p className="font-semibold text-[#7a2a27]">MAJOR ISSUE</p>
            <p>
              <span className="font-medium">Location:</span>{" "}
              {entry.data.location ?? "—"}
            </p>
            <p>
              <span className="font-medium">Date and Time:</span>{" "}
              {entry.data.incidentAt
                ? entry.data.incidentAt.toLocaleString("en-US", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })
                : "—"}
            </p>
            <p>
              <span className="font-medium">Motor Vehicle Accident:</span>{" "}
              {entry.data.isMotorVehicleAccident ? "Yes" : "No"}
            </p>
          </div>
        )}
        <p className="whitespace-pre-wrap">{entry.data.description}</p>
        {entry.data.photos.length > 0 && (
          <div className="flex flex-wrap gap-3">
            {entry.data.photos.map((photo) => (
              <a
                key={photo.id}
                href={`/api/vehicle-issue-photos/${photo.id}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary text-xs underline-offset-4 hover:underline"
              >
                {photo.fileName}
              </a>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex-1 space-y-1">
      <div className="text-muted-foreground flex flex-wrap justify-between gap-2 text-xs">
        <span>{shortDate(entry.data.date)}</span>
        <span>{entry.data.driverName}</span>
        <span>{entry.data.mileage.toLocaleString()} km</span>
      </div>
      <span className="bg-muted mt-1 mb-1 inline-block rounded-md px-2 py-0.5 text-xs font-medium">
        Vehicle Checklist
      </span>
      <p className="font-medium">{entry.data.label}</p>
      {entry.data.comment && (
        <p className="text-muted-foreground italic">&ldquo;{entry.data.comment}&rdquo;</p>
      )}
    </div>
  );
}

function entryKey(entry: MergedEntry): string {
  return entry.kind === "issue" ? `issue-${entry.data.id}` : entry.data.id;
}

function MarkResolvedButton({
  vehicleId,
  selectedIssueIds,
  selectedChecklistItemIds,
  onResolved,
}: {
  vehicleId: number;
  selectedIssueIds: number[];
  selectedChecklistItemIds: number[];
  onResolved: () => void;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const total = selectedIssueIds.length + selectedChecklistItemIds.length;

  function handleClick() {
    setError(null);
    startTransition(async () => {
      try {
        await Promise.all([
          selectedIssueIds.length > 0
            ? resolveVehicleIssues(vehicleId, selectedIssueIds)
            : Promise.resolve(),
          selectedChecklistItemIds.length > 0
            ? resolveChecklistItems(selectedChecklistItemIds)
            : Promise.resolve(),
        ]);
        onResolved();
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to resolve.");
      }
    });
  }

  return (
    <div className="space-y-1">
      <Button size="sm" onClick={handleClick} disabled={isPending}>
        {isPending ? "Marking as Resolved..." : `Mark as Resolved (${total})`}
      </Button>
      {error && <p className="text-destructive text-xs">{error}</p>}
    </div>
  );
}

function RestoreButton({
  vehicleId,
  entry,
}: {
  vehicleId: number;
  entry: MergedEntry;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleClick() {
    setError(null);
    startTransition(async () => {
      try {
        if (entry.kind === "issue") {
          await restoreVehicleIssues(vehicleId, [entry.data.id]);
        } else {
          await restoreChecklistItems([entry.data.itemId]);
        }
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to restore.");
      }
    });
  }

  return (
    <div className="shrink-0 space-y-1">
      <Button variant="outline" size="sm" onClick={handleClick} disabled={isPending}>
        {isPending ? "Restoring..." : "Restore"}
      </Button>
      {error && <p className="text-destructive text-xs">{error}</p>}
    </div>
  );
}

function ResolvedIssuesDialog({
  vehicleId,
  registrationNumber,
  resolvedMerged,
}: {
  vehicleId: number;
  registrationNumber: string;
  resolvedMerged: MergedEntry[];
}) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="sm" className="w-full">
          View Issues History ({resolvedMerged.length})
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{registrationNumber} - Issues History</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          {resolvedMerged.length === 0 ? (
            <p className="text-muted-foreground py-4 text-center text-xs">
              No resolved issues yet.
            </p>
          ) : (
            resolvedMerged.map((entry) => (
              <div
                key={entryKey(entry)}
                className="flex items-start justify-between gap-3 rounded-md border p-3 text-sm"
              >
                <EntryContent entry={entry} />
                <RestoreButton vehicleId={vehicleId} entry={entry} />
              </div>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function IssueHistoryDialog({
  vehicleId,
  registrationNumber,
  callsign,
  assetType,
  issues,
  checklistFlags = [],
  resolvedIssues = [],
  resolvedChecklistFlags = [],
}: {
  vehicleId: number;
  registrationNumber: string;
  callsign: string | null;
  assetType: "Vehicle" | "Trailer";
  issues: VehicleIssueEntry[];
  checklistFlags?: ChecklistFlagEntry[];
  resolvedIssues?: VehicleIssueEntry[];
  resolvedChecklistFlags?: ChecklistFlagEntry[];
}) {
  const [open, setOpen] = useState(false);
  const [selectedIssueIds, setSelectedIssueIds] = useState<number[]>([]);
  const [selectedChecklistItemIds, setSelectedChecklistItemIds] = useState<number[]>([]);

  function toggleIssueSelected(id: number) {
    setSelectedIssueIds((prev) => (prev.includes(id) ? prev.filter((v) => v !== id) : [...prev, id]));
  }

  function toggleChecklistItemSelected(itemId: number) {
    setSelectedChecklistItemIds((prev) =>
      prev.includes(itemId) ? prev.filter((v) => v !== itemId) : [...prev, itemId]
    );
  }

  const merged = mergeAndSort(issues, checklistFlags);
  const resolvedMerged = mergeAndSort(resolvedIssues, resolvedChecklistFlags);

  const latest = merged[0];
  const latestLabel = latest
    ? latest.kind === "issue"
      ? latest.data.severity === "Major"
        ? `⚠ MAJOR — ${latest.data.description}`
        : latest.data.description
      : latest.data.label
    : undefined;

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (!nextOpen) {
          setSelectedIssueIds([]);
          setSelectedChecklistItemIds([]);
        }
      }}
    >
      <DialogTrigger asChild>
        {merged.length > 0 ? (
          <button
            type="button"
            title={`Latest: ${latestLabel}`}
            className="rounded-md !bg-[#f2a2a0] px-2 py-1 text-xs font-medium !text-[#00271f] transition-colors hover:!bg-[#eb8f8c]"
          >
            {merged.length}
          </button>
        ) : (
          <button
            type="button"
            className="rounded-md !bg-emerald-600 px-2 py-1 text-xs font-medium !text-white transition-colors hover:!bg-emerald-700"
          >
            0
          </button>
        )}
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{registrationNumber} - Reported Issues</DialogTitle>
        </DialogHeader>
        {(selectedIssueIds.length > 0 || selectedChecklistItemIds.length > 0) && (
          <MarkResolvedButton
            vehicleId={vehicleId}
            selectedIssueIds={selectedIssueIds}
            selectedChecklistItemIds={selectedChecklistItemIds}
            onResolved={() => {
              setSelectedIssueIds([]);
              setSelectedChecklistItemIds([]);
            }}
          />
        )}
        <div className="space-y-3">
          {merged.length === 0 ? (
            <p className="text-muted-foreground py-4 text-center text-xs">
              No unresolved issues.
            </p>
          ) : (
            merged.map((entry) => (
              <div
                key={entryKey(entry)}
                className="flex items-start gap-3 rounded-md border p-3 text-sm"
              >
                <input
                  type="checkbox"
                  className="mt-0.5 size-4 shrink-0"
                  checked={
                    entry.kind === "issue"
                      ? selectedIssueIds.includes(entry.data.id)
                      : selectedChecklistItemIds.includes(entry.data.itemId)
                  }
                  onChange={() =>
                    entry.kind === "issue"
                      ? toggleIssueSelected(entry.data.id)
                      : toggleChecklistItemSelected(entry.data.itemId)
                  }
                />
                <EntryContent entry={entry} />
              </div>
            ))
          )}
        </div>
        <ReportIssueDialog
          vehicle={{ id: vehicleId, registrationNumber, callsign, assetType }}
          trigger={
            <Button type="button" variant="outline" size="sm" className="w-full border-red-500">
              <AlertTriangle />
              Report Issue
            </Button>
          }
        />
        <ResolvedIssuesDialog
          vehicleId={vehicleId}
          registrationNumber={registrationNumber}
          resolvedMerged={resolvedMerged}
        />
      </DialogContent>
    </Dialog>
  );
}
