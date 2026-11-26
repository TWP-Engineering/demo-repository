"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { eq, and } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { events, eventPersonnel, eventTypeEnum } from "@/db/expeditions-schema";
import { teamMembers } from "@/db/schema";

async function requireAdmin() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session || session.user.role !== "admin") {
    throw new Error("Not authorized.");
  }
}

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

function optionalInt(formData: FormData, field: string): number | null {
  const value = formData.get(field);
  if (typeof value !== "string" || !value.trim()) return null;
  const n = Number(value.trim());
  return Number.isFinite(n) ? Math.trunc(n) : null;
}

function optionalBool(formData: FormData, field: string): boolean | null {
  const value = formData.get(field);
  if (value === "true") return true;
  if (value === "false") return false;
  return null;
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

function todayDateString(): string {
  return new Date().toISOString().slice(0, 10);
}

export async function createEvent(formData: FormData) {
  await requireAdmin();

  const type = formData.get("type");
  if (typeof type !== "string" || !(eventTypeEnum.enumValues as readonly string[]).includes(type)) {
    throw new Error("Select an event type.");
  }

  const code = optionalString(formData, "code");
  const basin = optionalString(formData, "basin");
  const river = optionalString(formData, "river");
  const color = type === "Expedition" ? optionalString(formData, "color") : null;
  const sendAutomatedEmails = type === "Expedition" && formData.get("sendAutomatedEmails") === "true";

  // None of these are required from the user - fall back to sensible
  // defaults so a quick, mostly-blank entry can still be saved and edited
  // later, the same way a sheet-synced row can be incomplete.
  const title = optionalString(formData, "title") ?? code ?? river ?? "Untitled event";
  const startDate = optionalString(formData, "startDate") ?? todayDateString();
  const endDate = optionalString(formData, "endDate") ?? startDate;
  if (endDate < startDate) {
    throw new Error("End date can't be before the start date.");
  }

  const relatedEventIdRaw = formData.get("relatedEventId");
  const relatedEventId = typeof relatedEventIdRaw === "string" && relatedEventIdRaw ? Number(relatedEventIdRaw) : null;

  const notes = optionalString(formData, "notes");
  const personnel = parsePersonnel(formData);

  await db.transaction(async (tx) => {
    const [created] = await tx
      .insert(events)
      .values({
        type: type as (typeof eventTypeEnum.enumValues)[number],
        title,
        code,
        basin,
        river,
        color,
        startDate,
        endDate,
        relatedEventId,
        notes,
        sendAutomatedEmails,
      })
      .returning({ id: events.id });

    if (personnel.length > 0) {
      const members = await tx
        .select({ id: teamMembers.id, name: teamMembers.name, surname: teamMembers.surname })
        .from(teamMembers);
      const memberIdByFullName = new Map(members.map((m) => [`${m.name} ${m.surname}`.toLowerCase().trim(), m.id]));

      await tx.insert(eventPersonnel).values(
        personnel.map((p) => ({
          eventId: created.id,
          role: p.role,
          rawName: p.name,
          teamMemberId: memberIdByFullName.get(p.name.toLowerCase().trim()) ?? null,
        }))
      );
    }
  });

  revalidatePath("/expeditions");
}

// Edits a single Expedition event's sheet-mirrored fields and personnel.
// Works on sheet-synced rows too - note that the scheduled sync will
// overwrite code/basin/river/dates back to the sheet's values next time it
// runs, since it matches on sourceRowKey regardless of local edits.
export async function updateExpedition(formData: FormData) {
  await requireAdmin();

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
  const color = optionalString(formData, "color");
  const notes = optionalString(formData, "notes");
  const sendAutomatedEmails = formData.get("sendAutomatedEmails") === "true";
  const title = code || river || "Untitled expedition";
  const personnel = parsePersonnel(formData);

  const category = optionalString(formData, "category");
  const country = optionalString(formData, "country");
  const status = optionalString(formData, "status");
  const priorityRanking = optionalString(formData, "priorityRanking");
  const estimatedDistance = optionalString(formData, "estimatedDistance");
  const typicalSeasonality = optionalString(formData, "typicalSeasonality");
  const waterReliability = optionalString(formData, "waterReliability");
  const feasiblePeriod = optionalString(formData, "feasiblePeriod");
  const optimalPeriod = optionalString(formData, "optimalPeriod");
  const riverHabitat = optionalString(formData, "riverHabitat");
  const watercraft = optionalString(formData, "watercraft");
  const wildlifeRating = optionalString(formData, "wildlifeRating");
  const maxAllocatedDays = optionalInt(formData, "maxAllocatedDays");
  const permitsPermissions = optionalBool(formData, "permitsPermissions");
  const prepPackDays = optionalInt(formData, "prepPackDays");
  const riverJustification = optionalString(formData, "riverJustification");
  const strategicReason = optionalString(formData, "strategicReason");
  const riverRecceDocuments = optionalString(formData, "riverRecceDocuments");
  const storytellingImportance = optionalString(formData, "storytellingImportance");

  const members = await db
    .select({ id: teamMembers.id, name: teamMembers.name, surname: teamMembers.surname })
    .from(teamMembers);
  const memberIdByFullName = new Map(members.map((m) => [`${m.name} ${m.surname}`.toLowerCase().trim(), m.id]));

  await db.transaction(async (tx) => {
    await tx
      .update(events)
      .set({
        title,
        code,
        basin,
        river,
        color,
        startDate,
        endDate,
        notes,
        category,
        country,
        status,
        priorityRanking,
        estimatedDistance,
        typicalSeasonality,
        waterReliability,
        feasiblePeriod,
        optimalPeriod,
        riverHabitat,
        watercraft,
        wildlifeRating,
        maxAllocatedDays,
        permitsPermissions,
        prepPackDays,
        riverJustification,
        strategicReason,
        riverRecceDocuments,
        storytellingImportance,
        sendAutomatedEmails,
        updatedAt: new Date(),
      })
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
  await requireAdmin();

  const idRaw = formData.get("id");
  const id = typeof idRaw === "string" ? Number(idRaw) : NaN;
  if (!Number.isInteger(id)) {
    throw new Error("Missing expedition id.");
  }

  await db.delete(events).where(eq(events.id, id));

  revalidatePath("/expeditions");
}

// Pulls one person off one event, without touching the rest of its
// roster - used from the double-booking conflict banner, where re-opening
// the full Edit dialog just to drop one name is more friction than the fix
// warrants. eventPersonnel has no own id exposed to the client; (eventId,
// role) is unique per event (see expeditions-schema.ts) and is what the
// conflict banner already has on hand.
export async function removeEventPersonnel(formData: FormData) {
  await requireAdmin();

  const eventIdRaw = formData.get("eventId");
  const eventId = typeof eventIdRaw === "string" ? Number(eventIdRaw) : NaN;
  if (!Number.isInteger(eventId)) {
    throw new Error("Missing event id.");
  }
  const role = requiredString(formData, "role", "the role");

  await db.delete(eventPersonnel).where(and(eq(eventPersonnel.eventId, eventId), eq(eventPersonnel.role, role)));

  revalidatePath("/expeditions");
}
