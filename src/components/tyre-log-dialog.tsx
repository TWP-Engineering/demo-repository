"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { selectClassName } from "@/components/vehicle-checklist-form";
import {
  TYRE_POSITION_LABELS,
  SPARE_TYRE_POSITION_LABELS,
  ALL_TYRE_POSITION_LABELS,
  TRAILER_TYRE_POSITION_LABELS,
  TYRE_SIZE_OPTIONS,
  TYRE_CONDITION_OPTIONS,
  TYRE_TYPE_OPTIONS,
  TYRE_BRAND_OPTIONS,
} from "@/lib/tyres";
import { submitFormThroughOutbox } from "@/lib/driver-app-outbox";
import { SavedOfflineNotice } from "@/components/outbox-status";
import { mileageRangeError } from "@/lib/mileage-validation";
import { fleetOptionLabel, type DriverFleetOption } from "@/components/driver-interface-menu";

type TyreSlotState = {
  mileage: string;
  size: string;
  isCustomSize: boolean;
  type: string;
  brand: string;
  condition: string;
};

function emptySlot(): TyreSlotState {
  return { mileage: "", size: "", isCustomSize: false, type: "", brand: "", condition: "" };
}

function emptySlots(positions: readonly string[]): Record<string, TyreSlotState> {
  return Object.fromEntries(positions.map((position) => [position, emptySlot()]));
}

function isValidMileage(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  const n = Number(trimmed);
  return Number.isInteger(n) && n >= 0;
}

function isSlotFilled(slot: TyreSlotState, requireMileage: boolean): boolean {
  return Boolean(
    (!requireMileage || isValidMileage(slot.mileage)) &&
      slot.size.trim() &&
      slot.type &&
      slot.brand &&
      slot.condition
  );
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

function QuadrantButton({
  position,
  filled,
  onClick,
  compact = false,
}: {
  position: string;
  filled: boolean;
  onClick: () => void;
  compact?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex flex-col items-center justify-center gap-1 rounded-lg border-2 text-center font-semibold transition-colors",
        compact ? "aspect-[2/1] p-2 text-sm" : "aspect-square p-3",
        filled
          ? "border-primary bg-primary text-primary-foreground"
          : "border-input bg-transparent hover:bg-accent"
      )}
    >
      <span>{position}</span>
      {filled && <span className="text-xs font-normal">Logged ✓</span>}
    </button>
  );
}

function TyreSlotFields({
  position,
  slot,
  onChange,
  onDuplicateToAll,
  requireMileage,
  duplicateLabel,
  showDuplicate,
}: {
  position: string;
  slot: TyreSlotState;
  onChange: (patch: Partial<TyreSlotState>) => void;
  onDuplicateToAll: () => void;
  requireMileage: boolean;
  duplicateLabel: string;
  showDuplicate: boolean;
}) {
  return (
    <div className="space-y-3">
      <div className="bg-muted rounded-md px-3 py-1.5 text-sm font-medium">{position}</div>
      {requireMileage && (
        <div className="space-y-1">
          <label className="text-muted-foreground text-xs">Mileage</label>
          <Input
            type="number"
            inputMode="numeric"
            value={slot.mileage}
            onChange={(e) => onChange({ mileage: e.target.value })}
            placeholder="Current mileage (km)"
          />
        </div>
      )}
      <div className="space-y-1">
        <label className="text-muted-foreground text-xs">Size</label>
        <select
          value={slot.isCustomSize ? "Other" : slot.size}
          onChange={(e) => {
            const value = e.target.value;
            if (value === "Other") {
              onChange({ isCustomSize: true, size: "" });
            } else {
              onChange({ isCustomSize: false, size: value });
            }
          }}
          className={selectClassName}
        >
          <option value="" disabled>
            Select size
          </option>
          {TYRE_SIZE_OPTIONS.map((size) => (
            <option key={size} value={size}>
              {size}
            </option>
          ))}
        </select>
        {slot.isCustomSize && (
          <Input
            value={slot.size}
            onChange={(e) => onChange({ size: e.target.value })}
            placeholder="Enter the tyre size"
            className="mt-1"
          />
        )}
      </div>
      <div className="space-y-1">
        <label className="text-muted-foreground text-xs">Type</label>
        <ButtonSelect
          options={TYRE_TYPE_OPTIONS}
          value={slot.type}
          onChange={(type) => onChange({ type })}
        />
      </div>
      <div className="space-y-1">
        <label className="text-muted-foreground text-xs">Brand</label>
        <select
          value={slot.brand}
          onChange={(e) => onChange({ brand: e.target.value })}
          className={selectClassName}
        >
          <option value="" disabled>
            Select brand
          </option>
          {TYRE_BRAND_OPTIONS.map((brand) => (
            <option key={brand} value={brand}>
              {brand}
            </option>
          ))}
        </select>
      </div>
      <div className="space-y-1">
        <label className="text-muted-foreground text-xs">Condition</label>
        <div className="flex flex-wrap items-center gap-2">
          <ButtonSelect
            options={TYRE_CONDITION_OPTIONS}
            value={slot.condition}
            onChange={(condition) => onChange({ condition })}
          />
          {showDuplicate && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!isSlotFilled(slot, requireMileage)}
              onClick={onDuplicateToAll}
            >
              {duplicateLabel}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

export function TyreLogDialog({
  fleet,
  lastMileageByVehicleId,
  trigger,
}: {
  fleet: DriverFleetOption[];
  lastMileageByVehicleId: Record<number, number>;
  trigger: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [vehicleId, setVehicleId] = useState("");
  const [driverName, setDriverName] = useState("");
  const [slots, setSlots] = useState<Record<string, TyreSlotState>>(() =>
    emptySlots(ALL_TYRE_POSITION_LABELS)
  );
  const [activePosition, setActivePosition] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<false | "sent" | "queued">(false);

  const isTrailer = fleet.find((v) => String(v.id) === vehicleId)?.assetType === "Trailer";
  const positions = isTrailer ? TRAILER_TYRE_POSITION_LABELS : ALL_TYRE_POSITION_LABELS;
  // The positions "duplicate to all" fills - fitted tyres only, never the spares.
  const duplicateTargets: readonly string[] = isTrailer ? TRAILER_TYRE_POSITION_LABELS : TYRE_POSITION_LABELS;
  const requireMileage = !isTrailer;
  const duplicateLabel = isTrailer ? "Use for both sides" : "Use for all 4 tyres";

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (nextOpen) {
      setVehicleId("");
      setDriverName("");
      setSlots(emptySlots(ALL_TYRE_POSITION_LABELS));
      setActivePosition(null);
      setError(null);
      setSuccess(false);
    }
  }

  function handleVehicleChange(newVehicleId: string) {
    setVehicleId(newVehicleId);
    const asset = fleet.find((v) => String(v.id) === newVehicleId);
    const nextPositions = asset?.assetType === "Trailer" ? TRAILER_TYRE_POSITION_LABELS : ALL_TYRE_POSITION_LABELS;
    setSlots(emptySlots(nextPositions));
    setActivePosition(null);
  }

  function updateSlot(position: string, patch: Partial<TyreSlotState>) {
    setSlots((prev) => ({ ...prev, [position]: { ...prev[position], ...patch } }));
  }

  function handleDuplicateToAll(position: string) {
    const source = slots[position];
    if (!isSlotFilled(source, requireMileage)) return;
    setSlots((prev) => ({
      ...prev,
      ...Object.fromEntries(duplicateTargets.map((p) => [p, { ...source }])),
    }));
    setActivePosition(null);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!vehicleId) {
      setError("Select a vehicle or trailer.");
      return;
    }
    if (!driverName.trim()) {
      setError("Enter your name.");
      return;
    }

    const filledPositions = positions.filter((position) => {
      const slot = slots[position];
      return slot.mileage.trim() || slot.size.trim() || slot.type || slot.brand || slot.condition;
    });

    if (filledPositions.length === 0) {
      setError("Log at least one tyre.");
      return;
    }

    for (const position of filledPositions) {
      if (!isSlotFilled(slots[position], requireMileage)) {
        setError(`Complete all fields for ${position}, or leave it fully blank.`);
        return;
      }
    }

    if (requireMileage) {
      const lastMileage = lastMileageByVehicleId[Number(vehicleId)] ?? 0;
      for (const position of filledPositions) {
        const rangeError = mileageRangeError(Number(slots[position].mileage.trim()), lastMileage);
        if (rangeError) {
          setError(`${position}: ${rangeError}`);
          return;
        }
      }
    }

    const formData = new FormData();
    formData.set("vehicleId", vehicleId);
    formData.set("driverName", driverName);
    formData.set(
      "tyres",
      JSON.stringify(
        filledPositions.map((position) => ({
          position,
          mileage: slots[position].mileage,
          size: slots[position].size,
          type: slots[position].type,
          brand: slots[position].brand,
          condition: slots[position].condition,
        }))
      )
    );

    startTransition(async () => {
      try {
        const registration = fleet.find((v) => String(v.id) === vehicleId)?.registrationNumber ?? "";
        // Each tyre carries its own mileage, so a rejected log is discarded and
        // re-logged rather than corrected from the outbox banner.
        const result = await submitFormThroughOutbox({
          form: "log-tyres",
          label: `Log Tyres - ${registration}`,
          formData,
        });
        if (result.status === "rejected") {
          setError(result.error);
          return;
        }
        setSuccess(result.status);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong.");
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Log Tyres</DialogTitle>
        </DialogHeader>
        {success ? (
          <div className="space-y-3 py-4 text-center">
            <p className="text-sm font-medium">
              {success === "sent" ? "Tyres logged." : "Tyres saved on this phone."}
            </p>
            {success === "queued" && <SavedOfflineNotice />}
            <Button variant="outline" onClick={() => handleOpenChange(true)}>
              Log more tyres
            </Button>
          </div>
        ) : activePosition ? (
          <div className="space-y-4">
            <Button variant="ghost" size="sm" onClick={() => setActivePosition(null)}>
              ← Back to tyre positions
            </Button>
            <TyreSlotFields
              position={activePosition}
              slot={slots[activePosition]}
              onChange={(patch) => updateSlot(activePosition, patch)}
              onDuplicateToAll={() => handleDuplicateToAll(activePosition)}
              requireMileage={requireMileage}
              duplicateLabel={duplicateLabel}
              showDuplicate={duplicateTargets.includes(activePosition)}
            />
            <Button type="button" className="w-full" onClick={() => setActivePosition(null)}>
              Done
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <label className="text-muted-foreground text-xs">Vehicle / Trailer</label>
              <select
                value={vehicleId}
                onChange={(e) => handleVehicleChange(e.target.value)}
                className={selectClassName}
              >
                <option value="" disabled>
                  Select a vehicle or trailer
                </option>
                {fleet.map((v) => (
                  <option key={v.id} value={v.id}>
                    {fleetOptionLabel(v)}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-muted-foreground text-xs">Your Name</label>
              <Input
                value={driverName}
                onChange={(e) => setDriverName(e.target.value)}
                placeholder="Driver's name"
              />
            </div>

            <p className="text-muted-foreground text-xs">
              Tap a tyre position to log it - only the ones you actually replaced.
            </p>

            <div className="grid grid-cols-2 gap-3">
              {duplicateTargets.map((position) => (
                <QuadrantButton
                  key={position}
                  position={position}
                  filled={isSlotFilled(slots[position], requireMileage)}
                  onClick={() => setActivePosition(position)}
                />
              ))}
              {!isTrailer &&
                SPARE_TYRE_POSITION_LABELS.map((position) => (
                  <QuadrantButton
                    key={position}
                    position={position}
                    filled={isSlotFilled(slots[position], requireMileage)}
                    onClick={() => setActivePosition(position)}
                    compact
                  />
                ))}
            </div>

            {error && <p className="text-destructive text-sm">{error}</p>}

            <Button type="submit" className="w-full" disabled={isPending}>
              {isPending ? "Saving..." : "Submit"}
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
