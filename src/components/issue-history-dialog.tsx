"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatDisplayDate } from "@/lib/utils";
import { resolveVehicleIssues } from "@/app/(protected)/dashboard/actions";

export type VehicleIssueEntry = {
  id: number;
  driverName: string;
  mileage: number | null;
  description: string;
  reportedAt: Date;
  photos: { id: number; fileName: string }[];
};

function issueDate(reportedAt: Date): string {
  return formatDisplayDate(reportedAt.toISOString().slice(0, 10));
}

function MarkResolvedButton({
  vehicleId,
  selectedIds,
  onResolved,
}: {
  vehicleId: number;
  selectedIds: number[];
  onResolved: () => void;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleClick() {
    setError(null);
    startTransition(async () => {
      try {
        await resolveVehicleIssues(vehicleId, selectedIds);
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
        {isPending ? "Marking as Resolved..." : `Mark as Resolved (${selectedIds.length})`}
      </Button>
      {error && <p className="text-destructive text-xs">{error}</p>}
    </div>
  );
}

export function IssueHistoryDialog({
  vehicleId,
  registrationNumber,
  issues,
}: {
  vehicleId: number;
  registrationNumber: string;
  issues: VehicleIssueEntry[];
}) {
  const [open, setOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  function toggleSelected(id: number) {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((v) => v !== id) : [...prev, id]));
  }

  if (issues.length === 0) {
    return <span className="text-muted-foreground">No issues</span>;
  }

  const latest = issues[0];

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (!nextOpen) setSelectedIds([]);
      }}
    >
      <DialogTrigger asChild>
        <button
          type="button"
          title={latest.description}
          className="block max-w-[200px] truncate rounded-md !bg-[#f2a2a0] px-2 py-1 text-left text-xs font-medium !text-[#00271f] transition-colors hover:!bg-[#eb8f8c]"
        >
          {latest.description}
        </button>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{registrationNumber} - Reported Issues</DialogTitle>
        </DialogHeader>
        {selectedIds.length > 0 && (
          <MarkResolvedButton
            vehicleId={vehicleId}
            selectedIds={selectedIds}
            onResolved={() => setSelectedIds([])}
          />
        )}
        <div className="space-y-3">
          {issues.map((issue) => (
            <div key={issue.id} className="flex items-start gap-3 rounded-md border p-3 text-sm">
              <input
                type="checkbox"
                className="mt-0.5 size-4 shrink-0"
                checked={selectedIds.includes(issue.id)}
                onChange={() => toggleSelected(issue.id)}
              />
              <div className="flex-1 space-y-1">
                <div className="text-muted-foreground flex flex-wrap justify-between gap-2 text-xs">
                  <span>{issueDate(issue.reportedAt)}</span>
                  <span>{issue.driverName}</span>
                  {issue.mileage != null && <span>{issue.mileage.toLocaleString()} km</span>}
                </div>
                <p className="whitespace-pre-wrap">{issue.description}</p>
                {issue.photos.length > 0 && (
                  <div className="flex flex-wrap gap-3">
                    {issue.photos.map((photo) => (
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
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
