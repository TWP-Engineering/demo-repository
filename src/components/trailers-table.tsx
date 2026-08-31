"use client";

import { useState } from "react";
import { GripVertical } from "lucide-react";
import type { InferSelectModel } from "drizzle-orm";
import type { vehicles, vehicleDocuments, vehiclePhotos } from "@/db/schema";
import { cn } from "@/lib/utils";
import { useColumnOrder } from "@/hooks/use-column-order";
import { SortableColumnHead } from "@/components/sortable-column-head";
import { VehicleDocumentsDialog } from "@/components/vehicle-documents-dialog";
import { VehiclePhotosDialog } from "@/components/vehicle-photos-dialog";
import { TyreLogSummaryDialog, type TyreLogEntry } from "@/components/tyre-log-summary-dialog";
import { IssueHistoryDialog, type VehicleIssueEntry } from "@/components/issue-history-dialog";
import { CrossBorderDocumentsDialog } from "@/components/cross-border-documents-dialog";
import { ExpiryBadge, BoolBadge, DateExpiryBadge } from "@/components/fleet-badges";
import { ArchiveAssetButton } from "@/components/archive-asset-button";
import { TRAILER_TYRE_POSITION_LABELS } from "@/lib/tyres";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type Vehicle = InferSelectModel<typeof vehicles>;
type VehicleDocument = InferSelectModel<typeof vehicleDocuments>;
type VehiclePhoto = InferSelectModel<typeof vehiclePhotos>;

type ColumnKey =
  | "registration"
  | "purpose"
  | "documents"
  | "tyreLog"
  | "location"
  | "issues"
  | "licenseDisc"
  | "ibdfTip"
  | "aaCarnet"
  | "insurance"
  | "policeClearance";

const COLUMN_LABELS: Record<ColumnKey, string> = {
  registration: "Registration",
  purpose: "Purpose",
  documents: "Documents",
  tyreLog: "Tyres",
  location: "Location",
  issues: "Issues",
  licenseDisc: "License Disc",
  ibdfTip: "IBDF/TIP",
  aaCarnet: "AA Carnet",
  insurance: "Insurance",
  policeClearance: "Police Clearance",
};

const DEFAULT_COLUMN_ORDER = Object.keys(COLUMN_LABELS) as ColumnKey[];

const COLUMN_ORDER_STORAGE_KEY = "trailers-table-column-order";

function renderCell(
  key: ColumnKey,
  trailer: Vehicle,
  documentsByVehicle: Map<number, VehicleDocument[]>,
  tyreLogsByVehicle: Map<number, TyreLogEntry[]>,
  photosByVehicle: Map<number, VehiclePhoto[]>,
  issuesByVehicle: Map<number, VehicleIssueEntry[]>
) {
  switch (key) {
    case "registration":
      return (
        <VehiclePhotosDialog
          vehicleId={trailer.id}
          registrationNumber={trailer.registrationNumber}
          photos={photosByVehicle.get(trailer.id) ?? []}
          trigger={
            <button
              type="button"
              className="cursor-pointer text-left underline-offset-4 hover:underline"
            >
              {trailer.registrationNumber}
            </button>
          }
        />
      );
    case "purpose":
      return trailer.equipment ?? "—";
    case "documents":
      return (
        <VehicleDocumentsDialog
          vehicleId={trailer.id}
          registrationNumber={trailer.registrationNumber}
          documents={documentsByVehicle.get(trailer.id) ?? []}
          licenseDiscExpiry={trailer.licenseDiscExpiry}
        />
      );
    case "tyreLog":
      return (
        <TyreLogSummaryDialog
          registrationNumber={trailer.registrationNumber}
          latestLog={tyreLogsByVehicle.get(trailer.id) ?? []}
          positions={TRAILER_TYRE_POSITION_LABELS}
        />
      );
    case "location":
      return trailer.currentLocation ?? "—";
    case "issues":
      return (
        <IssueHistoryDialog
          vehicleId={trailer.id}
          registrationNumber={trailer.registrationNumber}
          issues={issuesByVehicle.get(trailer.id) ?? []}
        />
      );
    case "licenseDisc":
      return <DateExpiryBadge expiry={trailer.licenseDiscExpiry} />;
    case "ibdfTip":
      return (
        <CrossBorderDocumentsDialog
          registrationNumber={trailer.registrationNumber}
          documents={documentsByVehicle.get(trailer.id) ?? []}
        />
      );
    case "aaCarnet":
      return <ExpiryBadge expiry={trailer.aaCarnetExpiry} />;
    case "insurance":
      return trailer.insuranceDetails ?? "—";
    case "policeClearance":
      return <BoolBadge value={trailer.policeClearance ?? false} />;
  }
}

export function TrailersTable({
  trailers,
  documentsByVehicle,
  tyreLogsByVehicle,
  photosByVehicle,
  issuesByVehicle,
}: {
  trailers: Vehicle[];
  documentsByVehicle: Map<number, VehicleDocument[]>;
  tyreLogsByVehicle: Map<number, TyreLogEntry[]>;
  photosByVehicle: Map<number, VehiclePhoto[]>;
  issuesByVehicle: Map<number, VehicleIssueEntry[]>;
}) {
  const { order, moveColumn } = useColumnOrder(
    COLUMN_ORDER_STORAGE_KEY,
    DEFAULT_COLUMN_ORDER
  );
  const [draggingKey, setDraggingKey] = useState<ColumnKey | null>(null);

  if (trailers.length === 0) {
    return (
      <p className="text-muted-foreground py-8 text-center text-sm">
        No trailers yet.
      </p>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          {order.map((columnKey) => (
            <SortableColumnHead
              key={columnKey}
              columnKey={columnKey}
              draggingKey={draggingKey}
              onDragStateChange={setDraggingKey}
              onReorder={moveColumn}
            >
              <span className="inline-flex items-center gap-1">
                <GripVertical className="text-muted-foreground size-3.5 shrink-0" />
                {COLUMN_LABELS[columnKey]}
              </span>
            </SortableColumnHead>
          ))}
          <TableHead></TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {trailers.map((t) => (
          <TableRow key={t.id}>
            {order.map((columnKey) => (
              <TableCell
                key={columnKey}
                className={cn(columnKey === "registration" && "font-medium")}
              >
                {renderCell(
                columnKey,
                t,
                documentsByVehicle,
                tyreLogsByVehicle,
                photosByVehicle,
                issuesByVehicle
              )}
              </TableCell>
            ))}
            <TableCell>
              <ArchiveAssetButton
                vehicleId={t.id}
                registrationNumber={t.registrationNumber}
              />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
