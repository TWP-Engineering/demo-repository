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
import { compressImage } from "@/lib/image-compression";
import { selectClassName } from "@/components/vehicle-checklist-form";
import { submitFormThroughOutbox } from "@/lib/driver-app-outbox";
import { SavedOfflineNotice } from "@/components/outbox-status";
import { fleetOptionLabel, type DriverFleetOption } from "@/components/driver-interface-menu";

export function AddCrossBorderDocumentDialog({
  fleet,
  trigger,
}: {
  fleet: DriverFleetOption[];
  trigger: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [vehicleId, setVehicleId] = useState("");
  const [documentType, setDocumentType] = useState<"IBDF" | "TIP" | "Carnet" | "">("");
  const [expiryDate, setExpiryDate] = useState("");
  const [driverName, setDriverName] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<false | "sent" | "queued">(false);

  function resetForm() {
    setVehicleId("");
    setDocumentType("");
    setExpiryDate("");
    setDriverName("");
    setFile(null);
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
    if (!documentType) {
      setError("Select IBDF, TIP, or Carnet.");
      return;
    }
    if (!expiryDate) {
      setError("Enter the valid until date.");
      return;
    }
    if (!driverName.trim()) {
      setError("Enter the name of the driver on the document.");
      return;
    }
    if (!file) {
      setError("Upload a photo of the document.");
      return;
    }

    const formData = new FormData();
    formData.set("vehicleId", vehicleId);
    formData.set("documentType", documentType);
    formData.set("expiryDate", expiryDate);
    formData.set("driverName", driverName);
    formData.set("file", file);

    startTransition(async () => {
      try {
        const registration = fleet.find((v) => String(v.id) === vehicleId)?.registrationNumber ?? "";
        const result = await submitFormThroughOutbox({
          form: "cross-border-document",
          label: `${documentType} - ${registration}`,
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
          <DialogTitle>IBDF/TIP/Carnet</DialogTitle>
        </DialogHeader>
        {success ? (
          <div className="space-y-3 py-4 text-center">
            <p className="text-sm font-medium">
              {success === "sent" ? "Document added." : "Document saved on this phone."}
            </p>
            {success === "queued" && <SavedOfflineNotice />}
            <Button variant="outline" onClick={resetForm}>
              Add another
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
              <label className="text-muted-foreground text-xs">Document Type</label>
              <div className="flex gap-2">
                {(["IBDF", "TIP", "Carnet"] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setDocumentType(option)}
                    className={cn(
                      "flex-1 rounded-md border px-3 py-2 text-sm font-medium transition-colors",
                      documentType === option
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-input bg-transparent hover:bg-accent"
                    )}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-muted-foreground text-xs">Valid Until</label>
              <Input
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
              />
            </div>

            <div className="space-y-1">
              <label className="text-muted-foreground text-xs">
                Name of Driver on the Document
              </label>
              <Input
                value={driverName}
                onChange={(e) => setDriverName(e.target.value)}
                placeholder="Driver's name"
              />
            </div>

            <div className="space-y-1">
              <label className="text-muted-foreground text-xs">Photo of Document</label>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                className="block w-full text-xs"
                onChange={(e) => {
                  const raw = e.target.files?.[0] ?? null;
                  if (!raw) {
                    setFile(null);
                    return;
                  }
                  compressImage(raw).then(setFile);
                }}
              />
            </div>

            {error && <p className="text-destructive text-sm">{error}</p>}

            <Button type="submit" className="w-full" disabled={isPending}>
              {isPending ? "Uploading..." : "Submit"}
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
