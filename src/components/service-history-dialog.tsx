"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Wrench } from "lucide-react";
import type { InferSelectModel } from "drizzle-orm";
import type { serviceLogs } from "@/db/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { uploadServiceInvoice } from "@/app/(protected)/dashboard/actions";
import { formatDisplayDate } from "@/lib/utils";

type ServiceLog = InferSelectModel<typeof serviceLogs>;

function AddInvoiceForm({ vehicleId }: { vehicleId: number }) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [mileage, setMileage] = useState("");
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!file) {
      setError("Choose an invoice file.");
      return;
    }
    if (mileage.trim() === "" || Number.isNaN(Number(mileage))) {
      setError("Enter the mileage reading.");
      return;
    }

    const formData = new FormData();
    formData.set("vehicleId", String(vehicleId));
    formData.set("mileage", mileage);
    formData.set("file", file);

    startTransition(async () => {
      try {
        await uploadServiceInvoice(formData);
        setFile(null);
        setMileage("");
        if (fileInputRef.current) fileInputRef.current.value = "";
        router.refresh();
      } catch {
        setError("Upload failed.");
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-2 border-b pb-3">
      <div className="flex items-end gap-2">
        <div className="flex-1 space-y-1">
          <label className="text-muted-foreground text-xs">
            Mileage (km)
          </label>
          <Input
            type="number"
            min={0}
            value={mileage}
            onChange={(e) => setMileage(e.target.value)}
            placeholder="e.g. 35265"
          />
        </div>
        <div className="flex-1 space-y-1">
          <label className="text-muted-foreground text-xs">
            Invoice file
          </label>
          <input
            ref={fileInputRef}
            type="file"
            className="block w-full text-xs"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
        </div>
        <Button type="submit" size="sm" disabled={isPending}>
          {isPending ? "Uploading..." : "Add Invoice"}
        </Button>
      </div>
      {error && <p className="text-destructive text-xs">{error}</p>}
    </form>
  );
}

function ServiceLogRow({ log }: { log: ServiceLog }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b py-2 text-sm last:border-0">
      <div className="min-w-0">
        <div className="font-medium">{formatDisplayDate(log.serviceDate)}</div>
        <div className="text-muted-foreground text-xs">
          {log.mileageAtService != null
            ? `${log.mileageAtService.toLocaleString()} km`
            : "—"}
        </div>
      </div>
      {log.fileKey && log.fileName ? (
        <a
          href={`/api/service-invoices/${log.id}`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-muted-foreground max-w-[45%] shrink-0 truncate text-xs underline-offset-4 hover:underline"
        >
          {log.fileName}
        </a>
      ) : (
        <span className="text-muted-foreground shrink-0 text-xs">
          No file
        </span>
      )}
    </div>
  );
}

export function ServiceHistoryDialog({
  vehicleId,
  registrationNumber,
  serviceLogs: logs,
}: {
  vehicleId: number;
  registrationNumber: string;
  serviceLogs: ServiceLog[];
}) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button className="text-muted-foreground flex cursor-pointer items-center gap-1.5 underline-offset-4 hover:underline">
          <Wrench className="size-4" />({logs.length})
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{registrationNumber} - Service History</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <AddInvoiceForm vehicleId={vehicleId} />
          <div>
            {logs.length === 0 ? (
              <p className="text-muted-foreground py-4 text-center text-xs">
                No service invoices uploaded yet.
              </p>
            ) : (
              logs.map((log) => <ServiceLogRow key={log.id} log={log} />)
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
