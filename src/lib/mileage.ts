import { desc, eq } from "drizzle-orm";
import { mileageHistory, vehicles } from "@/db/schema";
import type { db as Database } from "@/db";

type Tx = Parameters<Parameters<typeof Database.transaction>[0]>[0];

export async function recordMileageAndRefreshVehicle(
  tx: Tx,
  {
    vehicleId,
    mileage,
    source,
    dateRecorded,
  }: {
    vehicleId: number;
    mileage: number;
    source: (typeof mileageHistory.$inferInsert)["source"];
    dateRecorded?: Date;
  }
) {
  await tx.insert(mileageHistory).values({
    vehicleId,
    mileageRecorded: mileage,
    source,
    ...(dateRecorded ? { dateRecorded } : {}),
  });

  const [latest] = await tx
    .select({ mileageRecorded: mileageHistory.mileageRecorded })
    .from(mileageHistory)
    .where(eq(mileageHistory.vehicleId, vehicleId))
    .orderBy(desc(mileageHistory.dateRecorded))
    .limit(1);

  if (latest) {
    await tx
      .update(vehicles)
      .set({
        currentMileage: latest.mileageRecorded,
        nextServiceDueMileage: latest.mileageRecorded + 10000,
        updatedAt: new Date(),
      })
      .where(eq(vehicles.id, vehicleId));
  }
}
