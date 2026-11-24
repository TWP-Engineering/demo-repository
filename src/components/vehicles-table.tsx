"use client";

import { useRef, useState } from "react";
import { GripVertical, Wrench, ClipboardList, Folder, Gauge, AlertTriangle } from "lucide-react";
import type { InferSelectModel } from "drizzle-orm";
import type { vehicles, vehicleDocuments, serviceLogs, vehiclePhotos } from "@/db/schema";
import { cn } from "@/lib/utils";
import { useColumnOrder } from "@/hooks/use-column-order";
import { SortableColumnHead } from "@/components/sortable-column-head";
import { VehicleDocumentsDialog } from "@/components/vehicle-documents-dialog";
import { VehiclePhotosDialog } from "@/components/vehicle-photos-dialog";
import { ServiceHistoryDialog } from "@/components/service-history-dialog";
import { TyresDialog } from "@/components/tyres-dialog";
import { TyreLogSummaryDialog, type TyreLogEntry } from "@/components/tyre-log-summary-dialog";
import { ArchiveAssetButton } from "@/components/archive-asset-button";
import {
  ChecklistHistoryDialog,
  type ChecklistWithItems,
  type ToolkitChecklistWithItems,
} from "@/components/checklist-history-dialog";
import { IssueHistoryDialog, type VehicleIssueEntry } from "@/components/issue-history-dialog";
import { DriverDialog, LocationDialog } from "@/components/edit-text-dialog";
import type { ChecklistFlagEntry } from "@/lib/checklist-flags";
import { CrossBorderDocumentsDialog } from "@/components/cross-border-documents-dialog";
import { TableBottomScrollbar } from "@/components/table-bottom-scrollbar";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ServiceStatusBadge, DateExpiryBadge } from "@/components/fleet-badges";

type Vehicle = InferSelectModel<typeof vehicles>;
type VehicleDocument = InferSelectModel<typeof vehicleDocuments>;
type ServiceLog = InferSelectModel<typeof serviceLogs>;
type VehiclePhoto = InferSelectModel<typeof vehiclePhotos>;

type ColumnKey =
  | "callsign"
  | "registration"
  | "documents"
  | "serviceHistory"
  | "checklistHistory"
  | "mileage"
  | "service"
  | "tyres"
  | "tyreLog"
  | "driver"
  | "licenseDisc"
  | "ibdfTip"
  | "location"
  | "issues";

const COLUMN_LABELS: Record<ColumnKey, string> = {
  callsign: "Callsign",
  registration: "Registration",
  documents: "Documents",
  serviceHistory: "Maintenance History",
  checklistHistory: "Checklist History",
  mileage: "Mileage",
  service: "Next Service",
  tyres: "Tyres",
  tyreLog: "Tyres",
  driver: "Latest Driver",
  licenseDisc: "License Disc",
  ibdfTip: "IBDF/TIP/Carnet",
  location: "Location",
  issues: "Issues",
};

const RIGHT_ALIGNED_COLUMNS = new Set<ColumnKey>(["mileage"]);

// Temporarily hidden from the fleet overview - not ready for daily use yet,
// keep the column definition and data wiring intact for when it resumes.
const HIDDEN_COLUMNS = new Set<ColumnKey>(["tyres"]);

// Frozen to the left edge while the table scrolls horizontally, so it is
// always rendered first regardless of the saved column order.
const FROZEN_COLUMN: ColumnKey = "registration";
const frozenColumnClassName = "sticky left-0 z-20 border-r bg-background";

const DEFAULT_COLUMN_ORDER = Object.keys(COLUMN_LABELS) as ColumnKey[];

const COLUMN_ORDER_STORAGE_KEY = "vehicles-table-column-order";

function renderCell(
  key: ColumnKey,
  vehicle: Vehicle,
  documentsByVehicle: Map<number, VehicleDocument[]>,
  serviceLogsByVehicle: Map<number, ServiceLog[]>,
  trailers: Vehicle[],
  checklistsByVehicle: Map<number, ChecklistWithItems[]>,
  toolkitChecklistsByVehicle: Map<number, ToolkitChecklistWithItems[]>,
  vehicleRegById: Map<number, string>,
  tyreLogsByVehicle: Map<number, TyreLogEntry[]>,
  photosByVehicle: Map<number, VehiclePhoto[]>,
  issuesByVehicle: Map<number, VehicleIssueEntry[]>,
  checklistFlagsByVehicle: Map<number, ChecklistFlagEntry[]>,
  resolvedIssuesByVehicle: Map<number, VehicleIssueEntry[]>,
  resolvedChecklistFlagsByVehicle: Map<number, ChecklistFlagEntry[]>
) {
  switch (key) {
    case "callsign":
      return vehicle.callsign ?? "—";
    case "registration":
      return (
        <VehicleDetailsDialog
          vehicle={vehicle}
          photos={photosByVehicle.get(vehicle.id) ?? []}
        />
      );
    case "documents":
      return (
        <VehicleDocumentsDialog
          vehicleId={vehicle.id}
          registrationNumber={vehicle.registrationNumber}
          documents={documentsByVehicle.get(vehicle.id) ?? []}
          licenseDiscExpiry={vehicle.licenseDiscExpiry}
        />
      );
    case "serviceHistory":
      return (
        <ServiceHistoryDialog
          vehicleId={vehicle.id}
          registrationNumber={vehicle.registrationNumber}
          serviceLogs={serviceLogsByVehicle.get(vehicle.id) ?? []}
          currentMileage={vehicle.currentMileage}
        />
      );
    case "mileage":
      return `${vehicle.currentMileage.toLocaleString()} km`;
    case "service":
      return (
        <ServiceStatusBadge
          currentMileage={vehicle.currentMileage}
          nextServiceDueMileage={vehicle.nextServiceDueMileage}
        />
      );
    case "tyres":
      return (
        <TyresDialog
          vehicleId={vehicle.id}
          registrationNumber={vehicle.registrationNumber}
          frontTyreCondition={vehicle.frontTyreCondition}
          frontTyreType={vehicle.frontTyreType}
          frontTyreBrand={vehicle.frontTyreBrand}
          frontTyresChangedDate={vehicle.frontTyresChangedDate}
          rearTyreCondition={vehicle.rearTyreCondition}
          rearTyreType={vehicle.rearTyreType}
          rearTyreBrand={vehicle.rearTyreBrand}
          rearTyresChangedDate={vehicle.rearTyresChangedDate}
          legacyNote={vehicle.tyresReplacedNote}
        />
      );
    case "tyreLog":
      return (
        <TyreLogSummaryDialog
          registrationNumber={vehicle.registrationNumber}
          latestLog={tyreLogsByVehicle.get(vehicle.id) ?? []}
        />
      );
    case "driver":
      return (
        <DriverDialog
          vehicleId={vehicle.id}
          registrationNumber={vehicle.registrationNumber}
          value={vehicle.landSupportName}
        />
      );
    case "licenseDisc":
      return <DateExpiryBadge expiry={vehicle.licenseDiscExpiry} />;
    case "ibdfTip":
      return (
        <CrossBorderDocumentsDialog
          registrationNumber={vehicle.registrationNumber}
          documents={documentsByVehicle.get(vehicle.id) ?? []}
        />
      );
    case "location":
      return (
        <LocationDialog
          vehicleId={vehicle.id}
          registrationNumber={vehicle.registrationNumber}
          value={vehicle.currentLocation}
        />
      );
    case "issues":
      return (
        <IssueHistoryDialog
          vehicleId={vehicle.id}
          registrationNumber={vehicle.registrationNumber}
          callsign={vehicle.callsign}
          assetType={vehicle.assetType}
          issues={issuesByVehicle.get(vehicle.id) ?? []}
          checklistFlags={checklistFlagsByVehicle.get(vehicle.id) ?? []}
          resolvedIssues={resolvedIssuesByVehicle.get(vehicle.id) ?? []}
          resolvedChecklistFlags={resolvedChecklistFlagsByVehicle.get(vehicle.id) ?? []}
        />
      );
    case "checklistHistory":
      return (
        <ChecklistHistoryDialog
          vehicleId={vehicle.id}
          registrationNumber={vehicle.registrationNumber}
          checklists={checklistsByVehicle.get(vehicle.id) ?? []}
          toolkitChecklists={toolkitChecklistsByVehicle.get(vehicle.id) ?? []}
          vehicleRegById={vehicleRegById}
          trailers={trailers}
        />
      );
  }
}

function VehicleDetailsDialog({
  vehicle,
  photos,
}: {
  vehicle: Vehicle;
  photos: VehiclePhoto[];
}) {
  const tooltip = [
    `Engine: ${vehicle.engine ?? "—"}`,
    `Color: ${vehicle.color ?? "—"}`,
    `Insurance: ${vehicle.insuranceProvider ?? "—"}${vehicle.insuranceDetails ? ` (${vehicle.insuranceDetails})` : ""}`,
    `Master Key: ${vehicle.masterKeyTag ?? "—"}`,
    `Long Range Fuel Tank: ${vehicle.longRangeFuelTank ? "Yes" : "No"}`,
  ].join("\n");

  return (
    <VehiclePhotosDialog
      vehicleId={vehicle.id}
      registrationNumber={vehicle.registrationNumber}
      photos={photos}
      trigger={
        <button
          type="button"
          title={tooltip}
          className="cursor-pointer text-left underline-offset-4 hover:underline"
        >
          {vehicle.registrationNumber}
        </button>
      }
    />
  );
}

export function VehiclesTable({
  vehicles,
  trailers,
  documentsByVehicle,
  serviceLogsByVehicle,
  checklistsByVehicle,
  toolkitChecklistsByVehicle,
  vehicleRegById,
  tyreLogsByVehicle,
  photosByVehicle,
  issuesByVehicle,
  checklistFlagsByVehicle,
  resolvedIssuesByVehicle,
  resolvedChecklistFlagsByVehicle,
}: {
  vehicles: Vehicle[];
  trailers: Vehicle[];
  documentsByVehicle: Map<number, VehicleDocument[]>;
  serviceLogsByVehicle: Map<number, ServiceLog[]>;
  checklistsByVehicle: Map<number, ChecklistWithItems[]>;
  toolkitChecklistsByVehicle: Map<number, ToolkitChecklistWithItems[]>;
  vehicleRegById: Map<number, string>;
  tyreLogsByVehicle: Map<number, TyreLogEntry[]>;
  photosByVehicle: Map<number, VehiclePhoto[]>;
  issuesByVehicle: Map<number, VehicleIssueEntry[]>;
  checklistFlagsByVehicle: Map<number, ChecklistFlagEntry[]>;
  resolvedIssuesByVehicle: Map<number, VehicleIssueEntry[]>;
  resolvedChecklistFlagsByVehicle: Map<number, ChecklistFlagEntry[]>;
}) {
  const { order: fullOrder, moveColumn } = useColumnOrder(
    COLUMN_ORDER_STORAGE_KEY,
    DEFAULT_COLUMN_ORDER
  );
  const visibleOrder = fullOrder.filter((columnKey) => !HIDDEN_COLUMNS.has(columnKey));
  const order = [FROZEN_COLUMN, ...visibleOrder.filter((columnKey) => columnKey !== FROZEN_COLUMN)];
  const [draggingKey, setDraggingKey] = useState<ColumnKey | null>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  if (vehicles.length === 0) {
    return (
      <p className="text-muted-foreground py-8 text-center text-sm">
        No vehicles yet. Add one to get started.
      </p>
    );
  }

  return (
    <div ref={wrapperRef} className="fleet-vehicles-scroll-container space-y-3">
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
                alignRight={RIGHT_ALIGNED_COLUMNS.has(columnKey)}
                className={columnKey === FROZEN_COLUMN ? frozenColumnClassName : undefined}
              >
                {columnKey === "tyres" ? (
                  <div className="flex divide-x">
                    <span className="flex flex-1 items-center gap-1 px-1">
                      <GripVertical className="text-muted-foreground size-3.5 shrink-0" />
                      Front Tyres
                    </span>
                    <span className="flex-1 px-1">Rear Tyres</span>
                  </div>
                ) : columnKey === "documents" ? (
                  <span
                    className="inline-flex items-center gap-1"
                    title={COLUMN_LABELS.documents}
                  >
                    <GripVertical className="text-muted-foreground size-3.5 shrink-0" />
                    <Folder className="size-4" aria-label={COLUMN_LABELS.documents} />
                  </span>
                ) : columnKey === "serviceHistory" ? (
                  <span
                    className="inline-flex items-center gap-1"
                    title={COLUMN_LABELS.serviceHistory}
                  >
                    <GripVertical className="text-muted-foreground size-3.5 shrink-0" />
                    <Wrench className="size-4" aria-label={COLUMN_LABELS.serviceHistory} />
                  </span>
                ) : columnKey === "checklistHistory" ? (
                  <span
                    className="inline-flex items-center gap-1"
                    title={COLUMN_LABELS.checklistHistory}
                  >
                    <GripVertical className="text-muted-foreground size-3.5 shrink-0" />
                    <ClipboardList className="size-4" aria-label={COLUMN_LABELS.checklistHistory} />
                  </span>
                ) : columnKey === "mileage" ? (
                  <span
                    className="flex w-full items-center justify-center gap-1"
                    title={COLUMN_LABELS.mileage}
                  >
                    <GripVertical className="text-muted-foreground size-3.5 shrink-0" />
                    <Gauge className="size-4" aria-label={COLUMN_LABELS.mileage} />
                  </span>
                ) : columnKey === "issues" ? (
                  <span
                    className="inline-flex items-center gap-1"
                    title={COLUMN_LABELS.issues}
                  >
                    <GripVertical className="text-muted-foreground size-3.5 shrink-0" />
                    <AlertTriangle className="size-4" aria-label={COLUMN_LABELS.issues} />
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1">
                    <GripVertical className="text-muted-foreground size-3.5 shrink-0" />
                    {COLUMN_LABELS[columnKey]}
                  </span>
                )}
              </SortableColumnHead>
            ))}
            <TableHead></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {vehicles.map((v) => (
            <TableRow key={v.id}>
              {order.map((columnKey) => (
                <TableCell
                  key={columnKey}
                  className={cn(
                    columnKey === FROZEN_COLUMN && frozenColumnClassName,
                    columnKey === "callsign" && "font-medium",
                    RIGHT_ALIGNED_COLUMNS.has(columnKey) && "text-right"
                  )}
                >
                  {renderCell(
                    columnKey,
                    v,
                    documentsByVehicle,
                    serviceLogsByVehicle,
                    trailers,
                    checklistsByVehicle,
                    toolkitChecklistsByVehicle,
                    vehicleRegById,
                    tyreLogsByVehicle,
                    photosByVehicle,
                    issuesByVehicle,
                    checklistFlagsByVehicle,
                    resolvedIssuesByVehicle,
                    resolvedChecklistFlagsByVehicle
                  )}
                </TableCell>
              ))}
              <TableCell>
                <ArchiveAssetButton
                  vehicleId={v.id}
                  registrationNumber={v.registrationNumber}
                />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <TableBottomScrollbar wrapperRef={wrapperRef} />
    </div>
  );
}
