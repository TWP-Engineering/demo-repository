"use client";

import { useRef, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { InferSelectModel } from "drizzle-orm";
import type { vehiclePhotos } from "@/db/schema";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  uploadVehiclePhotos,
  deleteVehiclePhotos,
} from "@/app/(protected)/dashboard/actions";

type VehiclePhoto = InferSelectModel<typeof vehiclePhotos>;

function AddPhotosForm({ vehicleId }: { vehicleId: number }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setError(null);

    const formData = new FormData();
    formData.set("vehicleId", String(vehicleId));
    for (const file of Array.from(files)) {
      formData.append("files", file);
    }

    startTransition(async () => {
      try {
        await uploadVehiclePhotos(formData);
        router.refresh();
      } catch {
        setError("Upload failed.");
      } finally {
        if (inputRef.current) inputRef.current.value = "";
      }
    });
  }

  return (
    <div className="space-y-2 border-b pb-3">
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        multiple
        className="hidden"
        onChange={handleFileChange}
      />
      <Button
        variant="outline"
        size="sm"
        disabled={isPending}
        onClick={() => inputRef.current?.click()}
      >
        {isPending ? "Uploading..." : "Upload Photos"}
      </Button>
      {error && <p className="text-destructive text-xs">{error}</p>}
    </div>
  );
}

function PhotoRow({
  photo,
  selected,
  onToggle,
}: {
  photo: VehiclePhoto;
  selected: boolean;
  onToggle: (id: number) => void;
}) {
  const href = `/api/vehicle-photos/${photo.id}`;

  return (
    <div className="flex items-center gap-3 border-b py-2 text-sm last:border-0">
      <input
        type="checkbox"
        className="size-4 shrink-0"
        checked={selected}
        onChange={() => onToggle(photo.id)}
      />
      <a href={href} target="_blank" rel="noopener noreferrer" className="shrink-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={href}
          alt={photo.fileName}
          className="size-12 rounded object-cover"
        />
      </a>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="text-muted-foreground min-w-0 flex-1 truncate text-xs underline-offset-4 hover:underline"
      >
        {photo.fileName}
      </a>
    </div>
  );
}

function DeleteSelectedButton({
  vehicleId,
  selectedIds,
  onDeleted,
}: {
  vehicleId: number;
  selectedIds: number[];
  onDeleted: () => void;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleConfirm() {
    setError(null);
    startTransition(async () => {
      try {
        await deleteVehiclePhotos(vehicleId, selectedIds);
        setOpen(false);
        onDeleted();
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Delete failed.");
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="destructive" size="sm">
          Delete Selected ({selectedIds.length})
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            Delete {selectedIds.length} photo{selectedIds.length === 1 ? "" : "s"}?
          </DialogTitle>
        </DialogHeader>
        <p className="text-muted-foreground text-sm">
          This permanently deletes the selected photo
          {selectedIds.length === 1 ? "" : "s"}. This cannot be undone.
        </p>
        {error && <p className="text-destructive text-sm">{error}</p>}
        <div className="flex gap-2">
          <Button variant="outline" className="flex-1" onClick={() => setOpen(false)}>
            No
          </Button>
          <Button
            variant="destructive"
            className="flex-1"
            onClick={handleConfirm}
            disabled={isPending}
          >
            {isPending ? "Deleting..." : "Yes"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function VehiclePhotosDialog({
  vehicleId,
  registrationNumber,
  photos,
  trigger,
}: {
  vehicleId: number;
  registrationNumber: string;
  photos: VehiclePhoto[];
  trigger: ReactNode;
}) {
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  function toggleSelected(id: number) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((v) => v !== id) : [...prev, id]
    );
  }

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) setSelectedIds([]);
  }

  return (
    <Dialog onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{registrationNumber} - Photos</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <AddPhotosForm vehicleId={vehicleId} />
          {selectedIds.length > 0 && (
            <DeleteSelectedButton
              vehicleId={vehicleId}
              selectedIds={selectedIds}
              onDeleted={() => setSelectedIds([])}
            />
          )}
          <div>
            {photos.length === 0 ? (
              <p className="text-muted-foreground py-4 text-center text-xs">
                No photos uploaded yet.
              </p>
            ) : (
              photos.map((photo) => (
                <PhotoRow
                  key={photo.id}
                  photo={photo}
                  selected={selectedIds.includes(photo.id)}
                  onToggle={toggleSelected}
                />
              ))
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
