"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { db } from "@/db";
import {
  vehicleChecklists,
  vehicleChecklistItems,
  vehicleChecklistPhotos,
  toolkitChecklists,
  toolkitChecklistItems,
  toolkitChecklistPhotos,
  vehicles,
  checklistTypeEnum,
} from "@/db/schema";
import { recordMileageAndRefreshVehicle } from "@/lib/mileage";
import { s3, S3_BUCKET } from "@/lib/s3";
import {
  VEHICLE_CHECKLIST_SECTIONS,
  TRAILER_SECTIONS,
  checklistItemFieldName,
  resolveItemLabel,
} from "@/lib/vehicle-checklist-items";
import {
  TOOLKIT_CHECKLIST_SECTIONS,
  resolveToolkitItemLabel,
} from "@/lib/toolkit-checklist-items";
import { getFlaggedItems, sendChecklistAlertEmail } from "@/lib/checklist-alerts";
import { checkAndSendServiceDueAlert } from "@/lib/fleet-alerts";
import { formatDisplayDate } from "@/lib/utils";

function optionalString(value: FormDataEntryValue | null): string | null {
  return typeof value === "string" && value.trim() !== "" ? value.trim() : null;
}

function requiredString(value: FormDataEntryValue | null): string {
  const s = optionalString(value);
  if (!s) throw new Error("Missing required field.");
  return s;
}

async function uploadChecklistPhotos(
  formData: FormData,
  keyPrefix: string
): Promise<{ fileKey: string; fileName: string }[]> {
  const files = formData
    .getAll("photos")
    .filter((f): f is File => f instanceof File && f.size > 0);

  return Promise.all(
    files.map(async (file, index) => {
      const ext = file.name.includes(".") ? file.name.split(".").pop() : null;
      const fileKey = `${keyPrefix}/photo-${Date.now()}-${index}${ext ? `.${ext}` : ""}`;
      const buffer = Buffer.from(await file.arrayBuffer());
      await s3.send(
        new PutObjectCommand({
          Bucket: S3_BUCKET,
          Key: fileKey,
          Body: buffer,
          ContentType: file.type || "application/octet-stream",
        })
      );
      return { fileKey, fileName: file.name };
    })
  );
}

export async function submitVehicleChecklist(formData: FormData) {
  const vehicleId = Number(formData.get("vehicleId"));
  const driverName = requiredString(formData.get("driverName"));
  const currentLocation = optionalString(formData.get("currentLocation"));
  const tripName = optionalString(formData.get("tripName"));
  const checklistTypeRaw = formData.get("checklistType");
  const mileage = Number(formData.get("mileage"));
  const checklistDate = requiredString(formData.get("checklistDate"));
  const towingTrailer = formData.get("towingTrailer") === "true";
  const trailerIdRaw = towingTrailer ? Number(formData.get("trailerId")) : NaN;
  const trailerId = Number.isInteger(trailerIdRaw) ? trailerIdRaw : null;
  const damagesNotes = optionalString(formData.get("damagesNotes"));
  const signatureName = optionalString(formData.get("signatureName"));

  if (!Number.isInteger(vehicleId)) {
    throw new Error("Choose a vehicle.");
  }
  if (
    typeof checklistTypeRaw !== "string" ||
    !(checklistTypeEnum.enumValues as readonly string[]).includes(checklistTypeRaw)
  ) {
    throw new Error("Choose a checklist type.");
  }
  if (!Number.isInteger(mileage) || mileage < 0) {
    throw new Error("Enter a valid mileage.");
  }

  const [vehicle] = await db
    .select({ id: vehicles.id, registrationNumber: vehicles.registrationNumber })
    .from(vehicles)
    .where(eq(vehicles.id, vehicleId));
  if (!vehicle) {
    throw new Error("Vehicle not found.");
  }

  const trailer = trailerId
    ? (
        await db
          .select({ registrationNumber: vehicles.registrationNumber })
          .from(vehicles)
          .where(eq(vehicles.id, trailerId))
      )[0]
    : null;

  const sections = towingTrailer
    ? [...VEHICLE_CHECKLIST_SECTIONS, ...TRAILER_SECTIONS]
    : VEHICLE_CHECKLIST_SECTIONS;
  const items = sections.flatMap((section) => section.items);

  const itemRows = await Promise.all(
    items.map(async (item) => {
      const checked = formData.get(checklistItemFieldName(item.key, "checked")) === "on";
      const comment = optionalString(formData.get(checklistItemFieldName(item.key, "comment")));

      let photoKey: string | null = null;
      let photoName: string | null = null;

      if (item.photo) {
        const file = formData.get(checklistItemFieldName(item.key, "photo"));
        if (file instanceof File && file.size > 0) {
          const ext = file.name.includes(".") ? file.name.split(".").pop() : null;
          photoKey = `vehicle-checklists/${vehicleId}/${item.key}-${Date.now()}${ext ? `.${ext}` : ""}`;
          const buffer = Buffer.from(await file.arrayBuffer());
          await s3.send(
            new PutObjectCommand({
              Bucket: S3_BUCKET,
              Key: photoKey,
              Body: buffer,
              ContentType: file.type || "application/octet-stream",
            })
          );
          photoName = file.name;
        }
      }

      return {
        itemKey: item.key,
        checked,
        comment,
        photoKey,
        photoName,
      };
    })
  );

  const generalPhotoRows = await uploadChecklistPhotos(formData, `vehicle-checklists/${vehicleId}`);

  await db.transaction(async (tx) => {
    const [checklist] = await tx
      .insert(vehicleChecklists)
      .values({
        vehicleId,
        driverName,
        currentLocation,
        tripName,
        checklistType: checklistTypeRaw as (typeof checklistTypeEnum.enumValues)[number],
        mileage,
        checklistDate,
        towingTrailer,
        trailerId,
        damagesNotes,
        signatureName,
      })
      .returning({ id: vehicleChecklists.id });

    await tx.insert(vehicleChecklistItems).values(
      itemRows.map((row) => ({
        checklistId: checklist.id,
        ...row,
      }))
    );

    if (generalPhotoRows.length > 0) {
      await tx.insert(vehicleChecklistPhotos).values(
        generalPhotoRows.map((row) => ({
          checklistId: checklist.id,
          ...row,
        }))
      );
    }

    await recordMileageAndRefreshVehicle(tx, {
      vehicleId,
      mileage,
      source: "App Checklist",
      dateRecorded: new Date(checklistDate),
    });

    await tx
      .update(vehicles)
      .set({
        landSupportName: driverName,
        ...(currentLocation ? { currentLocation } : {}),
        updatedAt: new Date(),
      })
      .where(eq(vehicles.id, vehicleId));

    if (trailerId && currentLocation) {
      await tx
        .update(vehicles)
        .set({ currentLocation, updatedAt: new Date() })
        .where(eq(vehicles.id, trailerId));
    }
  });

  await sendChecklistAlertEmail({
    registrationNumber: vehicle.registrationNumber,
    checklistLabel: `Vehicle Checklist (${checklistTypeRaw})`,
    driverName,
    checklistDate: formatDisplayDate(checklistDate),
    tripName,
    towingTrailerRegistration: trailer?.registrationNumber ?? null,
    flaggedItems: getFlaggedItems(itemRows, (key) =>
      resolveItemLabel(key, checklistTypeRaw)
    ),
    notesLabel: "Damages/Defects",
    notesText: damagesNotes,
  });

  await checkAndSendServiceDueAlert(vehicleId);

  revalidatePath("/dashboard");
}

export async function submitToolkitChecklist(formData: FormData) {
  const vehicleId = Number(formData.get("vehicleId"));
  const driverName = requiredString(formData.get("driverName"));
  const checklistDate = requiredString(formData.get("checklistDate"));
  const notes = optionalString(formData.get("notes"));

  if (!Number.isInteger(vehicleId)) {
    throw new Error("Choose a vehicle.");
  }

  const [vehicle] = await db
    .select({ id: vehicles.id, registrationNumber: vehicles.registrationNumber })
    .from(vehicles)
    .where(eq(vehicles.id, vehicleId));
  if (!vehicle) {
    throw new Error("Vehicle not found.");
  }

  const items = TOOLKIT_CHECKLIST_SECTIONS.flatMap((section) => section.items);
  const itemRows = items.map((item) => ({
    itemKey: item.key,
    checked: formData.get(checklistItemFieldName(item.key, "checked")) === "on",
    comment: optionalString(formData.get(checklistItemFieldName(item.key, "comment"))),
  }));

  const generalPhotoRows = await uploadChecklistPhotos(formData, `toolkit-checklists/${vehicleId}`);

  await db.transaction(async (tx) => {
    const [checklist] = await tx
      .insert(toolkitChecklists)
      .values({ vehicleId, driverName, checklistDate, notes })
      .returning({ id: toolkitChecklists.id });

    await tx.insert(toolkitChecklistItems).values(
      itemRows.map((row) => ({
        checklistId: checklist.id,
        ...row,
      }))
    );

    if (generalPhotoRows.length > 0) {
      await tx.insert(toolkitChecklistPhotos).values(
        generalPhotoRows.map((row) => ({
          checklistId: checklist.id,
          ...row,
        }))
      );
    }
  });

  await sendChecklistAlertEmail({
    registrationNumber: vehicle.registrationNumber,
    checklistLabel: "Toolkit Checklist",
    driverName,
    checklistDate: formatDisplayDate(checklistDate),
    flaggedItems: getFlaggedItems(itemRows, resolveToolkitItemLabel),
    notesLabel: "Notes",
    notesText: notes,
  });

  revalidatePath("/dashboard");
}
