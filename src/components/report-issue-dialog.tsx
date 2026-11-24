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
import { cn } from "@/lib/utils";
import { PhotoAttachments, selectClassName } from "@/components/vehicle-checklist-form";
import { submitVehicleIssue } from "@/app/driverinterface/actions";
import { submitFormThroughOutbox } from "@/lib/driver-app-outbox";
import { SavedOfflineNotice } from "@/components/outbox-status";
import { fleetOptionLabel, type DriverFleetOption } from "@/components/driver-interface-menu";

const ISSUE_SEVERITY_OPTIONS = ["Minor Issue", "Major Issue"] as const;

// Local <input type="datetime-local"> needs "YYYY-MM-DDTHH:mm" in local time -
// toISOString() would shift to UTC, so build it from the local field getters.
function nowForDateTimeLocalInput(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

function IssueSeverityToggle({
  value,
  onChange,
}: {
  value: (typeof ISSUE_SEVERITY_OPTIONS)[number] | "";
  onChange: (value: (typeof ISSUE_SEVERITY_OPTIONS)[number]) => void;
}) {
  return (
    <div className="flex gap-2">
      {ISSUE_SEVERITY_OPTIONS.map((option) => (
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

// Pass `fleet` to let the user pick a vehicle (driver interface), or `vehicle`
// to report against one fixed vehicle (Fleet Overview's Issues dialog).
export function ReportIssueDialog({
  fleet,
  vehicle,
  trigger,
}: (
  | { fleet: DriverFleetOption[]; vehicle?: never }
  | { vehicle: DriverFleetOption; fleet?: never }
) & {
  trigger: React.ReactNode;
}) {
  const router = useRouter();
  const fixedVehicleId = vehicle ? String(vehicle.id) : "";
  const [open, setOpen] = useState(false);
  const [severity, setSeverity] = useState<(typeof ISSUE_SEVERITY_OPTIONS)[number] | "">("");
  const [vehicleId, setVehicleId] = useState(fixedVehicleId);
  const [driverName, setDriverName] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [incidentAt, setIncidentAt] = useState("");
  const [isMotorVehicleAccident, setIsMotorVehicleAccident] = useState(false);
  const [photos, setPhotos] = useState<File[]>([]);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<false | "sent" | "queued">(false);

  const isMajor = severity === "Major Issue";

  function resetForm() {
    setSeverity("");
    setVehicleId(fixedVehicleId);
    setDriverName("");
    setDescription("");
    setLocation("");
    setIncidentAt("");
    setIsMotorVehicleAccident(false);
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

    if (!severity) {
      setError("Select Minor Issue or Major Issue.");
      return;
    }
    if (!vehicleId) {
      setError("Select a vehicle or trailer.");
      return;
    }
    if (!driverName.trim()) {
      setError("Enter your name.");
      return;
    }
    if (!description.trim()) {
      setError("Describe the issue.");
      return;
    }
    if (isMajor) {
      if (!location.trim()) {
        setError("Enter the location.");
        return;
      }
      if (!incidentAt) {
        setError("Enter the date and time.");
        return;
      }
    }

    const formData = new FormData();
    formData.set("severity", isMajor ? "Major" : "Minor");
    formData.set("vehicleId", vehicleId);
    formData.set("driverName", driverName);
    formData.set("description", description);
    if (isMajor) {
      formData.set("location", location);
      formData.set("incidentAt", new Date(incidentAt).toISOString());
      formData.set("isMotorVehicleAccident", String(isMotorVehicleAccident));
    }
    for (const photo of photos) {
      formData.append("photos", photo);
    }

    startTransition(async () => {
      try {
        // The dashboard is used online and has no outbox banner, so it sends
        // directly; the driver app saves to the outbox so nothing is lost offline.
        if (vehicle) {
          await submitVehicleIssue(formData);
          setSuccess("sent");
          router.refresh();
          return;
        }
        const registration = fleet?.find((v) => String(v.id) === vehicleId)?.registrationNumber ?? "";
        const result = await submitFormThroughOutbox({
          form: "report-issue",
          label: `Report Issue - ${registration}`,
          formData,
        });
        if (result.status === "rejected") {
          setError(result.error);
          return;
        }
        setSuccess(result.status);
        if (result.status === "sent") router.refresh();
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
          <DialogTitle>
            {vehicle ? `Report Issue - ${fleetOptionLabel(vehicle)}` : "Report Issue"}
          </DialogTitle>
        </DialogHeader>
        {success ? (
          <div className="space-y-3 py-4 text-center">
            <p className="text-sm font-medium">
              {success === "sent" ? "Issue reported." : "Issue saved on this phone."}
            </p>
            {success === "queued" && <SavedOfflineNotice />}
            <Button variant="outline" onClick={resetForm}>
              Report another issue
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <label className="text-muted-foreground text-xs">Severity</label>
              <IssueSeverityToggle
                value={severity}
                onChange={(value) => {
                  setSeverity(value);
                  if (value === "Major Issue" && !incidentAt) {
                    setIncidentAt(nowForDateTimeLocalInput());
                  }
                }}
              />
            </div>

            {fleet && (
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
            )}

            <div className="space-y-1">
              <label className="text-muted-foreground text-xs">Driver Name</label>
              <Input
                value={driverName}
                onChange={(e) => setDriverName(e.target.value)}
                placeholder="Driver's name"
              />
            </div>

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

            {isMajor && (
              <>
                <div className="space-y-1">
                  <label className="text-muted-foreground text-xs">Location</label>
                  <Input
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Where did this happen?"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-muted-foreground text-xs">Date and Time</label>
                  <Input
                    type="datetime-local"
                    value={incidentAt}
                    onChange={(e) => setIncidentAt(e.target.value)}
                  />
                </div>

                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    className="size-4"
                    checked={isMotorVehicleAccident}
                    onChange={(e) => setIsMotorVehicleAccident(e.target.checked)}
                  />
                  Motor Vehicle Accident
                </label>
              </>
            )}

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
