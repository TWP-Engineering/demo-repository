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
import { PhotoAttachments, selectClassName } from "@/components/vehicle-checklist-form";
import { submitVehicleIssue } from "@/app/driverinterface/actions";
import { fleetOptionLabel, type DriverFleetOption } from "@/components/driver-interface-menu";

export function ReportIssueDialog({
  fleet,
  trigger,
}: {
  fleet: DriverFleetOption[];
  trigger: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [vehicleId, setVehicleId] = useState("");
  const [driverName, setDriverName] = useState("");
  const [mileage, setMileage] = useState("");
  const [description, setDescription] = useState("");
  const [photos, setPhotos] = useState<File[]>([]);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const isTrailer = fleet.find((v) => String(v.id) === vehicleId)?.assetType === "Trailer";

  function resetForm() {
    setVehicleId("");
    setDriverName("");
    setMileage("");
    setDescription("");
    setPhotos([]);
    setError(null);
    setSuccess(false);
  }

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (nextOpen) resetForm();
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
    if (!isTrailer) {
      const n = Number(mileage.trim());
      if (!mileage.trim() || !Number.isInteger(n) || n < 0) {
        setError("Enter a valid mileage.");
        return;
      }
    }
    if (!description.trim()) {
      setError("Describe the issue.");
      return;
    }

    const formData = new FormData();
    formData.set("vehicleId", vehicleId);
    formData.set("driverName", driverName);
    formData.set("mileage", mileage);
    formData.set("description", description);
    for (const photo of photos) {
      formData.append("photos", photo);
    }

    startTransition(async () => {
      try {
        await submitVehicleIssue(formData);
        setSuccess(true);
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
          <DialogTitle>Report Issue</DialogTitle>
        </DialogHeader>
        {success ? (
          <div className="space-y-3 py-4 text-center">
            <p className="text-sm font-medium">Issue reported.</p>
            <Button variant="outline" onClick={resetForm}>
              Report another issue
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <label className="text-muted-foreground text-xs">Vehicle / Trailer</label>
              <select
                value={vehicleId}
                onChange={(e) => setVehicleId(e.target.value)}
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
              <label className="text-muted-foreground text-xs">Driver Name</label>
              <Input
                value={driverName}
                onChange={(e) => setDriverName(e.target.value)}
                placeholder="Driver's name"
              />
            </div>

            {!isTrailer && (
              <div className="space-y-1">
                <label className="text-muted-foreground text-xs">Vehicle Mileage</label>
                <Input
                  type="number"
                  inputMode="numeric"
                  value={mileage}
                  onChange={(e) => setMileage(e.target.value)}
                  placeholder="Current mileage (km)"
                />
              </div>
            )}

            <div className="space-y-1">
              <label className="text-muted-foreground text-xs">Issue Description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                placeholder="Describe what happened"
                className="border-input min-h-20 w-full rounded-md border bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
              />
            </div>

            <PhotoAttachments
              photos={photos}
              onAdd={(files) => setPhotos((prev) => [...prev, ...files])}
              onRemove={(index) => setPhotos((prev) => prev.filter((_, i) => i !== index))}
            />

            {error && <p className="text-destructive text-sm">{error}</p>}

            <Button type="submit" className="w-full" disabled={isPending}>
              {isPending ? "Reporting..." : "Submit"}
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
