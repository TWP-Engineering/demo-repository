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
import { addFleetAsset } from "@/app/(protected)/dashboard/actions";

export function AddFleetAssetDialog({
  assetType,
}: {
  assetType: "Vehicle" | "Trailer";
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [registrationNumber, setRegistrationNumber] = useState("");
  const [makeModel, setMakeModel] = useState("");
  const [callsign, setCallsign] = useState("");
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (nextOpen) {
      setRegistrationNumber("");
      setMakeModel("");
      setCallsign("");
      setError(null);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!registrationNumber.trim()) {
      setError("Enter a registration number.");
      return;
    }
    if (!makeModel.trim()) {
      setError(
        assetType === "Vehicle" ? "Enter a make/model." : "Enter a purpose."
      );
      return;
    }

    const formData = new FormData();
    formData.set("assetType", assetType);
    formData.set("registrationNumber", registrationNumber);
    formData.set("makeModel", makeModel);
    if (assetType === "Vehicle") formData.set("callsign", callsign);

    startTransition(async () => {
      try {
        await addFleetAsset(formData);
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
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          + Add {assetType}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add {assetType}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-1">
            <label className="text-muted-foreground text-xs">
              Registration Number
            </label>
            <Input
              value={registrationNumber}
              onChange={(e) => setRegistrationNumber(e.target.value)}
              placeholder="e.g. JYX386EC"
            />
          </div>
          <div className="space-y-1">
            <label className="text-muted-foreground text-xs">
              {assetType === "Vehicle" ? "Make/Model" : "Purpose"}
            </label>
            <Input
              value={makeModel}
              onChange={(e) => setMakeModel(e.target.value)}
              placeholder={
                assetType === "Vehicle"
                  ? "e.g. Toyota Land Cruiser"
                  : "e.g. SA canoes only"
              }
            />
          </div>
          {assetType === "Vehicle" && (
            <div className="space-y-1">
              <label className="text-muted-foreground text-xs">
                Callsign (optional)
              </label>
              <Input
                value={callsign}
                onChange={(e) => setCallsign(e.target.value)}
                placeholder="e.g. Cuito"
              />
            </div>
          )}
          {error && <p className="text-destructive text-sm">{error}</p>}
          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending ? "Adding..." : `Add ${assetType}`}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
