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
import { uploadServiceInvoice, deleteServiceLogs } from "@/app/(protected)/dashboard/actions";
import { cn, formatDisplayDate } from "@/lib/utils";
import { mileageRangeError } from "@/lib/mileage-validation";

type ServiceLog = InferSelectModel<typeof serviceLogs>;

const INVOICE_TYPE_OPTIONS = ["Service", "Repair"] as const;
const INVOICE_AGE_OPTIONS = ["New", "Old"] as const;

function InvoiceTypeToggle({
  options,
  value,
  onChange,
}: {
  options: readonly string[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex gap-1">
      {options.map((option) => (
        <button
          key={option}
          type="button"
          onClick={() => onChange(option)}
          className={cn(
            "rounded-md border px-2 py-1.5 text-xs whitespace-nowrap transition-colors",
            value === option
              ? "border-primary bg-primary text-primary-foreground"
              : "border-input bg-transparent hover:bg-accent"
          )}
        >
          {option}
        </button>
      ))}
    </div>
  );
}

function AddInvoiceForm({ vehicleId, currentMileage }: { vehicleId: number; currentMileage: number }) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [mileage, setMileage] = useState("");
  const [invoiceType, setInvoiceType] = useState("");
  const [invoiceAge, setInvoiceAge] = useState("");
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
    if (!invoiceType) {
      setError("Select whether this invoice is for a service or a repair.");
      return;
    }
    if (!invoiceAge) {
      setError("Select whether this is a new or an old invoice.");
      return;
    }
    // Old invoices are historical and expected to carry a lower mileage.
    const rangeError = invoiceAge === "New" && mileageRangeError(Number(mileage), currentMileage);
    if (rangeError) {
      setError(rangeError);
      return;
    }

    const formData = new FormData();
    formData.set("vehicleId", String(vehicleId));
    formData.set("mileage", mileage);
    formData.set("invoiceType", invoiceType);
    formData.set("invoiceAge", invoiceAge);
    formData.set("file", file);

    startTransition(async () => {
      try {
        await uploadServiceInvoice(formData);
        setFile(null);
        setMileage("");
        setInvoiceType("");
        setInvoiceAge("");
        if (fileInputRef.current) fileInputRef.current.value = "";
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Upload failed.");
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-2 border-b pb-3">
      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-[7ch] flex-1 space-y-1">
          <label className="text-muted-foreground text-xs">
            Mileage (km)
          </label>
          <Input
            type="number"
            min={0}
            value={mileage}
            onChange={(e) => setMileage(e.target.value)}
            placeholder="e.g. 35265"
            className="min-w-[7ch]"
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
        <div className="space-y-1">
          <label className="text-muted-foreground text-xs">Type</label>
          <InvoiceTypeToggle
            options={INVOICE_TYPE_OPTIONS}
            value={invoiceType}
            onChange={setInvoiceType}
          />
        </div>
        <div className="space-y-1">
          <label className="text-muted-foreground text-xs">Invoice</label>
          <InvoiceTypeToggle
            options={INVOICE_AGE_OPTIONS}
            value={invoiceAge}
            onChange={setInvoiceAge}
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

function ServiceLogRow({
  log,
  selected,
  onToggle,
}: {
  log: ServiceLog;
  selected: boolean;
  onToggle: (id: number) => void;
}) {
  return (
    <div className="flex items-center gap-3 border-b py-2 text-sm last:border-0">
      <input
        type="checkbox"
        className="size-4 shrink-0"
        checked={selected}
        onChange={() => onToggle(log.id)}
      />
      <div className="min-w-0 flex-1">
        <div className="font-medium">
          {formatDisplayDate(log.serviceDate)}
          {log.invoiceType && (
            <span className="text-muted-foreground font-normal"> · {log.invoiceType}</span>
          )}
        </div>
        <div className="text-muted-foreground text-xs">
          {log.mileageAtService != null
            ? `${log.mileageAtService.toLocaleString()} km`
            : "—"}
          {log.driverName ? ` · ${log.driverName}` : ""}
        </div>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-0.5">
        {log.fileKey && log.fileName ? (
          <a
            href={`/api/service-invoices/${log.id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-muted-foreground max-w-[160px] truncate text-xs underline-offset-4 hover:underline"
          >
            {log.fileName}
          </a>
        ) : (
          <span className="text-muted-foreground text-xs">No file</span>
        )}
        {log.serviceBookFileKey && log.serviceBookFileName && (
          <a
            href={`/api/service-invoices/${log.id}?file=book`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-muted-foreground max-w-[160px] truncate text-xs underline-offset-4 hover:underline"
          >
            Service book
          </a>
        )}
      </div>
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
        await deleteServiceLogs(vehicleId, selectedIds);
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
            Delete {selectedIds.length} invoice{selectedIds.length === 1 ? "" : "s"}?
          </DialogTitle>
        </DialogHeader>
        <p className="text-muted-foreground text-sm">
          This permanently deletes the selected invoice
          {selectedIds.length === 1 ? "" : "s"} and their uploaded files. This
          cannot be undone.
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

export function ServiceHistoryDialog({
  vehicleId,
  registrationNumber,
  serviceLogs: logs,
  currentMileage,
}: {
  vehicleId: number;
  registrationNumber: string;
  serviceLogs: ServiceLog[];
  currentMileage: number;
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
      <DialogTrigger asChild>
        <button className="text-muted-foreground flex cursor-pointer items-center gap-1.5 underline-offset-4 hover:underline">
          <Wrench className="size-4" />({logs.length})
        </button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{registrationNumber} - Maintenance History</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <AddInvoiceForm vehicleId={vehicleId} currentMileage={currentMileage} />
          {selectedIds.length > 0 && (
            <DeleteSelectedButton
              vehicleId={vehicleId}
              selectedIds={selectedIds}
              onDeleted={() => setSelectedIds([])}
            />
          )}
          <div>
            {logs.length === 0 ? (
              <p className="text-muted-foreground py-4 text-center text-xs">
                No service invoices uploaded yet.
              </p>
            ) : (
              logs.map((log) => (
                <ServiceLogRow
                  key={log.id}
                  log={log}
                  selected={selectedIds.includes(log.id)}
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
