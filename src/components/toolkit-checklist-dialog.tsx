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
import { ToolkitChecklistForm } from "@/components/toolkit-checklist-form";

export function ToolkitChecklistDialog({
  vehicleId,
  registrationNumber,
}: {
  vehicleId: number;
  registrationNumber: string;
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
          Toolkit Checklist
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{registrationNumber} - Toolkit Checklist</DialogTitle>
        </DialogHeader>
        <ToolkitChecklistForm
          key={formKey}
          vehicleId={vehicleId}
          onSubmitted={() => router.refresh()}
        />
      </DialogContent>
    </Dialog>
  );
}
