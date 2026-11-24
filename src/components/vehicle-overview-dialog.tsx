"use client";

import { useMemo, useState } from "react";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { selectClassName } from "@/components/vehicle-checklist-form";
import { fleetOptionLabel, type DriverFleetOption } from "@/components/driver-interface-menu";

export type VehicleOverviewEntry = {
  id: string;
  date: Date;
  source: "Issue Report" | "Vehicle Checklist";
  driverName: string;
  label: string;
  comment: string | null;
  severity?: "Minor" | "Major";
  resolved?: boolean;
  // `estimated` when no reading was taken with the entry itself and it was
  // borrowed from the latest checklist / service history reading before it.
  odometer: { km: number; estimated: boolean } | null;
};

function formatEntryDate(date: Date): string {
  return date.toLocaleDateString("en-US", { day: "2-digit", month: "short", year: "numeric" });
}

export function VehicleOverviewDialog({
  fleet,
  overviewByVehicleId,
  trigger,
}: {
  fleet: DriverFleetOption[];
  overviewByVehicleId: Record<number, VehicleOverviewEntry[]>;
  trigger: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [vehicleId, setVehicleId] = useState("");
  const [fromDate, setFromDate] = useState("");

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (nextOpen) {
      setVehicleId("");
      setFromDate("");
    }
  }

  const filteredEntries = useMemo(() => {
    const entries = vehicleId ? (overviewByVehicleId[Number(vehicleId)] ?? []) : [];
    if (!fromDate) return entries;
    const cutoff = new Date(fromDate);
    return entries.filter((entry) => entry.date >= cutoff);
  }, [vehicleId, overviewByVehicleId, fromDate]);

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Issue History</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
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

          {vehicleId && (
            <>
              <div className="space-y-1">
                <label className="text-muted-foreground text-xs">From Date</label>
                <Input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                />
              </div>

              {filteredEntries.length === 0 ? (
                <p className="text-muted-foreground py-4 text-center text-sm">
                  No reported issues{fromDate ? " in this date range" : ""}.
                </p>
              ) : (
                <ul className="space-y-2">
                  {filteredEntries.map((entry) => (
                    <li key={entry.id} className="space-y-1 rounded-md border p-3 text-sm">
                      <div className="text-muted-foreground flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span>{formatEntryDate(entry.date)}</span>
                        <span>{entry.driverName}</span>
                        {entry.odometer && (
                          <span
                            title={
                              entry.odometer.estimated
                                ? "Approximate - latest checklist or service reading before this issue"
                                : undefined
                            }
                          >
                            {entry.odometer.estimated ? "~" : ""}
                            {entry.odometer.km.toLocaleString("en-US")} km
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="bg-muted rounded-md px-2 py-0.5 text-xs font-medium">
                          {entry.source}
                        </span>
                        {entry.severity === "Major" && (
                          <span className="rounded-md !bg-[#f2a2a0] px-2 py-0.5 text-xs font-medium !text-[#00271f]">
                            MAJOR
                          </span>
                        )}
                        {entry.resolved === true && (
                          <span className="text-muted-foreground text-xs">Resolved</span>
                        )}
                        {entry.resolved === false && (
                          <span className="text-xs font-medium text-red-600">Open</span>
                        )}
                      </div>
                      <p>{entry.label}</p>
                      {entry.comment && (
                        <p className="text-muted-foreground italic">&ldquo;{entry.comment}&rdquo;</p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
