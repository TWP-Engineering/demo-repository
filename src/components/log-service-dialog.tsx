"use client";

import { useRef, useState, useTransition } from "react";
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
import { mileageRangeError } from "@/lib/mileage-validation";
import { selectClassName } from "@/components/vehicle-checklist-form";
import { submitFormThroughOutbox } from "@/lib/driver-app-outbox";
import { SavedOfflineNotice } from "@/components/outbox-status";
import { fleetOptionLabel, type DriverFleetOption } from "@/components/driver-interface-menu";

const INVOICE_TYPE_OPTIONS = ["Service", "Repair"] as const;

function InvoiceTypeToggle({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex gap-2">
      {INVOICE_TYPE_OPTIONS.map((option) => (
        <button
          key={option}
          type="button"
          onClick={() => onChange(option)}
          className={cn(
            "flex-1 rounded-md border px-3 py-2 text-sm font-medium transition-colors",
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

function SinglePhotoField({
  label,
  file,
  onChange,
}: {
  label: string;
  file: File | null;
  onChange: (file: File | null) => void;
}) {
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  function handleFile(raw: File | null) {
    if (!raw) {
      onChange(null);
      return;
    }
    setIsProcessing(true);
    compressImage(raw)
      .then(onChange)
      .finally(() => setIsProcessing(false));
  }

  return (
    <div className="space-y-1">
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          handleFile(e.target.files?.[0] ?? null);
          e.target.value = "";
        }}
      />
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          handleFile(e.target.files?.[0] ?? null);
          e.target.value = "";
        }}
      />
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="flex-1"
          disabled={isProcessing}
          onClick={() => cameraInputRef.current?.click()}
        >
          {isProcessing ? "Processing..." : label}
        </Button>
        <button
          type="button"
          disabled={isProcessing}
          onClick={() => galleryInputRef.current?.click()}
          className="text-muted-foreground shrink-0 text-xs underline-offset-4 hover:underline disabled:opacity-50"
        >
          Gallery
        </button>
      </div>
      {file && <p className="text-muted-foreground truncate text-xs">{file.name}</p>}
    </div>
  );
}

export function LogServiceDialog({
  fleet,
  lastMileageByVehicleId,
  trigger,
}: {
  fleet: DriverFleetOption[];
  lastMileageByVehicleId: Record<number, number>;
  trigger: React.ReactNode;
}) {
  const vehicles = fleet.filter((v) => v.assetType === "Vehicle");

  const [open, setOpen] = useState(false);
  const [vehicleId, setVehicleId] = useState("");
  const [driverName, setDriverName] = useState("");
  const [mileage, setMileage] = useState("");
  const [invoiceType, setInvoiceType] = useState("");
  const [invoiceFile, setInvoiceFile] = useState<File | null>(null);
  const [serviceBookFile, setServiceBookFile] = useState<File | null>(null);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<false | "sent" | "queued">(false);

  function resetForm() {
    setVehicleId("");
    setDriverName("");
    setMileage("");
    setInvoiceType("");
    setInvoiceFile(null);
    setServiceBookFile(null);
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
      setError("Select a vehicle.");
      return;
    }
    if (!driverName.trim()) {
      setError("Enter your name.");
      return;
    }
    const n = Number(mileage.trim());
    if (!mileage.trim() || !Number.isInteger(n) || n < 0) {
      setError("Enter a valid mileage.");
      return;
    }
    const rangeError = mileageRangeError(n, lastMileageByVehicleId[Number(vehicleId)] ?? 0);
    if (rangeError) {
      setError(rangeError);
      return;
    }
    if (!invoiceType) {
      setError("Select whether this is for a service or a repair.");
      return;
    }
    if (!invoiceFile) {
      setError("Upload a photo of the invoice.");
      return;
    }
    if (invoiceType === "Service" && !serviceBookFile) {
      setError("Upload a photo of the stamped service book.");
      return;
    }

    const formData = new FormData();
    formData.set("vehicleId", vehicleId);
    formData.set("driverName", driverName);
    formData.set("mileage", mileage);
    formData.set("invoiceType", invoiceType);
    formData.set("invoiceFile", invoiceFile);
    if (serviceBookFile) {
      formData.set("serviceBookFile", serviceBookFile);
    }

    const registration = vehicles.find((v) => String(v.id) === vehicleId)?.registrationNumber ?? "";

    startTransition(async () => {
      try {
        const result = await submitFormThroughOutbox({
          form: "log-service",
          label: `Log Service - ${registration}`,
          formData,
          mileageField: "mileage",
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
          <DialogTitle>Log Service</DialogTitle>
        </DialogHeader>
        {success ? (
          <div className="space-y-3 py-4 text-center">
            <p className="text-sm font-medium">
              {success === "sent" ? "Service logged." : "Service saved on this phone."}
            </p>
            {success === "queued" && <SavedOfflineNotice />}
            <Button variant="outline" onClick={resetForm}>
              Log another service
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <label className="text-muted-foreground text-xs">Vehicle Registration</label>
              <select
                value={vehicleId}
                onChange={(e) => setVehicleId(e.target.value)}
                className={selectClassName}
              >
                <option value="" disabled>
                  Select a vehicle
                </option>
                {vehicles.map((v) => (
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

            <div className="space-y-1">
              <label className="text-muted-foreground text-xs">Mileage</label>
              <Input
                type="number"
                inputMode="numeric"
                value={mileage}
                onChange={(e) => setMileage(e.target.value)}
                placeholder="Current mileage (km)"
              />
            </div>

            <div className="space-y-1">
              <label className="text-muted-foreground text-xs">Type</label>
              <InvoiceTypeToggle
                value={invoiceType}
                onChange={(value) => {
                  setInvoiceType(value);
                  if (value !== "Service") setServiceBookFile(null);
                }}
              />
            </div>

            {invoiceType && (
              <SinglePhotoField
                label="Invoice Photo"
                file={invoiceFile}
                onChange={setInvoiceFile}
              />
            )}

            {invoiceType === "Service" && (
              <SinglePhotoField
                label="Stamped Service Book Photo"
                file={serviceBookFile}
                onChange={setServiceBookFile}
              />
            )}

            {error && <p className="text-destructive text-sm">{error}</p>}

            <Button type="submit" className="w-full" disabled={isPending}>
              {isPending ? "Logging..." : "Submit"}
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
