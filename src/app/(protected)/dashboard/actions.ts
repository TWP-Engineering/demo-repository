"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { and, eq, inArray } from "drizzle-orm";
import { PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import {
  vehicleDocuments,
  documentTypeEnum,
  serviceLogs,
  serviceInvoiceTypeEnum,
  vehicles,
  assetTypeEnum,
  vehicleChecklists,
  checklistTypeEnum,
  vehicleChecklistItems,
  toolkitChecklists,
  vehicleIssues,
} from "@/db/schema";
import { s3, S3_BUCKET } from "@/lib/s3";
import { recordMileageAndRefreshVehicle, removeChecklistMileageAndRefreshVehicle } from "@/lib/mileage";
import { checkAndSendServiceDueAlert } from "@/lib/fleet-alerts";
import { refreshLatestDriverAndLocation } from "@/lib/latest-driver-location";
import { mileageRangeError } from "@/lib/mileage-validation";
import { TYRE_LOCATION_OPTIONS } from "@/lib/tyres";

function slugify(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

export async function addFleetAsset(formData: FormData) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    throw new Error("Not authenticated.");
  }

  const assetType = formData.get("assetType");
  const registrationNumber = formData.get("registrationNumber");
  const primaryDescription = formData.get("makeModel");
  const callsign = formData.get("callsign");

  if (
    typeof assetType !== "string" ||
    !(assetTypeEnum.enumValues as readonly string[]).includes(assetType)
  ) {
    throw new Error("Invalid asset type.");
  }
  if (typeof registrationNumber !== "string" || !registrationNumber.trim()) {
    throw new Error("Enter a registration number.");
  }
  if (typeof primaryDescription !== "string" || !primaryDescription.trim()) {
    throw new Error(
      assetType === "Vehicle" ? "Enter a make/model." : "Enter a purpose."
    );
  }

  const values =
    assetType === "Trailer"
      ? {
          assetType: "Trailer" as const,
          registrationNumber: registrationNumber.trim(),
          makeModel: primaryDescription.trim(),
          equipment: primaryDescription.trim(),
        }
      : {
          assetType: "Vehicle" as const,
          registrationNumber: registrationNumber.trim(),
          makeModel: primaryDescription.trim(),
          callsign:
            typeof callsign === "string" && callsign.trim()
              ? callsign.trim()
              : null,
        };

  try {
    await db.insert(vehicles).values(values);
  } catch (err) {
    if (
      err instanceof Error &&
      "cause" in err &&
      typeof err.cause === "object" &&
      err.cause !== null &&
      "code" in err.cause &&
      err.cause.code === "23505"
    ) {
      throw new Error(
        "A vehicle or trailer with that registration number or callsign already exists."
      );
    }
    throw err;
  }

  revalidatePath("/dashboard");
  revalidatePath("/checklist");
}

export async function archiveFleetAsset(vehicleId: number) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    throw new Error("Not authenticated.");
  }
  if (!Number.isInteger(vehicleId)) {
    throw new Error("Invalid vehicle.");
  }

  await db
    .update(vehicles)
    .set({ archivedAt: new Date(), updatedAt: new Date() })
    .where(eq(vehicles.id, vehicleId));

  revalidatePath("/dashboard");
  revalidatePath("/checklist");
}

export async function restoreFleetAsset(vehicleId: number) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    throw new Error("Not authenticated.");
  }
  if (!Number.isInteger(vehicleId)) {
    throw new Error("Invalid vehicle.");
  }

  await db
    .update(vehicles)
    .set({ archivedAt: null, updatedAt: new Date() })
    .where(eq(vehicles.id, vehicleId));

  revalidatePath("/dashboard");
  revalidatePath("/checklist");
}

export async function updateVehicleLocation(vehicleId: number, location: string) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    throw new Error("Not authenticated.");
  }
  if (!Number.isInteger(vehicleId)) {
    throw new Error("Invalid vehicle.");
  }
  const trimmed = location.trim();
  if (!trimmed) {
    throw new Error("Enter a location.");
  }

  await db
    .update(vehicles)
    .set({ currentLocation: trimmed, updatedAt: new Date() })
    .where(eq(vehicles.id, vehicleId));

  revalidatePath("/dashboard");
}

export async function updateVehicleDriver(vehicleId: number, driverName: string) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    throw new Error("Not authenticated.");
  }
  if (!Number.isInteger(vehicleId)) {
    throw new Error("Invalid vehicle.");
  }
  const trimmed = driverName.trim();
  if (!trimmed) {
    throw new Error("Enter a driver name.");
  }
  if (trimmed.length > 100) {
    throw new Error("Driver name is too long.");
  }

  await db
    .update(vehicles)
    .set({ landSupportName: trimmed, updatedAt: new Date() })
    .where(eq(vehicles.id, vehicleId));

  revalidatePath("/dashboard");
}

// "Park" on the Fleet Overview's on-expedition lists: marks a vehicle/trailer
// as back even though its open Pre-Expedition checklist has no Post. Its next
// Pre-Expedition checklist puts it back on expedition (see assetsOnExpedition).
export async function parkFleetAsset(vehicleId: number) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    throw new Error("Not authenticated.");
  }
  if (!Number.isInteger(vehicleId)) {
    throw new Error("Invalid vehicle.");
  }

  await db
    .update(vehicles)
    .set({ parkedAt: new Date(), updatedAt: new Date() })
    .where(eq(vehicles.id, vehicleId));

  revalidatePath("/dashboard");
}

// Staff correction of a submitted vehicle checklist's type and trip name -
// these decide which vehicles/trailers count as "on expedition" and how Trip
// History pairs Pre and Post checklists. Mileage and date are deliberately not
// editable here: mileage history and the delete rollback depend on them.
export async function updateChecklistDetails(
  checklistId: number,
  details: { checklistType: string; tripName: string }
) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    throw new Error("Not authenticated.");
  }
  if (!Number.isInteger(checklistId)) {
    throw new Error("Invalid checklist.");
  }
  if (!(checklistTypeEnum.enumValues as readonly string[]).includes(details.checklistType)) {
    throw new Error("Choose Pre-Expedition or Post-Expedition.");
  }
  const tripName = details.tripName.trim();
  if (!tripName) {
    throw new Error("Enter the trip name.");
  }
  if (tripName.length > 200) {
    throw new Error("Trip name is too long.");
  }

  const updated = await db
    .update(vehicleChecklists)
    .set({
      checklistType: details.checklistType as (typeof checklistTypeEnum.enumValues)[number],
      tripName,
    })
    .where(eq(vehicleChecklists.id, checklistId))
    .returning({ id: vehicleChecklists.id });
  if (updated.length === 0) {
    throw new Error("Checklist not found.");
  }

  revalidatePath("/dashboard");
}

export async function uploadVehicleDocument(formData: FormData) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    throw new Error("Not authenticated.");
  }

  const vehicleId = Number(formData.get("vehicleId"));
  const documentType = formData.get("documentType");
  const file = formData.get("file");

  if (!Number.isInteger(vehicleId)) {
    throw new Error("Invalid vehicle.");
  }
  if (
    typeof documentType !== "string" ||
    !(documentTypeEnum.enumValues as readonly string[]).includes(documentType)
  ) {
    throw new Error("Invalid document type.");
  }
  if (!(file instanceof File) || file.size === 0) {
    throw new Error("No file provided.");
  }

  const ext = file.name.includes(".") ? file.name.split(".").pop() : null;
  const fileKey = `vehicles/${vehicleId}/${slugify(documentType)}${ext ? `.${ext}` : ""}`;

  const buffer = Buffer.from(await file.arrayBuffer());
  await s3.send(
    new PutObjectCommand({
      Bucket: S3_BUCKET,
      Key: fileKey,
      Body: buffer,
      ContentType: file.type || "application/octet-stream",
    })
  );

  await db
    .insert(vehicleDocuments)
    .values({
      vehicleId,
      documentType: documentType as (typeof documentTypeEnum.enumValues)[number],
      fileKey,
      fileName: file.name,
    })
    .onConflictDoUpdate({
      target: [vehicleDocuments.vehicleId, vehicleDocuments.documentType],
      set: {
        fileKey,
        fileName: file.name,
        uploadedAt: new Date(),
      },
    });

  revalidatePath("/dashboard");
}

export async function updateLicenseDisc(formData: FormData) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    throw new Error("Not authenticated.");
  }

  const vehicleId = Number(formData.get("vehicleId"));
  const expiryDate = formData.get("expiryDate");
  const file = formData.get("file");

  if (!Number.isInteger(vehicleId)) {
    throw new Error("Invalid vehicle.");
  }
  if (typeof expiryDate !== "string" || !expiryDate) {
    throw new Error("Enter the new expiry date.");
  }
  if (!(file instanceof File) || file.size === 0) {
    throw new Error("No file provided.");
  }

  const documentType: (typeof documentTypeEnum.enumValues)[number] = "License Disc";
  const ext = file.name.includes(".") ? file.name.split(".").pop() : null;
  const fileKey = `vehicles/${vehicleId}/${slugify(documentType)}${ext ? `.${ext}` : ""}`;

  const buffer = Buffer.from(await file.arrayBuffer());
  await s3.send(
    new PutObjectCommand({
      Bucket: S3_BUCKET,
      Key: fileKey,
      Body: buffer,
      ContentType: file.type || "application/octet-stream",
    })
  );

  await db.transaction(async (tx) => {
    await tx
      .insert(vehicleDocuments)
      .values({ vehicleId, documentType, fileKey, fileName: file.name })
      .onConflictDoUpdate({
        target: [vehicleDocuments.vehicleId, vehicleDocuments.documentType],
        set: {
          fileKey,
          fileName: file.name,
          uploadedAt: new Date(),
        },
      });

    await tx
      .update(vehicles)
      .set({ licenseDiscExpiry: expiryDate, updatedAt: new Date() })
      .where(eq(vehicles.id, vehicleId));
  });

  revalidatePath("/dashboard");
}

export async function updateTyres(formData: FormData) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    throw new Error("Not authenticated.");
  }

  const vehicleId = Number(formData.get("vehicleId"));
  const tyreLocation = formData.get("tyreLocation");
  const tyreCondition = formData.get("tyreCondition");
  const tyreType = formData.get("tyreType");
  const tyreBrand = formData.get("tyreBrand");

  if (!Number.isInteger(vehicleId)) {
    throw new Error("Invalid vehicle.");
  }
  if (
    typeof tyreLocation !== "string" ||
    !TYRE_LOCATION_OPTIONS.includes(tyreLocation as (typeof TYRE_LOCATION_OPTIONS)[number])
  ) {
    throw new Error("Select the tyre location.");
  }
  if (typeof tyreCondition !== "string" || !tyreCondition.trim()) {
    throw new Error("Select the tyre condition.");
  }
  if (typeof tyreType !== "string" || !tyreType.trim()) {
    throw new Error("Enter the tyre type.");
  }
  if (typeof tyreBrand !== "string" || !tyreBrand.trim()) {
    throw new Error("Enter the tyre brand.");
  }

  const today = new Date().toISOString().slice(0, 10);
  const values = {
    condition: tyreCondition.trim(),
    type: tyreType.trim(),
    brand: tyreBrand.trim(),
    date: today,
  };

  const updateSet: Partial<typeof vehicles.$inferInsert> = { updatedAt: new Date() };
  if (tyreLocation === "Front" || tyreLocation === "All") {
    updateSet.frontTyreCondition = values.condition;
    updateSet.frontTyreType = values.type;
    updateSet.frontTyreBrand = values.brand;
    updateSet.frontTyresChangedDate = values.date;
  }
  if (tyreLocation === "Rear" || tyreLocation === "All") {
    updateSet.rearTyreCondition = values.condition;
    updateSet.rearTyreType = values.type;
    updateSet.rearTyreBrand = values.brand;
    updateSet.rearTyresChangedDate = values.date;
  }

  await db.update(vehicles).set(updateSet).where(eq(vehicles.id, vehicleId));

  revalidatePath("/dashboard");
}

export async function uploadServiceInvoice(formData: FormData) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    throw new Error("Not authenticated.");
  }

  const vehicleId = Number(formData.get("vehicleId"));
  const mileage = Number(formData.get("mileage"));
  const invoiceType = formData.get("invoiceType");
  const invoiceAge = formData.get("invoiceAge");
  const file = formData.get("file");

  if (!Number.isInteger(vehicleId)) {
    throw new Error("Invalid vehicle.");
  }
  if (!Number.isInteger(mileage) || mileage < 0) {
    throw new Error("Invalid odometer reading.");
  }
  if (
    typeof invoiceType !== "string" ||
    !(serviceInvoiceTypeEnum.enumValues as readonly string[]).includes(invoiceType)
  ) {
    throw new Error("Select whether this invoice is for a service or a repair.");
  }
  if (invoiceAge !== "New" && invoiceAge !== "Old") {
    throw new Error("Select whether this is a new or an old invoice.");
  }
  const isNewInvoice = invoiceAge === "New";
  if (!(file instanceof File) || file.size === 0) {
    throw new Error("No file provided.");
  }
  // Old invoices are historical and expected to carry a lower mileage.
  if (isNewInvoice) {
    const [vehicle] = await db
      .select({ currentMileage: vehicles.currentMileage })
      .from(vehicles)
      .where(eq(vehicles.id, vehicleId));
    if (!vehicle) {
      throw new Error("Vehicle not found.");
    }
    const rangeError = mileageRangeError(mileage, vehicle.currentMileage);
    if (rangeError) {
      throw new Error(rangeError);
    }
  }

  const ext = file.name.includes(".") ? file.name.split(".").pop() : null;
  const fileKey = `vehicles/${vehicleId}/service-invoices/${Date.now()}${ext ? `.${ext}` : ""}`;

  const buffer = Buffer.from(await file.arrayBuffer());
  await s3.send(
    new PutObjectCommand({
      Bucket: S3_BUCKET,
      Key: fileKey,
      Body: buffer,
      ContentType: file.type || "application/octet-stream",
    })
  );

  await db.transaction(async (tx) => {
    const today = new Date().toISOString().slice(0, 10);

    await tx.insert(serviceLogs).values({
      vehicleId,
      serviceDate: today,
      mileageAtService: mileage,
      invoiceType: invoiceType as (typeof serviceInvoiceTypeEnum.enumValues)[number],
      fileKey,
      fileName: file.name,
    });

    if (isNewInvoice) {
      await recordMileageAndRefreshVehicle(tx, {
        vehicleId,
        mileage,
        source: "Service Invoice",
      });

      await tx
        .update(vehicles)
        .set({
          ...(invoiceType === "Service" ? { nextServiceDueMileage: mileage + 10000 } : {}),
          updatedAt: new Date(),
        })
        .where(eq(vehicles.id, vehicleId));
    }
  });

  await checkAndSendServiceDueAlert(vehicleId);

  revalidatePath("/dashboard");
}

export async function deleteServiceLogs(vehicleId: number, ids: number[]) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    throw new Error("Not authenticated.");
  }
  if (!Number.isInteger(vehicleId) || ids.length === 0) {
    throw new Error("No invoices selected.");
  }

  const scope = and(inArray(serviceLogs.id, ids), eq(serviceLogs.vehicleId, vehicleId));

  const logs = await db
    .select({ fileKey: serviceLogs.fileKey, serviceBookFileKey: serviceLogs.serviceBookFileKey })
    .from(serviceLogs)
    .where(scope);

  await db.delete(serviceLogs).where(scope);

  const fileKeys = logs.flatMap((log) => [log.fileKey, log.serviceBookFileKey]).filter(Boolean);
  await Promise.all(
    fileKeys.map((key) =>
      s3.send(new DeleteObjectCommand({ Bucket: S3_BUCKET, Key: key! }))
    )
  );

  revalidatePath("/dashboard");
}

export async function deleteChecklists(
  vehicleId: number,
  entries: { kind: "vehicle" | "toolkit"; id: number }[]
) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    throw new Error("Not authenticated.");
  }
  if (!Number.isInteger(vehicleId) || entries.length === 0) {
    throw new Error("No checklists selected.");
  }

  const vehicleChecklistIds = entries.filter((e) => e.kind === "vehicle").map((e) => e.id);
  const toolkitChecklistIds = entries.filter((e) => e.kind === "toolkit").map((e) => e.id);

  if (vehicleChecklistIds.length > 0) {
    const scope = and(
      inArray(vehicleChecklists.id, vehicleChecklistIds),
      eq(vehicleChecklists.vehicleId, vehicleId)
    );

    const photoItems = await db
      .select({ photoKey: vehicleChecklistItems.photoKey })
      .from(vehicleChecklistItems)
      .innerJoin(vehicleChecklists, eq(vehicleChecklistItems.checklistId, vehicleChecklists.id))
      .where(scope);

    await db.transaction(async (tx) => {
      const deleted = await tx
        .delete(vehicleChecklists)
        .where(scope)
        .returning({
          vehicleId: vehicleChecklists.vehicleId,
          mileage: vehicleChecklists.mileage,
          checklistDate: vehicleChecklists.checklistDate,
          trailerId: vehicleChecklists.trailerId,
          driverName: vehicleChecklists.driverName,
          currentLocation: vehicleChecklists.currentLocation,
        });

      // Vehicle/trailer id -> driver names and locations the deleted checklists set on it.
      const affected = new Map<number, { deletedDrivers: string[]; deletedLocations: string[] }>();
      for (const checklist of deleted) {
        await removeChecklistMileageAndRefreshVehicle(tx, checklist);

        for (const id of [checklist.vehicleId, checklist.trailerId]) {
          if (id === null) continue;
          const set = affected.get(id) ?? { deletedDrivers: [], deletedLocations: [] };
          set.deletedDrivers.push(checklist.driverName);
          if (checklist.currentLocation !== null) set.deletedLocations.push(checklist.currentLocation);
          affected.set(id, set);
        }
      }

      for (const [id, deletedValues] of affected) {
        await refreshLatestDriverAndLocation(tx, id, deletedValues);
      }
    });

    await Promise.all(
      photoItems
        .filter((item) => item.photoKey)
        .map((item) =>
          s3.send(new DeleteObjectCommand({ Bucket: S3_BUCKET, Key: item.photoKey! }))
        )
    );
  }

  if (toolkitChecklistIds.length > 0) {
    await db
      .delete(toolkitChecklists)
      .where(
        and(
          inArray(toolkitChecklists.id, toolkitChecklistIds),
          eq(toolkitChecklists.vehicleId, vehicleId)
        )
      );
  }

  revalidatePath("/dashboard");
}

export async function resolveVehicleIssues(vehicleId: number, ids: number[]) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    throw new Error("Not authenticated.");
  }
  if (!Number.isInteger(vehicleId) || ids.length === 0) {
    throw new Error("No issues selected.");
  }

  await db
    .update(vehicleIssues)
    .set({ resolvedAt: new Date() })
    .where(and(inArray(vehicleIssues.id, ids), eq(vehicleIssues.vehicleId, vehicleId)));

  revalidatePath("/dashboard");
}

export async function resolveChecklistItems(itemIds: number[]) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    throw new Error("Not authenticated.");
  }
  if (itemIds.length === 0) {
    throw new Error("No issues selected.");
  }

  await db
    .update(vehicleChecklistItems)
    .set({ resolvedAt: new Date() })
    .where(inArray(vehicleChecklistItems.id, itemIds));

  revalidatePath("/dashboard");
}

export async function restoreVehicleIssues(vehicleId: number, ids: number[]) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    throw new Error("Not authenticated.");
  }
  if (!Number.isInteger(vehicleId) || ids.length === 0) {
    throw new Error("No issues selected.");
  }

  await db
    .update(vehicleIssues)
    .set({ resolvedAt: null })
    .where(and(inArray(vehicleIssues.id, ids), eq(vehicleIssues.vehicleId, vehicleId)));

  revalidatePath("/dashboard");
}

export async function restoreChecklistItems(itemIds: number[]) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    throw new Error("Not authenticated.");
  }
  if (itemIds.length === 0) {
    throw new Error("No issues selected.");
  }

  await db
    .update(vehicleChecklistItems)
    .set({ resolvedAt: null })
    .where(inArray(vehicleChecklistItems.id, itemIds));

  revalidatePath("/dashboard");
}
