"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TOOLKIT_CHECKLIST_SECTIONS } from "@/lib/toolkit-checklist-items";
import { checklistItemFieldName } from "@/lib/vehicle-checklist-items";
import {
  ChecklistSection,
  Field,
  PhotoAttachments,
  SectionHeader,
  emptyItemStates,
  todayIsoDate,
  type ItemState,
} from "@/components/vehicle-checklist-form";
import { submitToolkitChecklist } from "@/app/checklist/actions";

export function ToolkitChecklistForm({
  vehicleId,
  initialDriverName = "",
  initialDate,
  onSubmitted,
  showOwnConfirmation = true,
}: {
  vehicleId: number;
  initialDriverName?: string;
  initialDate?: string;
  onSubmitted?: () => void;
  showOwnConfirmation?: boolean;
}) {
  const [driverName, setDriverName] = useState(initialDriverName);
  const [date, setDate] = useState(initialDate ?? todayIsoDate());
  const [itemStates, setItemStates] = useState<Record<string, ItemState>>(
    emptyItemStates(TOOLKIT_CHECKLIST_SECTIONS)
  );
  const [notes, setNotes] = useState("");
  const [photos, setPhotos] = useState<File[]>([]);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  function handleSubmit() {
    setError(null);

    if (!driverName.trim()) {
      setError("Enter the driver's name.");
      return;
    }

    const formData = new FormData();
    formData.set("vehicleId", String(vehicleId));
    formData.set("driverName", driverName);
    formData.set("checklistDate", date);
    formData.set("notes", notes);

    for (const [key, state] of Object.entries(itemStates)) {
      if (state.checked) formData.set(checklistItemFieldName(key, "checked"), "on");
      formData.set(checklistItemFieldName(key, "comment"), state.comment);
    }
    for (const photo of photos) {
      formData.append("photos", photo);
    }

    startTransition(async () => {
      try {
        await submitToolkitChecklist(formData);
        setSubmitted(true);
        onSubmitted?.();
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Something went wrong. Please try again."
        );
      }
    });
  }

  if (submitted) {
    if (!showOwnConfirmation) return null;
    return (
      <div className="space-y-3 py-8 text-center">
        <p className="text-lg font-medium">Toolkit checklist submitted</p>
        <p className="text-muted-foreground text-sm">
          Thanks — the fleet overview has been updated.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <Field label="Driver Name">
        <Input
          value={driverName}
          onChange={(e) => setDriverName(e.target.value)}
          placeholder="Driver's name"
        />
      </Field>
      <Field label="Date">
        <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </Field>

      {TOOLKIT_CHECKLIST_SECTIONS.map((section) => (
        <ChecklistSection
          key={section.key}
          section={section}
          checklistType="Pre-Expedition"
          itemStates={itemStates}
          onItemChange={(key, state) =>
            setItemStates((prev) => ({ ...prev, [key]: state }))
          }
          windshieldPhoto={null}
          onWindshieldPhotoChange={() => {}}
        />
      ))}

      <div className="space-y-2">
        <SectionHeader>Notes</SectionHeader>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={4}
          className="border-input min-h-20 w-full rounded-md border bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
        />
      </div>

      <PhotoAttachments
        photos={photos}
        onAdd={(files) => setPhotos((prev) => [...prev, ...files])}
        onRemove={(index) => setPhotos((prev) => prev.filter((_, i) => i !== index))}
      />

      {error && <p className="text-destructive text-sm">{error}</p>}

      <Button className="w-full" onClick={handleSubmit} disabled={isPending}>
        {isPending ? "Submitting..." : "Submit Toolkit Checklist"}
      </Button>
    </div>
  );
}
