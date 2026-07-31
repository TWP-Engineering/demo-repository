"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Archive } from "lucide-react";
import type { InferSelectModel } from "drizzle-orm";
import type { vehicles } from "@/db/schema";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { restoreFleetAsset } from "@/app/(protected)/dashboard/actions";

type Vehicle = InferSelectModel<typeof vehicles>;

function ArchivedRow({ vehicle }: { vehicle: Vehicle }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleRestore() {
    setError(null);
    startTransition(async () => {
      try {
        await restoreFleetAsset(vehicle.id);
        router.refresh();
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Something went wrong."
        );
      }
    });
  }

  return (
    <div className="flex items-center justify-between gap-3 border-b py-2 last:border-0">
      <div className="min-w-0">
        <div className="text-sm font-medium">{vehicle.registrationNumber}</div>
        <div className="text-muted-foreground text-xs">
          {vehicle.assetType} · {vehicle.makeModel}
        </div>
        {error && <div className="text-destructive text-xs">{error}</div>}
      </div>
      <Button
        variant="outline"
        size="sm"
        className="shrink-0"
        onClick={handleRestore}
        disabled={isPending}
      >
        {isPending ? "Restoring..." : "Restore"}
      </Button>
    </div>
  );
}

export function ArchivedFleetDialog({ archived }: { archived: Vehicle[] }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Archive className="size-4" />
          Archived ({archived.length})
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Archived Vehicles &amp; Trailers</DialogTitle>
        </DialogHeader>
        <div>
          {archived.length === 0 ? (
            <p className="text-muted-foreground py-4 text-center text-xs">
              Nothing archived.
            </p>
          ) : (
            archived.map((v) => <ArchivedRow key={v.id} vehicle={v} />)
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
