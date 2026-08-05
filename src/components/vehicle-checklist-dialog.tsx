"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  VehicleChecklistForm,
  type VehicleOption,
} from "@/components/vehicle-checklist-form";

export function VehicleChecklistDialog({
  vehicleId,
  registrationNumber,
  trailers,
}: {
  vehicleId: number;
  registrationNumber: string;
  trailers: VehicleOption[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (!nextOpen) {
      setFormKey((k) => k + 1);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          Vehicle Checklist
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{registrationNumber} - Vehicle Checklist</DialogTitle>
        </DialogHeader>
        <VehicleChecklistForm
          key={formKey}
          vehicleId={vehicleId}
          trailers={trailers}
          onSubmitted={() => router.refresh()}
          onCancel={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
