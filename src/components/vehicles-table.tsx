"use client";

import type { InferSelectModel } from "drizzle-orm";
import type { vehicles, vehicleDocuments } from "@/db/schema";
import { VehicleDocumentsDialog } from "@/components/vehicle-documents-dialog";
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
import {
  ServiceStatusBadge,
  DateExpiryBadge,
  BoolBadge,
} from "@/components/fleet-badges";

type Vehicle = InferSelectModel<typeof vehicles>;
type VehicleDocument = InferSelectModel<typeof vehicleDocuments>;

function VehicleDetailsDialog({ vehicle }: { vehicle: Vehicle }) {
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
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function VehiclesTable({
  vehicles,
  documentsByVehicle,
}: {
  vehicles: Vehicle[];
  documentsByVehicle: Map<number, VehicleDocument[]>;
}) {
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
            <TableHead>Callsign</TableHead>
            <TableHead>Registration</TableHead>
            <TableHead>Documents</TableHead>
            <TableHead className="text-right">Mileage</TableHead>
            <TableHead>Service</TableHead>
            <TableHead>Tyres</TableHead>
            <TableHead>Latest Driver</TableHead>
            <TableHead>License Disc</TableHead>
            <TableHead>Location</TableHead>
            <TableHead>Checklist Notes</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {vehicles.map((v) => (
            <TableRow key={v.id}>
              <TableCell className="font-medium">
                {v.callsign ?? "—"}
              </TableCell>
              <TableCell>
                <VehicleDetailsDialog vehicle={v} />
              </TableCell>
              <TableCell>
                <VehicleDocumentsDialog
                  vehicleId={v.id}
                  registrationNumber={v.registrationNumber}
                  documents={documentsByVehicle.get(v.id) ?? []}
                />
              </TableCell>
              <TableCell className="text-right">
                {v.currentMileage.toLocaleString()} km
              </TableCell>
              <TableCell>
                <ServiceStatusBadge
                  currentMileage={v.currentMileage}
                  nextServiceDueMileage={v.nextServiceDueMileage}
                />
              </TableCell>
              <TableCell>{v.tyresReplacedNote ?? "—"}</TableCell>
              <TableCell>{v.landSupportName ?? "—"}</TableCell>
              <TableCell>
                <DateExpiryBadge expiry={v.licenseDiscExpiry} />
              </TableCell>
              <TableCell>{v.currentLocation ?? "—"}</TableCell>
              <TableCell>{v.checklistNotes ?? "—"}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
