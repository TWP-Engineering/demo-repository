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

  // Tyre Log entries are kept in mileage history (they drive the "distance
  // covered since logged" figure on the tyre log summary) but must not move
  // the Fleet Overview's Mileage column - only a Service Invoice or a
  // Checklist submission should do that.
  if (source === "Tyre Log") return;

  // Ordered by id (insertion order), not dateRecorded: entries carry a
  // user-chosen date (sometimes date-only, sometimes backdated) that isn't a
  // reliable signal for "which entry was submitted most recently."
  const [latest] = await tx
    .select({ mileageRecorded: mileageHistory.mileageRecorded })
    .from(mileageHistory)
    .where(eq(mileageHistory.vehicleId, vehicleId))
    .orderBy(desc(mileageHistory.id))
    .limit(1);

  if (latest) {
    await tx
      .update(vehicles)
      .set({
        currentMileage: latest.mileageRecorded,
        updatedAt: new Date(),
      })
      .where(eq(vehicles.id, vehicleId));
  }
}
