"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { updateVehicleDriver, updateVehicleLocation } from "@/app/(protected)/dashboard/actions";

// Click-to-edit free-text cell for the fleet tables (Location, Latest Driver).
// Free text on purpose: staff can be more specific than the driver checklist's
// options (e.g. a town name instead of a country).
function EditTextDialog({
  title,
  label,
  placeholder,
  value,
  emptyError,
  onSave,
}: {
  title: string;
  label: string;
  placeholder: string;
  value: string | null;
  emptyError: string;
  onSave: (value: string) => Promise<void>;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (nextOpen) {
      setDraft(value ?? "");
      setError(null);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const trimmed = draft.trim();
    if (!trimmed) {
      setError(emptyError);
      return;
    }

    startTransition(async () => {
      try {
        await onSave(trimmed);
        router.refresh();
        setOpen(false);
      } catch {
        setError("Update failed.");
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <button
          type="button"
          className="rounded-md px-1 py-0.5 text-left underline-offset-4 hover:bg-accent hover:underline"
        >
          {value ?? "—"}
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-1">
            <label className="text-muted-foreground text-xs">{label}</label>
            <Input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={placeholder}
              autoFocus
            />
          </div>
          {error && <p className="text-destructive text-sm">{error}</p>}
          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending ? "Saving..." : "Save"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

type FleetAssetCell = { vehicleId: number; registrationNumber: string; value: string | null };

export function LocationDialog({ vehicleId, registrationNumber, value }: FleetAssetCell) {
  return (
    <EditTextDialog
      title={`${registrationNumber} - Location`}
      label="Current Location"
      placeholder="e.g. Maun, Botswana"
      value={value}
      emptyError="Enter a location."
      onSave={(location) => updateVehicleLocation(vehicleId, location)}
    />
  );
}

export function DriverDialog({ vehicleId, registrationNumber, value }: FleetAssetCell) {
  return (
    <EditTextDialog
      title={`${registrationNumber} - Latest Driver`}
      label="Driver Name"
      placeholder="Driver's name"
      value={value}
      emptyError="Enter a driver name."
      onSave={(driverName) => updateVehicleDriver(vehicleId, driverName)}
    />
  );
}
