import Image from "next/image";
import { asc, isNull } from "drizzle-orm";
import { db } from "@/db";
import { vehicles } from "@/db/schema";
import { Card, CardContent } from "@/components/ui/card";
import { VehicleChecklistForm } from "@/components/vehicle-checklist-form";
import { ServiceWorkerRegistration } from "@/components/service-worker-registration";
import { ChecklistOutboxStatus } from "@/components/checklist-outbox-status";

export const metadata = {
  title: "TWP Vehicle Checklist",
};

export const dynamic = "force-dynamic";

export default async function ChecklistPage() {
  // Single query for both vehicles and trailers (one round-trip instead of
  // two identical queries differing only by assetType filter), split in memory.
  const activeFleet = await db
    .select({
      id: vehicles.id,
      registrationNumber: vehicles.registrationNumber,
      callsign: vehicles.callsign,
      assetType: vehicles.assetType,
      currentMileage: vehicles.currentMileage,
    })
    .from(vehicles)
    .where(isNull(vehicles.archivedAt))
    .orderBy(asc(vehicles.id));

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
        <ChecklistOutboxStatus />
        <Card>
          <CardContent>
            <VehicleChecklistForm
              vehicles={fleetVehicles}
              trailers={fleetTrailers}
              lastMileageByVehicleId={lastMileageByVehicleId}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
