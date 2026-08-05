"use client";

import { Fragment, useState } from "react";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatDisplayDate } from "@/lib/utils";
import { TYRE_POSITION_LABELS } from "@/lib/tyres";

export type TyreLogEntry = {
  position: string;
  size: string;
  tyreType: string;
  brand: string;
  condition: string;
  loggedDate: string;
  mileage: number | null;
};

function tyreSignature(entry: TyreLogEntry): string {
  return `${entry.size}|${entry.tyreType}|${entry.brand}|${entry.condition}`;
}

// Groups logged tyres by matching size/type/brand/condition and assigns each
// group a color, largest group first - so a lone tyre that differs from the
// other three always lands on red, the second color in the palette.
const GROUP_COLOR_PALETTE = ["text-neutral-900", "text-red-600", "text-blue-600", "text-orange-500"];

function colorByPosition(entries: TyreLogEntry[]): Map<string, string> {
  const groups = new Map<string, TyreLogEntry[]>();
  for (const entry of entries) {
    const key = tyreSignature(entry);
    const list = groups.get(key) ?? [];
    list.push(entry);
    groups.set(key, list);
  }

  const orderedKeys = [...groups.keys()].sort((a, b) => {
    const sizeDiff = groups.get(b)!.length - groups.get(a)!.length;
    if (sizeDiff !== 0) return sizeDiff;
    return entries.findIndex((e) => tyreSignature(e) === a) - entries.findIndex((e) => tyreSignature(e) === b);
  });

  const result = new Map<string, string>();
  orderedKeys.forEach((key, index) => {
    for (const entry of groups.get(key)!) {
      result.set(entry.position, GROUP_COLOR_PALETTE[index]);
    }
  });
  return result;
}

export function TyreLogSummaryDialog({
  registrationNumber,
  latestLog,
  currentMileage,
}: {
  registrationNumber: string;
  latestLog: TyreLogEntry[];
  currentMileage: number;
}) {
  const [open, setOpen] = useState(false);

  if (latestLog.length === 0) {
    return <span className="text-muted-foreground">—</span>;
  }

  const entryByPosition = new Map(latestLog.map((entry) => [entry.position, entry]));
  const rowColorByPosition = colorByPosition(latestLog);
  const mostRecentDate = latestLog.reduce(
    (latest, entry) => (entry.loggedDate > latest ? entry.loggedDate : latest),
    latestLog[0].loggedDate
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button className="rounded-md !bg-[#536551] px-2 py-1 text-xs font-medium !text-white transition-colors hover:!bg-[#465547]">
          {formatDisplayDate(mostRecentDate)}
        </button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{registrationNumber} - Latest Tyre Log</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-[auto_1fr_1fr_1fr_1fr_1fr] gap-x-4 gap-y-2 text-sm">
          <span></span>
          <span className="text-muted-foreground text-xs font-medium whitespace-nowrap">Size</span>
          <span className="text-muted-foreground text-xs font-medium whitespace-nowrap">Type</span>
          <span className="text-muted-foreground text-xs font-medium whitespace-nowrap">Brand</span>
          <span className="text-muted-foreground text-xs font-medium whitespace-nowrap">Condition</span>
          <span className="text-muted-foreground text-xs font-medium whitespace-nowrap">Mileage Covered</span>
          {TYRE_POSITION_LABELS.map((position) => {
            const entry = entryByPosition.get(position);
            const color = rowColorByPosition.get(position);
            return (
              <Fragment key={position}>
                <span className={`font-medium whitespace-nowrap ${color ?? ""}`}>{position}</span>
                {entry ? (
                  <>
                    <span className={`whitespace-nowrap ${color ?? ""}`}>{entry.size}</span>
                    <span className={`whitespace-nowrap ${color ?? ""}`}>{entry.tyreType}</span>
                    <span className={`whitespace-nowrap ${color ?? ""}`}>{entry.brand}</span>
                    <span className={`whitespace-nowrap ${color ?? ""}`}>{entry.condition}</span>
                    <span className={`whitespace-nowrap ${color ?? ""}`}>
                      {entry.mileage != null
                        ? `${(currentMileage - entry.mileage).toLocaleString()} km`
                        : "—"}
                    </span>
                  </>
                ) : (
                  <span className="text-muted-foreground col-span-5">Not logged</span>
                )}
              </Fragment>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}
