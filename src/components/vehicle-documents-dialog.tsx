"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Folder } from "lucide-react";
import type { InferSelectModel } from "drizzle-orm";
import type { vehicleDocuments } from "@/db/schema";
import { documentTypeEnum } from "@/db/schema";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { uploadVehicleDocument } from "@/app/(protected)/dashboard/actions";

type VehicleDocument = InferSelectModel<typeof vehicleDocuments>;

function DocumentRow({
  vehicleId,
  documentType,
  existing,
}: {
  vehicleId: number;
  documentType: string;
  existing: VehicleDocument | undefined;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);

    const formData = new FormData();
    formData.set("vehicleId", String(vehicleId));
    formData.set("documentType", documentType);
    formData.set("file", file);

    startTransition(async () => {
      try {
        await uploadVehicleDocument(formData);
        router.refresh();
      } catch {
        setError("Upload failed.");
      } finally {
        if (inputRef.current) inputRef.current.value = "";
      }
    });
  }

  return (
    <div className="flex items-center justify-between gap-3 border-b py-2 last:border-0">
      <div className="min-w-0">
        <div className="text-sm font-medium">{documentType}</div>
        {existing ? (
          <a
            href={`/api/documents/${existing.id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-muted-foreground block truncate text-xs underline-offset-4 hover:underline"
          >
            {existing.fileName}
          </a>
        ) : (
          <div className="text-muted-foreground text-xs">Not uploaded</div>
        )}
        {error && <div className="text-destructive text-xs">{error}</div>}
      </div>
      <div className="shrink-0">
        <input
          ref={inputRef}
          type="file"
          className="hidden"
          onChange={handleFileChange}
        />
        <Button
          variant="outline"
          size="sm"
          disabled={isPending}
          onClick={() => inputRef.current?.click()}
        >
          {isPending ? "Uploading..." : existing ? "Replace" : "Upload"}
        </Button>
      </div>
    </div>
  );
}

export function VehicleDocumentsDialog({
  vehicleId,
  registrationNumber,
  documents,
}: {
  vehicleId: number;
  registrationNumber: string;
  documents: VehicleDocument[];
}) {
  const documentsByType = new Map(documents.map((d) => [d.documentType, d]));
  const total = documentTypeEnum.enumValues.length;
  const isComplete = documents.length === total;

  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          className={cn(
            "flex cursor-pointer items-center gap-1.5 underline-offset-4 hover:underline",
            isComplete ? "text-emerald-500" : "text-red-500"
          )}
        >
          <Folder className="size-4" />
          ({documents.length}/{total})
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{registrationNumber} - Documents</DialogTitle>
        </DialogHeader>
        <div>
          {documentTypeEnum.enumValues.map((documentType) => (
            <DocumentRow
              key={documentType}
              vehicleId={vehicleId}
              documentType={documentType}
              existing={documentsByType.get(documentType)}
            />
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
