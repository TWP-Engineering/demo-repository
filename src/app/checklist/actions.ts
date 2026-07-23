"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { expeditionChecklists, vehicles } from "@/db/schema";
import { recordMileageAndRefreshVehicle } from "@/lib/mileage";

function optionalString(value: FormDataEntryValue | null): string | null {
  return typeof value === "string" && value.trim() !== "" ? value.trim() : null;
}

function optionalDate(value: FormDataEntryValue | null): string | null {
  return typeof value === "string" && value.trim() !== "" ? value : null;
}

function optionalInt(value: FormDataEntryValue | null): number | null {
  if (typeof value !== "string" || value.trim() === "") return null;
  const parsed = Number(value);
  return Number.isInteger(parsed) ? parsed : null;
}

export async function submitExpeditionChecklist(formData: FormData) {
  const vehicleId = Number(formData.get("vehicleId"));
  const driverName = optionalString(formData.get("driverName"));
  const postExpeditionDate = optionalDate(formData.get("postExpeditionDate"));
  const postMileage = optionalInt(formData.get("postMileage"));

  if (!Number.isInteger(vehicleId)) {
    throw new Error("Choose a vehicle.");
  }
  if (!driverName) {
    throw new Error("Enter the driver's name.");
  }
  if (!postExpeditionDate) {
    throw new Error("Enter the date the vehicle was returned.");
  }
  if (postMileage == null || postMileage < 0) {
    throw new Error("Enter a valid return mileage.");
  }

  const [vehicle] = await db
    .select({ id: vehicles.id })
    .from(vehicles)
    .where(eq(vehicles.id, vehicleId));
  if (!vehicle) {
    throw new Error("Vehicle not found.");
  }

  await db.transaction(async (tx) => {
    await tx.insert(expeditionChecklists).values({
      vehicleId,
      driverName,
      expeditionName: optionalString(formData.get("expeditionName")),
      preExpeditionDate: optionalDate(formData.get("preExpeditionDate")),
      preMileage: optionalInt(formData.get("preMileage")),
      preIbdfValidUntil: optionalDate(formData.get("preIbdfValidUntil")),
      postExpeditionDate,
      postMileage,
      postIbdfValidUntil: optionalDate(formData.get("postIbdfValidUntil")),
    });

    await recordMileageAndRefreshVehicle(tx, {
      vehicleId,
      mileage: postMileage,
      source: "App Checklist",
      dateRecorded: new Date(postExpeditionDate),
    });
  });

  revalidatePath("/dashboard");
}
