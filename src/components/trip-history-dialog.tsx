"use client";

import { useState } from "react";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn, formatDisplayDate } from "@/lib/utils";

export type TripChecklist = {
  tripName: string | null;
  driverName: string;
  checklistDate: string;
};

type Trip = {
  name: string;
  drivers: string[];
  lastDate: string;
  checklistCount: number;
};

// Groups a vehicle's checklists by trip name (ignoring case and stray
// spaces, since drivers type it), newest trip first.
function groupByTrip(checklists: TripChecklist[]): Trip[] {
  const sorted = [...checklists].sort((a, b) => b.checklistDate.localeCompare(a.checklistDate));
  const trips = new Map<string, Trip>();
  for (const checklist of sorted) {
    const name = checklist.tripName?.trim() || "No trip name";
    const key = name.toLowerCase();
    const trip = trips.get(key);
    if (!trip) {
      trips.set(key, { name, drivers: [checklist.driverName], lastDate: checklist.checklistDate, checklistCount: 1 });
      continue;
    }
    trip.checklistCount += 1;
    if (!trip.drivers.includes(checklist.driverName)) trip.drivers.push(checklist.driverName);
  }
  return [...trips.values()];
}

// A complete trip has a Pre- and a Post-Expedition checklist, so fewer than
// two means one is missing.
function countClassName(count: number): string {
  return count < 2 ? "text-red-600" : "text-emerald-600";
}

export function TripHistoryDialog({
  registrationNumber,
  checklists,
  trigger,
}: {
  registrationNumber: string;
  checklists: TripChecklist[];
  trigger: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const trips = groupByTrip(checklists);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{registrationNumber} - Trip History</DialogTitle>
        </DialogHeader>
        {trips.length === 0 ? (
          <p className="text-muted-foreground py-4 text-center text-sm">No checklists recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-muted-foreground border-b text-left text-xs">
                  <th className="py-2 pr-3 font-medium">Trip</th>
                  <th className="py-2 pr-3 font-medium">Driver</th>
                  <th className="py-2 pr-3 font-medium whitespace-nowrap">Last recorded</th>
                  <th className="py-2 text-right font-medium">Checklists</th>
                </tr>
              </thead>
              <tbody>
                {trips.map((trip) => (
                  <tr key={trip.name} className="border-b last:border-0">
                    <td className="py-2 pr-3 font-medium">{trip.name}</td>
                    <td className="py-2 pr-3">{trip.drivers.join(", ")}</td>
                    <td className="py-2 pr-3 whitespace-nowrap">{formatDisplayDate(trip.lastDate)}</td>
                    <td className={cn("py-2 text-right font-semibold", countClassName(trip.checklistCount))}>
                      {trip.checklistCount}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
