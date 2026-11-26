"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { TriangleAlert, ChevronDown, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { formatDisplayDate } from "@/lib/utils";
import { removeEventPersonnel } from "@/app/(protected)/expeditions/actions";
import type { DoubleBooking } from "@/lib/expedition-conflicts";

export function DoubleBookingBanner({ conflicts, isAdmin }: { conflicts: DoubleBooking[]; isAdmin: boolean }) {
  if (conflicts.length === 0) return null;

  return (
    <Card className="border-destructive/40 bg-destructive/10 p-3">
      <details className="group">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-medium">
          <span className="flex items-center gap-2">
            <TriangleAlert className="text-destructive size-4" />
            {conflicts.length} double-booking{conflicts.length === 1 ? "" : "s"} detected
          </span>
          <ChevronDown className="size-4 transition-transform group-open:rotate-180" />
        </summary>
        <ul className="mt-2 space-y-1 text-xs">
          {conflicts.map((c, i) => (
            <li key={i} className="flex flex-wrap items-center gap-2">
              <span>
                <span className="font-medium">{c.personName}</span> is on both{" "}
                <span className="font-medium">{c.eventA.title}</span> ({formatDisplayDate(c.eventA.startDate)} –{" "}
                {formatDisplayDate(c.eventA.endDate)}) and <span className="font-medium">{c.eventB.title}</span> (
                {formatDisplayDate(c.eventB.startDate)} – {formatDisplayDate(c.eventB.endDate)})
              </span>
              {isAdmin && (
                <span className="flex items-center gap-1">
                  <RemoveButton eventId={c.eventA.id} role={c.eventA.role} label={`Remove from ${c.eventA.title}`} />
                  <RemoveButton eventId={c.eventB.id} role={c.eventB.role} label={`Remove from ${c.eventB.title}`} />
                </span>
              )}
            </li>
          ))}
        </ul>
      </details>
    </Card>
  );
}

function RemoveButton({ eventId, role, label }: { eventId: number; role: string; label: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleConfirm() {
    setError(null);
    const formData = new FormData();
    formData.set("eventId", String(eventId));
    formData.set("role", role);

    startTransition(async () => {
      try {
        await removeEventPersonnel(formData);
        setConfirming(false);
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong.");
      }
    });
  }

  return (
    <AlertDialog open={confirming} onOpenChange={(next) => { setConfirming(next); if (next) setError(null); }}>
      <AlertDialogTrigger asChild>
        <Button variant="outline" size="sm" className="h-6 px-2 text-xs" title={label}>
          <X className="size-3" /> {label}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{label}?</AlertDialogTitle>
          <AlertDialogDescription>
            This removes them from this trip&apos;s roster only - it doesn&apos;t touch the other, overlapping trip.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error && <p className="text-destructive text-sm">{error}</p>}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            disabled={isPending}
            onClick={handleConfirm}
            className="bg-destructive text-white hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:bg-destructive/60 dark:focus-visible:ring-destructive/40"
          >
            {isPending ? "Removing…" : "Confirm"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
