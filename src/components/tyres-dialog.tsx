"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn, formatDisplayDate } from "@/lib/utils";
import { selectClassName } from "@/components/vehicle-checklist-form";
import {
  TYRE_LOCATION_OPTIONS,
  TYRE_CONDITION_OPTIONS,
  TYRE_TYPE_OPTIONS,
  TYRE_BRAND_OPTIONS,
} from "@/lib/tyres";
import { updateTyres } from "@/app/(protected)/dashboard/actions";

function initialSelection(value: string | null, options: readonly string[]) {
  return value && options.includes(value) ? value : "";
}

function ButtonSelect({
  options,
  value,
  onChange,
}: {
  options: readonly string[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => (
        <button
          key={option}
          type="button"
          onClick={() => onChange(option)}
          className={cn(
            "rounded-md border px-3 py-1.5 text-sm transition-colors",
            value === option
              ? "border-primary bg-primary text-primary-foreground"
              : "border-input bg-transparent hover:bg-accent"
          )}
        >
          {option}
        </button>
      ))}
    </div>
  );
}

function tyreTooltip({
  condition,
  type,
  brand,
  date,
}: {
  condition: string | null;
  type: string | null;
  brand: string | null;
  date: string | null;
}) {
  if (!condition || !type || !brand || !date) return undefined;
  return `Condition: ${condition}\nType: ${type}\nBrand: ${brand}\nDate fitted: ${formatDisplayDate(date)}`;
}

export function TyresDialog({
  vehicleId,
  registrationNumber,
  frontTyreCondition,
  frontTyreType,
  frontTyreBrand,
  frontTyresChangedDate,
  rearTyreCondition,
  rearTyreType,
  rearTyreBrand,
  rearTyresChangedDate,
  legacyNote,
}: {
  vehicleId: number;
  registrationNumber: string;
  frontTyreCondition: string | null;
  frontTyreType: string | null;
  frontTyreBrand: string | null;
  frontTyresChangedDate: string | null;
  rearTyreCondition: string | null;
  rearTyreType: string | null;
  rearTyreBrand: string | null;
  rearTyresChangedDate: string | null;
  legacyNote: string | null;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [location, setLocation] = useState("");
  const [condition, setCondition] = useState("");
  const [type, setType] = useState("");
  const [brand, setBrand] = useState("");
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function openDialog(defaultLocation: string) {
    setLocation(defaultLocation);
    setCondition(initialSelection(frontTyreCondition ?? rearTyreCondition, TYRE_CONDITION_OPTIONS));
    setType(initialSelection(frontTyreType ?? rearTyreType, TYRE_TYPE_OPTIONS));
    setBrand(initialSelection(frontTyreBrand ?? rearTyreBrand, TYRE_BRAND_OPTIONS));
    setError(null);
    setOpen(true);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!location) {
      setError("Select the tyre location.");
      return;
    }
    if (!condition) {
      setError("Select the tyre condition.");
      return;
    }
    if (!type) {
      setError("Select the tyre type.");
      return;
    }
    if (!brand) {
      setError("Select the tyre brand.");
      return;
    }

    const formData = new FormData();
    formData.set("vehicleId", String(vehicleId));
    formData.set("tyreLocation", location);
    formData.set("tyreCondition", condition);
    formData.set("tyreType", type);
    formData.set("tyreBrand", brand);

    startTransition(async () => {
      try {
        await updateTyres(formData);
        router.refresh();
        setOpen(false);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Update failed.");
      }
    });
  }

  const frontDisplay = frontTyresChangedDate
    ? formatDisplayDate(frontTyresChangedDate)
    : (legacyNote ?? "—");
  const rearDisplay = rearTyresChangedDate
    ? formatDisplayDate(rearTyresChangedDate)
    : (legacyNote ?? "—");

  const frontTooltip = tyreTooltip({
    condition: frontTyreCondition,
    type: frontTyreType,
    brand: frontTyreBrand,
    date: frontTyresChangedDate,
  });
  const rearTooltip = tyreTooltip({
    condition: rearTyreCondition,
    type: rearTyreType,
    brand: rearTyreBrand,
    date: rearTyresChangedDate,
  });

  return (
    <>
      <div className="flex divide-x">
        <button
          type="button"
          className="flex-1 cursor-pointer truncate px-1 text-left underline-offset-4 hover:underline"
          title={frontTooltip}
          onClick={() => openDialog("Front")}
        >
          {frontDisplay}
        </button>
        <button
          type="button"
          className="flex-1 cursor-pointer truncate px-1 text-left underline-offset-4 hover:underline"
          title={rearTooltip}
          onClick={() => openDialog("Rear")}
        >
          {rearDisplay}
        </button>
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{registrationNumber} - New Tyres</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="space-y-1">
              <label className="text-muted-foreground text-xs">Tyre Location</label>
              <ButtonSelect
                options={TYRE_LOCATION_OPTIONS}
                value={location}
                onChange={setLocation}
              />
            </div>
            <div className="space-y-1">
              <label className="text-muted-foreground text-xs">Tyre Condition</label>
              <ButtonSelect
                options={TYRE_CONDITION_OPTIONS}
                value={condition}
                onChange={setCondition}
              />
            </div>
            <div className="space-y-1">
              <label className="text-muted-foreground text-xs">Tyre Type</label>
              <ButtonSelect options={TYRE_TYPE_OPTIONS} value={type} onChange={setType} />
            </div>
            <div className="space-y-1">
              <label className="text-muted-foreground text-xs">Brand</label>
              <select
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className={selectClassName}
              >
                <option value="" disabled>
                  Select brand
                </option>
                {TYRE_BRAND_OPTIONS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
            {error && <p className="text-destructive text-sm">{error}</p>}
            <Button type="submit" className="w-full" disabled={isPending}>
              {isPending ? "Saving..." : "Log Tyres"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
