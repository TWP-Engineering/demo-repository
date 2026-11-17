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
import { COUNTRY_OPTIONS } from "@/lib/countries";
import { selectClassName } from "@/components/vehicle-checklist-form";
import { updateVehicleLocation } from "@/app/(protected)/dashboard/actions";

// Same country list + "Other" free text as the driver checklist, so manually
// entered locations stay consistent with driver-submitted ones.
function initialSelection(location: string | null) {
  if (!location) return { country: "", otherCountry: "" };
  const isListed = (COUNTRY_OPTIONS as readonly string[]).includes(location) && location !== "Other";
  return isListed
    ? { country: location, otherCountry: "" }
    : { country: "Other", otherCountry: location };
}

export function LocationDialog({
  vehicleId,
  registrationNumber,
  location,
}: {
  vehicleId: number;
  registrationNumber: string;
  location: string | null;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [country, setCountry] = useState("");
  const [otherCountry, setOtherCountry] = useState("");
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (nextOpen) {
      const initial = initialSelection(location);
      setCountry(initial.country);
      setOtherCountry(initial.otherCountry);
      setError(null);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const resolvedLocation = country === "Other" ? otherCountry.trim() : country;
    if (!resolvedLocation) {
      setError(country === "Other" ? "Enter the country name." : "Select a country.");
      return;
    }

    startTransition(async () => {
      try {
        await updateVehicleLocation(vehicleId, resolvedLocation);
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
          {location ?? "—"}
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{registrationNumber} - Location</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-1">
            <label className="text-muted-foreground text-xs">Current Location</label>
            <select
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className={selectClassName}
            >
              <option value="" disabled>
                Select a country
              </option>
              {COUNTRY_OPTIONS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            {country === "Other" && (
              <Input
                value={otherCountry}
                onChange={(e) => setOtherCountry(e.target.value)}
                placeholder="Country name"
                className="mt-2"
              />
            )}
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
