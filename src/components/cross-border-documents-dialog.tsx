"use client";

import { useState } from "react";
import type { InferSelectModel } from "drizzle-orm";
import type { vehicleDocuments } from "@/db/schema";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatDisplayDate, formatMonthYear } from "@/lib/utils";
import { expiryBadgeClassName } from "@/lib/expiry-status";

// IBDF/TIP only turns orange inside its final week, unlike the 30-day
// warning window used elsewhere (e.g. License Disc).
const IBDF_TIP_WARNING_THRESHOLD_DAYS = 6;

type VehicleDocument = InferSelectModel<typeof vehicleDocuments>;

function DocumentDetail({ label, document }: { label: string; document: VehicleDocument | undefined }) {
  return (
    <div className="space-y-1 rounded-md border p-3 text-sm">
      <div className="font-medium">{label}</div>
      {document ? (
        <>
          <p>
            <span className="text-muted-foreground">Valid Until:</span>{" "}
            {formatDisplayDate(document.expiryDate)}
          </p>
          <p>
            <span className="text-muted-foreground">Driver:</span> {document.driverName ?? "—"}
          </p>
          <a
            href={`/api/documents/${document.id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary text-xs underline-offset-4 hover:underline"
          >
            View Photo
          </a>
        </>
      ) : (
        <p className="text-muted-foreground text-xs">Not added yet.</p>
      )}
    </div>
  );
}

export function CrossBorderDocumentsDialog({
  registrationNumber,
  documents,
}: {
  registrationNumber: string;
  documents: VehicleDocument[];
}) {
  const [open, setOpen] = useState(false);
  const tip = documents.find((d) => d.documentType === "TIP");
  const ibdf = documents.find((d) => d.documentType === "IBDF");
  const carnet = documents.find((d) => d.documentType === "Carnet");

  if (!tip && !ibdf && !carnet) {
    return <span className="text-muted-foreground">—</span>;
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button type="button" className="flex flex-wrap gap-1">
          {tip && (
            <Badge className={expiryBadgeClassName(tip.expiryDate, IBDF_TIP_WARNING_THRESHOLD_DAYS)}>
              TIP {formatMonthYear(tip.expiryDate)}
            </Badge>
          )}
          {ibdf && (
            <Badge className={expiryBadgeClassName(ibdf.expiryDate, IBDF_TIP_WARNING_THRESHOLD_DAYS)}>
              IBDF {formatMonthYear(ibdf.expiryDate)}
            </Badge>
          )}
          {carnet && (
            <Badge className={expiryBadgeClassName(carnet.expiryDate, IBDF_TIP_WARNING_THRESHOLD_DAYS)}>
              Carnet {formatMonthYear(carnet.expiryDate)}
            </Badge>
          )}
        </button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{registrationNumber} - IBDF/TIP/Carnet</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <DocumentDetail label="TIP" document={tip} />
          <DocumentDetail label="IBDF" document={ibdf} />
          <DocumentDetail label="Carnet" document={carnet} />
        </div>
      </DialogContent>
    </Dialog>
  );
}
