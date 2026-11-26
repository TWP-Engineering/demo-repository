import "server-only";
import { eq, and, notInArray } from "drizzle-orm";
import { db } from "@/db";
import { events, eventPersonnel } from "@/db/expeditions-schema";
import { teamMembers } from "@/db/schema";
import { fetchPlanRows, type PlanRow } from "./expedition-sheet";

export type ExpeditionSyncResult = {
  synced: number;
  deleted: number;
};

export async function syncExpeditionsFromSheet(): Promise<ExpeditionSyncResult> {
  return syncExpeditionsFromRows(await fetchPlanRows());
}

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

async function upsertExpeditionRow(tx: Tx, row: PlanRow, memberIdByFullName: Map<string, number>): Promise<void> {
  const title = row.code || row.river || "Untitled expedition";

  const [event] = await tx
    .insert(events)
    .values({
      type: "Expedition",
      title,
      code: row.code,
      basin: row.basin,
      river: row.river,
      startDate: row.startDate,
      endDate: row.endDate,
      sourceRowKey: row.sourceRowKey,
      lastSyncedAt: new Date(),
      category: row.category,
      country: row.country,
      status: row.status,
      priorityRanking: row.priorityRanking,
      estimatedDistance: row.estimatedDistance,
      typicalSeasonality: row.typicalSeasonality,
      waterReliability: row.waterReliability,
      feasiblePeriod: row.feasiblePeriod,
      optimalPeriod: row.optimalPeriod,
      riverHabitat: row.riverHabitat,
      watercraft: row.watercraft,
      wildlifeRating: row.wildlifeRating,
      maxAllocatedDays: row.maxAllocatedDays,
      permitsPermissions: row.permitsPermissions,
      prepPackDays: row.prepPackDays,
      riverJustification: row.riverJustification,
      strategicReason: row.strategicReason,
      riverRecceDocuments: row.riverRecceDocuments,
      storytellingImportance: row.storytellingImportance,
    })
    .onConflictDoUpdate({
      target: events.sourceRowKey,
      set: {
        title,
        code: row.code,
        basin: row.basin,
        river: row.river,
        startDate: row.startDate,
        endDate: row.endDate,
        lastSyncedAt: new Date(),
        updatedAt: new Date(),
        category: row.category,
        country: row.country,
        status: row.status,
        priorityRanking: row.priorityRanking,
        estimatedDistance: row.estimatedDistance,
        typicalSeasonality: row.typicalSeasonality,
        waterReliability: row.waterReliability,
        feasiblePeriod: row.feasiblePeriod,
        optimalPeriod: row.optimalPeriod,
        riverHabitat: row.riverHabitat,
        watercraft: row.watercraft,
        wildlifeRating: row.wildlifeRating,
        maxAllocatedDays: row.maxAllocatedDays,
        permitsPermissions: row.permitsPermissions,
        prepPackDays: row.prepPackDays,
        riverJustification: row.riverJustification,
        strategicReason: row.strategicReason,
        riverRecceDocuments: row.riverRecceDocuments,
        storytellingImportance: row.storytellingImportance,
      },
    })
    .returning({ id: events.id });

  // Personnel are re-synced wholesale on every run rather than diffed -
  // the list per event is small (at most 17 roles), so this is simpler
  // than tracking adds/removes and costs nothing meaningful.
  await tx.delete(eventPersonnel).where(eq(eventPersonnel.eventId, event.id));

  if (row.personnel.length > 0) {
    await tx.insert(eventPersonnel).values(
      row.personnel.map((p) => ({
        eventId: event.id,
        role: p.role,
        rawName: p.name,
        teamMemberId: memberIdByFullName.get(p.name.toLowerCase().trim()) ?? null,
      }))
    );
  }
}

async function loadMemberIdByFullName(): Promise<Map<string, number>> {
  const members = await db
    .select({ id: teamMembers.id, name: teamMembers.name, surname: teamMembers.surname })
    .from(teamMembers);
  return new Map(members.map((m) => [`${m.name} ${m.surname}`.toLowerCase().trim(), m.id]));
}

/**
 * Upserts every row as an "Expedition" event, keyed by sheet row number (never
 * the expedition code alone - the same code can legitimately appear on two
 * different real trips), then removes Expedition events whose row is no
 * longer present. Safe to call repeatedly - a re-run with unchanged rows is
 * a no-op. Shared by the live Google Sheets sync and any other row source
 * synced from the SAME tab (e.g. a one-off import from an exported copy of
 * it) - the deletion step means this isn't safe to use for a row source that
 * only covers part of the expeditions table (see upsertExpeditionsFromRows).
 */
export async function syncExpeditionsFromRows(rows: PlanRow[]): Promise<ExpeditionSyncResult> {
  const memberIdByFullName = await loadMemberIdByFullName();
  let deleted = 0;

  await db.transaction(async (tx) => {
    for (const row of rows) {
      await upsertExpeditionRow(tx, row, memberIdByFullName);
    }

    // Remove Expedition events whose row was deleted from the sheet (e.g. a
    // cancelled trip). Guarded so a transient empty sheet-read can't wipe
    // the table.
    const currentKeys = rows.map((r) => r.sourceRowKey);
    if (currentKeys.length > 0) {
      const removed = await tx
        .delete(events)
        .where(and(eq(events.type, "Expedition"), notInArray(events.sourceRowKey, currentKeys)))
        .returning({ id: events.id });
      deleted = removed.length;
    }
  });

  return { synced: rows.length, deleted };
}

/**
 * Same per-row upsert as syncExpeditionsFromRows, but without the "delete
 * what's missing" step - for importing a row source that's only ever meant
 * to add to/update part of the expeditions table (e.g. a separate calendar
 * year's plan), alongside other Expedition events it knows nothing about.
 */
export async function upsertExpeditionsFromRows(rows: PlanRow[]): Promise<{ synced: number }> {
  const memberIdByFullName = await loadMemberIdByFullName();

  await db.transaction(async (tx) => {
    for (const row of rows) {
      await upsertExpeditionRow(tx, row, memberIdByFullName);
    }
  });

  return { synced: rows.length };
}
