import { and, desc, eq, isNotNull, or } from "drizzle-orm";
import { serviceLogs, vehicleChecklists, vehicleIssues, vehicles } from "@/db/schema";
import type { db as Database } from "@/db";

type Tx = Parameters<Parameters<typeof Database.transaction>[0]>[0];

// "Latest Driver" and "Location" have no history table, so after a checklist
// is deleted they are rebuilt from the records that still exist. These are the
// only writers of those columns: vehicle checklists (for the vehicle and its
// towed trailer) set both, while Report Issue and Log Service set the driver.
// A field is cleared when no remaining record ever set it.
//
// Location can also be set by hand from the Fleet Overview, which leaves no
// record, so it is only rebuilt while the vehicle still shows a location one
// of the deleted checklists set. A manual edit, or an imported location that a
// deleted checklist never touched, is left alone.
export async function refreshLatestDriverAndLocation(
  tx: Tx,
  vehicleId: number,
  { deletedLocations }: { deletedLocations: string[] }
) {
  const [current] = await tx
    .select({ currentLocation: vehicles.currentLocation })
    .from(vehicles)
    .where(eq(vehicles.id, vehicleId));
  const includeLocation =
    current?.currentLocation != null && deletedLocations.includes(current.currentLocation);

  const onVehicleOrAsTrailer = or(
    eq(vehicleChecklists.vehicleId, vehicleId),
    eq(vehicleChecklists.trailerId, vehicleId)
  );

  const [checklist] = await tx
    .select({ driverName: vehicleChecklists.driverName, at: vehicleChecklists.submittedAt })
    .from(vehicleChecklists)
    .where(onVehicleOrAsTrailer)
    .orderBy(desc(vehicleChecklists.submittedAt), desc(vehicleChecklists.id))
    .limit(1);

  const [issue] = await tx
    .select({ driverName: vehicleIssues.driverName, at: vehicleIssues.reportedAt })
    .from(vehicleIssues)
    .where(eq(vehicleIssues.vehicleId, vehicleId))
    .orderBy(desc(vehicleIssues.reportedAt), desc(vehicleIssues.id))
    .limit(1);

  const [serviceLog] = await tx
    .select({ driverName: serviceLogs.driverName, at: serviceLogs.createdAt })
    .from(serviceLogs)
    .where(and(eq(serviceLogs.vehicleId, vehicleId), isNotNull(serviceLogs.driverName)))
    .orderBy(desc(serviceLogs.createdAt), desc(serviceLogs.id))
    .limit(1);

  const latestDriver = [checklist, issue, serviceLog]
    .filter((entry) => entry !== undefined)
    .sort((a, b) => b.at.getTime() - a.at.getTime())[0];

  // A checklist submitted without a location leaves the existing one in place.
  const [located] = includeLocation
    ? await tx
        .select({ currentLocation: vehicleChecklists.currentLocation })
        .from(vehicleChecklists)
        .where(and(onVehicleOrAsTrailer, isNotNull(vehicleChecklists.currentLocation)))
        .orderBy(desc(vehicleChecklists.submittedAt), desc(vehicleChecklists.id))
        .limit(1)
    : [];

  await tx
    .update(vehicles)
    .set({
      landSupportName: latestDriver?.driverName ?? null,
      ...(includeLocation ? { currentLocation: located?.currentLocation ?? null } : {}),
      updatedAt: new Date(),
    })
    .where(eq(vehicles.id, vehicleId));
}
