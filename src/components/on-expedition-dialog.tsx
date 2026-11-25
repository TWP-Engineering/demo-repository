"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { parkFleetAsset } from "@/app/(protected)/dashboard/actions";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatDisplayDate } from "@/lib/utils";

export type OnExpeditionEntry = {
  assetId: number;
  registration: string;
  trip: string | null;
  driver: string;
  // Date of the Pre-Expedition checklist that started the trip.
  since: string;
  // Trailers only: the vehicle towing it on that checklist.
  towedBy?: string;
};

// Takes the asset off the on-expedition list without a Post-Expedition
// checklist; its next Pre-Expedition checklist puts it back on.
function ParkButton({ assetId }: { assetId: number }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);

  function park() {
    setFailed(false);
    startTransition(async () => {
      try {
        await parkFleetAsset(assetId);
        router.refresh();
      } catch {
        setFailed(true);
      }
    });
  }

  return (
    <Button size="sm" variant="outline" onClick={park} disabled={isPending} title="Mark as back from expedition">
      {isPending ? "Parking..." : failed ? "Retry" : "Park"}
    </Button>
  );
}

// Opened from the Fleet Overview's "... Currently on Expedition" cards.
export function OnExpeditionDialog({
  title,
  entries,
  trigger,
}: {
  title: string;
  entries: OnExpeditionEntry[];
  trigger: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const showTowedBy = entries.some((e) => e.towedBy !== undefined);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        {entries.length === 0 ? (
          <p className="text-muted-foreground py-4 text-center text-sm">None at the moment.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-muted-foreground border-b text-left text-xs">
                  <th className="py-2 pr-3 font-medium">Registration</th>
                  {showTowedBy && <th className="py-2 pr-3 font-medium whitespace-nowrap">Towed by</th>}
                  <th className="py-2 pr-3 font-medium">Expedition</th>
                  <th className="py-2 pr-3 font-medium">Driver</th>
                  <th className="py-2 pr-3 font-medium whitespace-nowrap">Since</th>
                  <th className="py-2" />
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => (
                  <tr key={entry.registration} className="border-b last:border-0">
                    <td className="py-2 pr-3 font-medium">{entry.registration}</td>
                    {showTowedBy && <td className="py-2 pr-3">{entry.towedBy ?? "—"}</td>}
                    <td className="py-2 pr-3">{entry.trip ?? "—"}</td>
                    <td className="py-2 pr-3">{entry.driver}</td>
                    <td className="py-2 pr-3 whitespace-nowrap">{formatDisplayDate(entry.since)}</td>
                    <td className="py-2 text-right">
                      <ParkButton assetId={entry.assetId} />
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
