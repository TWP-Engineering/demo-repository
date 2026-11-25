"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { selectClassName } from "@/components/vehicle-checklist-form";
import { updateChecklistDetails } from "@/app/(protected)/dashboard/actions";

// Lets staff correct a submitted vehicle checklist's type and trip name (shown
// in the Checklist History dialog). The trip name suggests the vehicle's
// existing trip names, so a Post-Expedition can be matched to its Pre exactly.
export function EditChecklistDetails({
  checklistId,
  checklistType,
  tripName,
  tripSuggestions,
}: {
  checklistId: number;
  checklistType: string;
  tripName: string | null;
  tripSuggestions: string[];
}) {
  const router = useRouter();
  const [type, setType] = useState(checklistType);
  const [trip, setTrip] = useState(tripName ?? "");
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);
  const datalistId = `trip-suggestions-${checklistId}`;
  const changed = type !== checklistType || trip.trim() !== (tripName ?? "");

  function save() {
    setMessage(null);
    startTransition(async () => {
      try {
        await updateChecklistDetails(checklistId, { checklistType: type, tripName: trip });
        setMessage({ error: false, text: "Saved." });
        router.refresh();
      } catch (err) {
        setMessage({ error: true, text: err instanceof Error ? err.message : "Save failed." });
      }
    });
  }

  return (
    <div className="bg-muted/40 space-y-2 rounded-md border p-3">
      <div className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
        Edit details
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <select
          value={type}
          onChange={(e) => setType(e.target.value)}
          className={`${selectClassName} w-auto`}
          aria-label="Checklist type"
        >
          <option value="Pre-Expedition">Pre-Expedition</option>
          <option value="Post-Expedition">Post-Expedition</option>
        </select>
        <Input
          value={trip}
          onChange={(e) => setTrip(e.target.value)}
          list={datalistId}
          placeholder="Trip name"
          className="min-w-48 flex-1"
          aria-label="Trip name"
        />
        <datalist id={datalistId}>
          {tripSuggestions.map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>
        <Button size="sm" onClick={save} disabled={isPending || !changed || !trip.trim()}>
          {isPending ? "Saving..." : "Save"}
        </Button>
      </div>
      {message && (
        <p className={message.error ? "text-destructive text-xs" : "text-xs text-emerald-600"}>
          {message.text}
        </p>
      )}
    </div>
  );
}
