"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { archiveFleetAsset } from "@/app/(protected)/dashboard/actions";

export function ArchiveAssetButton({
  vehicleId,
  registrationNumber,
}: {
  vehicleId: number;
  registrationNumber: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleConfirm() {
    setError(null);
    startTransition(async () => {
      try {
        await archiveFleetAsset(vehicleId);
        setOpen(false);
        router.refresh();
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Something went wrong."
        );
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          className="text-red-500 hover:bg-red-500/10 hover:text-red-600"
          aria-label={`Archive ${registrationNumber}`}
        >
          <Trash2 className="size-4" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            Are you sure you want to archive {registrationNumber}?
          </DialogTitle>
        </DialogHeader>
        <p className="text-muted-foreground text-sm">
          It will be hidden from active lists, checklists, and dropdowns.
          All of its history (checklists, service logs, documents) is
          preserved, and it can be restored later from the Archived list.
        </p>
        {error && <p className="text-destructive text-sm">{error}</p>}
        <div className="flex gap-2">
          <Button
            variant="outline"
            className="flex-1"
            onClick={() => setOpen(false)}
          >
            No
          </Button>
          <Button
            variant="destructive"
            className="flex-1"
            onClick={handleConfirm}
            disabled={isPending}
          >
            {isPending ? "Archiving..." : "Yes"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
