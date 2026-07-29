"use client";

import { useState } from "react";
import { GripVertical } from "lucide-react";
import type { InferSelectModel } from "drizzle-orm";
import type { vehicles, vehicleDocuments, serviceLogs } from "@/db/schema";
import { cn } from "@/lib/utils";
import { useColumnOrder } from "@/hooks/use-column-order";
import { VehicleDocumentsDialog } from "@/components/vehicle-documents-dialog";
import { ServiceHistoryDialog } from "@/components/service-history-dialog";
import { VehicleChecklistDialog } from "@/components/vehicle-checklist-dialog";
import { LicenseDiscDialog } from "@/components/license-disc-dialog";
import {
  ChecklistHistoryDialog,
  type ChecklistWithItems,
} from "@/components/checklist-history-dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ServiceStatusBadge, BoolBadge } from "@/components/fleet-badges";

type Vehicle = InferSelectModel<typeof vehicles>;
type VehicleDocument = InferSelectModel<typeof vehicleDocuments>;
type ServiceLog = InferSelectModel<typeof serviceLogs>;

type ColumnKey =
  | "callsign"
  | "registration"
  | "documents"
  | "serviceHistory"
  | "checklistHistory"
  | "mileage"
  | "service"
  | "tyres"
  | "driver"
  | "licenseDisc"
  | "location"
  | "notes";

const COLUMN_LABELS: Record<ColumnKey, string> = {
  callsign: "Callsign",
  registration: "Registration",
  documents: "Documents",
  serviceHistory: "Service History",
  checklistHistory: "Checklist History",
  mileage: "Mileage",
  service: "Next Service",
  tyres: "Tyres",
  driver: "Latest Driver",
  licenseDisc: "License Disc",
  location: "Location",
  notes: "Checklist Notes",
};

const RIGHT_ALIGNED_COLUMNS = new Set<ColumnKey>(["mileage"]);

const DEFAULT_COLUMN_ORDER = Object.keys(COLUMN_LABELS) as ColumnKey[];

const COLUMN_ORDER_STORAGE_KEY = "vehicles-table-column-order";

function renderCell(
  key: ColumnKey,
  vehicle: Vehicle,
  documentsByVehicle: Map<number, VehicleDocument[]>,
  serviceLogsByVehicle: Map<number, ServiceLog[]>,
  trailers: Vehicle[],
  checklistsByVehicle: Map<number, ChecklistWithItems[]>,
  vehicleRegById: Map<number, string>
) {
  switch (key) {
    case "callsign":
      return vehicle.callsign ?? "—";
    case "registration":
      return <VehicleDetailsDialog vehicle={vehicle} trailers={trailers} />;
    case "documents":
      return (
        <VehicleDocumentsDialog
          vehicleId={vehicle.id}
          registrationNumber={vehicle.registrationNumber}
          documents={documentsByVehicle.get(vehicle.id) ?? []}
        />
      );
    case "serviceHistory":
      return (
        <ServiceHistoryDialog
          vehicleId={vehicle.id}
          registrationNumber={vehicle.registrationNumber}
          serviceLogs={serviceLogsByVehicle.get(vehicle.id) ?? []}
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
      return vehicle.tyresReplacedNote ?? "—";
    case "driver":
      return vehicle.landSupportName ?? "—";
    case "licenseDisc":
      return (
        <LicenseDiscDialog
          vehicleId={vehicle.id}
          registrationNumber={vehicle.registrationNumber}
          expiry={vehicle.licenseDiscExpiry}
        />
      );
    case "location":
      return vehicle.currentLocation ?? "—";
    case "notes":
      return vehicle.checklistNotes ?? "—";
    case "checklistHistory":
      return (
        <ChecklistHistoryDialog
          registrationNumber={vehicle.registrationNumber}
          checklists={checklistsByVehicle.get(vehicle.id) ?? []}
          vehicleRegById={vehicleRegById}
        />
      );
  }
}

function VehicleDetailsDialog({
  vehicle,
  trailers,
}: {
  vehicle: Vehicle;
  trailers: Vehicle[];
}) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button className="cursor-pointer underline-offset-4 hover:underline">
          {vehicle.registrationNumber}
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{vehicle.registrationNumber}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 text-sm">
          <div>
            <div className="text-muted-foreground text-xs">Make / Model</div>
            <div>{vehicle.makeModel}</div>
          </div>
          <div>
            <div className="text-muted-foreground text-xs">Insurance</div>
            <div>{vehicle.insuranceProvider ?? "—"}</div>
            {vehicle.insuranceDetails && (
              <div className="text-muted-foreground text-xs">
                {vehicle.insuranceDetails}
              </div>
            )}
          </div>
          <div>
            <div className="text-muted-foreground text-xs">Master Key</div>
            <div>{vehicle.masterKeyTag ?? "—"}</div>
          </div>
          <div>
            <div className="text-muted-foreground text-xs">
              Long Range Fuel Tank
            </div>
            <BoolBadge value={vehicle.longRangeFuelTank ?? false} />
          </div>
          <div className="flex gap-2 pt-2">
            <VehicleChecklistDialog
              vehicleId={vehicle.id}
              registrationNumber={vehicle.registrationNumber}
              trailers={trailers}
            />
            <Button variant="outline" size="sm" disabled>
              Toolkit Checklist
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function SortableColumnHead({
  columnKey,
  draggingKey,
  onDragStateChange,
  onReorder,
}: {
  columnKey: ColumnKey;
  draggingKey: ColumnKey | null;
  onDragStateChange: (key: ColumnKey | null) => void;
  onReorder: (from: ColumnKey, to: ColumnKey) => void;
}) {
  return (
    <TableHead
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", columnKey);
        e.dataTransfer.effectAllowed = "move";
        onDragStateChange(columnKey);
      }}
      onDragEnd={() => onDragStateChange(null)}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        const from = e.dataTransfer.getData("text/plain") as ColumnKey;
        onReorder(from, columnKey);
        onDragStateChange(null);
      }}
      className={cn(
        "cursor-grab select-none active:cursor-grabbing",
        RIGHT_ALIGNED_COLUMNS.has(columnKey) && "text-right",
        draggingKey === columnKey && "opacity-40"
      )}
    >
      <span className="inline-flex items-center gap-1">
        <GripVertical className="text-muted-foreground size-3.5 shrink-0" />
        {COLUMN_LABELS[columnKey]}
      </span>
    </TableHead>
  );
}

export function VehiclesTable({
  vehicles,
  trailers,
  documentsByVehicle,
  serviceLogsByVehicle,
  checklistsByVehicle,
  vehicleRegById,
}: {
  vehicles: Vehicle[];
  trailers: Vehicle[];
  documentsByVehicle: Map<number, VehicleDocument[]>;
  serviceLogsByVehicle: Map<number, ServiceLog[]>;
  checklistsByVehicle: Map<number, ChecklistWithItems[]>;
  vehicleRegById: Map<number, string>;
}) {
  const { order, moveColumn } = useColumnOrder(
    COLUMN_ORDER_STORAGE_KEY,
    DEFAULT_COLUMN_ORDER
  );
  const [draggingKey, setDraggingKey] = useState<ColumnKey | null>(null);

  if (vehicles.length === 0) {
    return (
      <p className="text-muted-foreground py-8 text-center text-sm">
        No vehicles yet. Add one to get started.
      </p>
    );
  }

  return (
    <div className="space-y-3">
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
              />
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {vehicles.map((v) => (
            <TableRow key={v.id}>
              {order.map((columnKey) => (
                <TableCell
                  key={columnKey}
                  className={cn(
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
                    vehicleRegById
                  )}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
