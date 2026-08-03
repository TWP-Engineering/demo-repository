"use server";

import { eq } from "drizzle-orm";
import { db } from "@/db";
import { vehicles, tyreLogs } from "@/db/schema";
import {
  TYRE_POSITION_LABELS,
  TYRE_CONDITION_OPTIONS,
  TYRE_TYPE_OPTIONS,
  TYRE_BRAND_OPTIONS,
} from "@/lib/tyres";

function requiredString(value: FormDataEntryValue | null): string {
  const s = typeof value === "string" ? value.trim() : "";
  if (!s) throw new Error("Missing required field.");
  return s;
}

type TyreLogInput = {
  position: string;
  size: string;
  type: string;
  brand: string;
  condition: string;
};

function isValidTyreInput(value: unknown): value is TyreLogInput {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.position === "string" &&
    (TYRE_POSITION_LABELS as readonly string[]).includes(v.position) &&
    typeof v.size === "string" &&
    v.size.trim().length > 0 &&
    typeof v.type === "string" &&
    (TYRE_TYPE_OPTIONS as readonly string[]).includes(v.type) &&
    typeof v.brand === "string" &&
    (TYRE_BRAND_OPTIONS as readonly string[]).includes(v.brand) &&
    typeof v.condition === "string" &&
    (TYRE_CONDITION_OPTIONS as readonly string[]).includes(v.condition)
  );
}

export async function submitTyreLog(formData: FormData) {
  const vehicleId = Number(formData.get("vehicleId"));
  const driverName = requiredString(formData.get("driverName"));
  const tyresRaw = formData.get("tyres");

  if (!Number.isInteger(vehicleId)) {
    throw new Error("Choose a vehicle.");
  }

  let tyres: unknown;
  try {
    tyres = typeof tyresRaw === "string" ? JSON.parse(tyresRaw) : null;
  } catch {
    throw new Error("Invalid tyre data.");
  }

  if (!Array.isArray(tyres) || tyres.length === 0) {
    throw new Error("Log at least one tyre.");
  }
  if (!tyres.every(isValidTyreInput)) {
    throw new Error("Invalid tyre entry.");
  }

  const [vehicle] = await db
    .select({ id: vehicles.id })
    .from(vehicles)
    .where(eq(vehicles.id, vehicleId));
  if (!vehicle) {
    throw new Error("Vehicle not found.");
  }

  const loggedDate = new Date().toISOString().slice(0, 10);

  await db.insert(tyreLogs).values(
    tyres.map((tyre) => ({
      vehicleId,
      driverName,
      loggedDate,
      position: tyre.position,
      size: tyre.size.trim(),
      tyreType: tyre.type,
      brand: tyre.brand,
      condition: tyre.condition,
    }))
  );
}
