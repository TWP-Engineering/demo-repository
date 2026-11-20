"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { events, eventPersonnel, eventTypeEnum } from "@/db/expeditions-schema";
import { teamMembers } from "@/db/schema";

function requiredString(formData: FormData, field: string, label: string): string {
  const value = formData.get(field);
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`Enter ${label}.`);
  }
  return value.trim();
}

function optionalString(formData: FormData, field: string): string | null {
  const value = formData.get(field);
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function parsePersonnel(formData: FormData): Array<{ role: string; name: string }> {
  const raw = formData.get("personnel");
  if (typeof raw !== "string" || !raw) return [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("Invalid personnel data.");
  }
  if (!Array.isArray(parsed)) {
    throw new Error("Invalid personnel data.");
  }

  return parsed
    .filter((p): p is { role: unknown; name: unknown } => typeof p === "object" && p !== null)
    .map((p) => ({ role: String(p.role ?? "").trim(), name: String(p.name ?? "").trim() }))
    .filter((p) => p.role && p.name);
}

export async function createEvent(formData: FormData) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    throw new Error("Not authenticated.");
  }

  const type = formData.get("type");
  if (typeof type !== "string" || !(eventTypeEnum.enumValues as readonly string[]).includes(type)) {
    throw new Error("Select an event type.");
  }

  const title = requiredString(formData, "title", "a title");
  const startDate = requiredString(formData, "startDate", "a start date");
  const endDate = requiredString(formData, "endDate", "an end date");
  if (endDate < startDate) {
    throw new Error("End date can't be before the start date.");
  }

  const relatedEventIdRaw = formData.get("relatedEventId");
  const relatedEventId = typeof relatedEventIdRaw === "string" && relatedEventIdRaw ? Number(relatedEventIdRaw) : null;

  const notesRaw = formData.get("notes");
  const notes = typeof notesRaw === "string" && notesRaw.trim() ? notesRaw.trim() : null;

  await db.insert(events).values({
    type: type as (typeof eventTypeEnum.enumValues)[number],
    title,
    startDate,
    endDate,
    relatedEventId,
    notes,
  });

  revalidatePath("/expeditions");
}

// Edits a single Expedition event's sheet-mirrored fields and personnel.
// Works on sheet-synced rows too - note that the scheduled sync will
// overwrite code/basin/river/dates back to the sheet's values next time it
// runs, since it matches on sourceRowKey regardless of local edits.
export async function updateExpedition(formData: FormData) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    throw new Error("Not authenticated.");
  }

  const idRaw = formData.get("id");
  const id = typeof idRaw === "string" ? Number(idRaw) : NaN;
  if (!Number.isInteger(id)) {
    throw new Error("Missing expedition id.");
  }

  const startDate = requiredString(formData, "startDate", "a start date");
  const endDate = requiredString(formData, "endDate", "an end date");
  if (endDate < startDate) {
    throw new Error("End date can't be before the start date.");
  }

  const code = optionalString(formData, "code");
  const basin = optionalString(formData, "basin");
  const river = optionalString(formData, "river");
  const notes = optionalString(formData, "notes");
  const title = code || river || "Untitled expedition";
  const personnel = parsePersonnel(formData);

  const members = await db
    .select({ id: teamMembers.id, name: teamMembers.name, surname: teamMembers.surname })
    .from(teamMembers);
  const memberIdByFullName = new Map(members.map((m) => [`${m.name} ${m.surname}`.toLowerCase().trim(), m.id]));

  await db.transaction(async (tx) => {
    await tx
      .update(events)
      .set({ title, code, basin, river, startDate, endDate, notes, updatedAt: new Date() })
      .where(eq(events.id, id));

    await tx.delete(eventPersonnel).where(eq(eventPersonnel.eventId, id));

    if (personnel.length > 0) {
      await tx.insert(eventPersonnel).values(
        personnel.map((p) => ({
          eventId: id,
          role: p.role,
          rawName: p.name,
          teamMemberId: memberIdByFullName.get(p.name.toLowerCase().trim()) ?? null,
        }))
      );
    }
  });

  revalidatePath("/expeditions");
}

export async function deleteExpedition(formData: FormData) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    throw new Error("Not authenticated.");
  }

  const idRaw = formData.get("id");
  const id = typeof idRaw === "string" ? Number(idRaw) : NaN;
  if (!Number.isInteger(id)) {
    throw new Error("Missing expedition id.");
  }

  await db.delete(events).where(eq(events.id, id));

  revalidatePath("/expeditions");
}
