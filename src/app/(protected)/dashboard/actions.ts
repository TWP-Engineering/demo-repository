"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { vehicleDocuments, documentTypeEnum, serviceLogs, vehicles } from "@/db/schema";
import { s3, S3_BUCKET } from "@/lib/s3";
import { recordMileageAndRefreshVehicle } from "@/lib/mileage";

function slugify(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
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

export async function uploadServiceInvoice(formData: FormData) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    throw new Error("Not authenticated.");
  }

  const vehicleId = Number(formData.get("vehicleId"));
  const mileage = Number(formData.get("mileage"));
  const file = formData.get("file");

  if (!Number.isInteger(vehicleId)) {
    throw new Error("Invalid vehicle.");
  }
  if (!Number.isInteger(mileage) || mileage < 0) {
    throw new Error("Invalid odometer reading.");
  }
  if (!(file instanceof File) || file.size === 0) {
    throw new Error("No file provided.");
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
      fileKey,
      fileName: file.name,
    });

    await recordMileageAndRefreshVehicle(tx, {
      vehicleId,
      mileage,
      source: "Service Invoice",
    });

    await tx
      .update(vehicles)
      .set({
        nextServiceDueMileage: mileage + 10000,
        updatedAt: new Date(),
      })
      .where(eq(vehicles.id, vehicleId));
  });

  revalidatePath("/dashboard");
}
