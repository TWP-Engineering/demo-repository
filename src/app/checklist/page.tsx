import Image from "next/image";
import { asc, isNull } from "drizzle-orm";
import { db } from "@/db";
import { vehicles, vehicleChecklists } from "@/db/schema";
import { openTripsByVehicle } from "@/lib/open-trips";
import { Card, CardContent } from "@/components/ui/card";
import { VehicleChecklistForm } from "@/components/vehicle-checklist-form";
import { ServiceWorkerRegistration } from "@/components/service-worker-registration";
import { OutboxStatus } from "@/components/outbox-status";

export const metadata = {
  title: "TWP Vehicle Checklist",
};

export const dynamic = "force-dynamic";

export default async function ChecklistPage() {
  // Single query for both vehicles and trailers (one round-trip instead of
  // two identical queries differing only by assetType filter), split in memory.
  const [activeFleet, tripRows] = await Promise.all([
    db
      .select({
        id: vehicles.id,
        registrationNumber: vehicles.registrationNumber,
        callsign: vehicles.callsign,
        assetType: vehicles.assetType,
        currentMileage: vehicles.currentMileage,
      })
      .from(vehicles)
      .where(isNull(vehicles.archivedAt))
      .orderBy(asc(vehicles.id)),
    db
      .select({
        vehicleId: vehicleChecklists.vehicleId,
        checklistType: vehicleChecklists.checklistType,
        tripName: vehicleChecklists.tripName,
        submittedAt: vehicleChecklists.submittedAt,
      })
      .from(vehicleChecklists),
  ]);
  const openTripsByVehicleId = openTripsByVehicle(tripRows);

  const fleetVehicles = activeFleet.filter((v) => v.assetType === "Vehicle");
  const fleetTrailers = activeFleet.filter((v) => v.assetType === "Trailer");
  const lastMileageByVehicleId: Record<number, number> = Object.fromEntries(
    fleetVehicles.map((v) => [v.id, v.currentMileage])
  );

  return (
    <div className="min-h-screen p-4 sm:p-8">
      <div className="mx-auto max-w-md space-y-4">
        <div className="flex items-center justify-center gap-3">
          <Image
            src="/twp-checklist-vehicle.png"
            alt=""
            width={80}
            height={43}
            className="shrink-0"
          />
          <div>
            <h1 className="text-xl font-semibold tracking-tight">
              TWP Vehicle Checklist
            </h1>
            <p className="text-muted-foreground text-sm">
              Fill this out before and after your expedition.
            </p>
          </div>
        </div>
        <ServiceWorkerRegistration />
        <OutboxStatus />
        <Card>
          <CardContent>
            <VehicleChecklistForm
              vehicles={fleetVehicles}
              trailers={fleetTrailers}
              lastMileageByVehicleId={lastMileageByVehicleId}
              openTripsByVehicleId={openTripsByVehicleId}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
