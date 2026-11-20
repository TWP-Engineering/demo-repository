import { and, desc, eq, ne, sql } from "drizzle-orm";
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

  await refreshVehicleMileage(tx, vehicleId);
}

// Checklists have no FK to the mileage entry they created, so the entry is
// found by the values it was written with (see submitVehicleChecklist). Rows
// that match equally are identical, so removing any one of them is correct.
export async function removeChecklistMileageAndRefreshVehicle(
  tx: Tx,
  checklist: { vehicleId: number; mileage: number; checklistDate: string }
) {
  const [entry] = await tx
    .select({ id: mileageHistory.id })
    .from(mileageHistory)
    .where(
      and(
        eq(mileageHistory.vehicleId, checklist.vehicleId),
        eq(mileageHistory.source, "App Checklist"),
        eq(mileageHistory.mileageRecorded, checklist.mileage),
        sql`${mileageHistory.dateRecorded} = ${checklist.checklistDate}::timestamp`
      )
    )
    .orderBy(desc(mileageHistory.id))
    .limit(1);

  if (!entry) return;

  await tx.delete(mileageHistory).where(eq(mileageHistory.id, entry.id));
  await refreshVehicleMileage(tx, checklist.vehicleId);
}

async function refreshVehicleMileage(tx: Tx, vehicleId: number) {
  // Ordered by id (insertion order), not dateRecorded: entries carry a
  // user-chosen date (sometimes date-only, sometimes backdated) that isn't a
  // reliable signal for "which entry was submitted most recently."
  const [latest] = await tx
    .select({ mileageRecorded: mileageHistory.mileageRecorded })
    .from(mileageHistory)
    .where(and(eq(mileageHistory.vehicleId, vehicleId), ne(mileageHistory.source, "Tyre Log")))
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
