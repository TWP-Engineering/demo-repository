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
};

export function TyreLogSummaryDialog({
  registrationNumber,
  latestLog,
}: {
  registrationNumber: string;
  latestLog: TyreLogEntry[];
}) {
  const [open, setOpen] = useState(false);

  if (latestLog.length === 0) {
    return <span className="text-muted-foreground">—</span>;
  }

  const entryByPosition = new Map(latestLog.map((entry) => [entry.position, entry]));

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button className="rounded-md !bg-[#536551] px-2 py-1 text-xs font-medium !text-white transition-colors hover:!bg-[#465547]">
          {formatDisplayDate(latestLog[0].loggedDate)}
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{registrationNumber} - Latest Tyre Log</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-[auto_1fr_1fr_1fr_1fr] gap-x-4 gap-y-2 text-sm">
          <span></span>
          <span className="text-muted-foreground text-xs font-medium">Size</span>
          <span className="text-muted-foreground text-xs font-medium">Type</span>
          <span className="text-muted-foreground text-xs font-medium">Brand</span>
          <span className="text-muted-foreground text-xs font-medium">Condition</span>
          {TYRE_POSITION_LABELS.map((position) => {
            const entry = entryByPosition.get(position);
            return (
              <Fragment key={position}>
                <span className="font-medium whitespace-nowrap">{position}</span>
                {entry ? (
                  <>
                    <span>{entry.size}</span>
                    <span>{entry.tyreType}</span>
                    <span>{entry.brand}</span>
                    <span>{entry.condition}</span>
                  </>
                ) : (
                  <span className="text-muted-foreground col-span-4">Not logged</span>
                )}
              </Fragment>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}
