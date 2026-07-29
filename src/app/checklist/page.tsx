import Image from "next/image";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { vehicles } from "@/db/schema";
import { Card, CardContent } from "@/components/ui/card";
import { VehicleChecklistForm } from "@/components/vehicle-checklist-form";

export const metadata = {
  title: "TWP Vehicle Checklist",
};

export const dynamic = "force-dynamic";

export default async function ChecklistPage() {
  const fleetVehicles = await db
    .select({
      id: vehicles.id,
      registrationNumber: vehicles.registrationNumber,
      callsign: vehicles.callsign,
    })
    .from(vehicles)
    .where(eq(vehicles.assetType, "Vehicle"))
    .orderBy(asc(vehicles.id));

  const fleetTrailers = await db
    .select({
      id: vehicles.id,
      registrationNumber: vehicles.registrationNumber,
      callsign: vehicles.callsign,
    })
    .from(vehicles)
    .where(eq(vehicles.assetType, "Trailer"))
    .orderBy(asc(vehicles.id));

  return (
    <div className="min-h-screen p-4 sm:p-8">
      <div className="mx-auto max-w-md space-y-4">
        <div className="flex items-center gap-3">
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
              Fill this out at the end of your expedition.
            </p>
          </div>
        </div>
        <Card>
          <CardContent>
            <VehicleChecklistForm vehicles={fleetVehicles} trailers={fleetTrailers} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
