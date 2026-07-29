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
import { DateExpiryBadge } from "@/components/fleet-badges";
import { updateLicenseDisc } from "@/app/(protected)/dashboard/actions";

export function LicenseDiscDialog({
  vehicleId,
  registrationNumber,
  expiry,
}: {
  vehicleId: number;
  registrationNumber: string;
  expiry: string | null;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState(expiry ?? "");
  const [file, setFile] = useState<File | null>(null);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (nextOpen) {
      setDate(expiry ?? "");
      setFile(null);
      setError(null);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!date) {
      setError("Enter the new expiry date.");
      return;
    }
    if (!file) {
      setError("Choose the license disc file.");
      return;
    }

    const formData = new FormData();
    formData.set("vehicleId", String(vehicleId));
    formData.set("expiryDate", date);
    formData.set("file", file);

    startTransition(async () => {
      try {
        await updateLicenseDisc(formData);
        router.refresh();
        setOpen(false);
      } catch {
        setError("Update failed.");
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <button className="cursor-pointer">
          <DateExpiryBadge expiry={expiry} />
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{registrationNumber} - License Disc</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-1">
            <label className="text-muted-foreground text-xs">
              New Expiry Date
            </label>
            <Input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <label className="text-muted-foreground text-xs">
              License Disc File
            </label>
            <input
              type="file"
              className="block w-full text-xs"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
          </div>
          {error && <p className="text-destructive text-sm">{error}</p>}
          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending ? "Updating..." : "Update"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
