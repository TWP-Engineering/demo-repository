"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { db } from "@/db";
import {
  vehicles,
  tyreLogs,
  vehicleIssues,
  vehicleIssuePhotos,
  vehicleDocuments,
  serviceLogs,
  serviceInvoiceTypeEnum,
} from "@/db/schema";
import { recordMileageAndRefreshVehicle } from "@/lib/mileage";
import { mileageRangeError } from "@/lib/mileage-validation";
import { claimSubmission, isAlreadyRecorded, submissionMeta } from "@/lib/client-submission";
import { sendIssueReportEmail } from "@/lib/issue-alerts";
import { checkAndSendServiceDueAlert } from "@/lib/fleet-alerts";
import { s3, S3_BUCKET } from "@/lib/s3";
import {
  ALL_TYRE_POSITION_LABELS,
  TRAILER_TYRE_POSITION_LABELS,
  TYRE_CONDITION_OPTIONS,
  TYRE_TYPE_OPTIONS,
  TYRE_BRAND_OPTIONS,
} from "@/lib/tyres";

function slugify(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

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
  mileage: string;
};

function isValidTyreInput(
  value: unknown,
  validPositions: readonly string[],
  requireMileage: boolean
): value is TyreLogInput {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  const mileageValid = requireMileage
    ? typeof v.mileage === "string" &&
      v.mileage.trim().length > 0 &&
      Number.isInteger(Number(v.mileage.trim())) &&
      Number(v.mileage.trim()) >= 0
    : true;
  return (
    typeof v.position === "string" &&
    validPositions.includes(v.position) &&
    typeof v.size === "string" &&
    v.size.trim().length > 0 &&
    typeof v.type === "string" &&
    (TYRE_TYPE_OPTIONS as readonly string[]).includes(v.type) &&
    typeof v.brand === "string" &&
    (TYRE_BRAND_OPTIONS as readonly string[]).includes(v.brand) &&
    typeof v.condition === "string" &&
    (TYRE_CONDITION_OPTIONS as readonly string[]).includes(v.condition) &&
    mileageValid
  );
}

export async function submitTyreLog(formData: FormData) {
  const meta = submissionMeta(formData);
  if (await isAlreadyRecorded(meta)) return;

  const vehicleId = Number(formData.get("vehicleId"));
  const driverName = requiredString(formData.get("driverName"));
  const tyresRaw = formData.get("tyres");

  if (!Number.isInteger(vehicleId)) {
    throw new Error("Choose a vehicle.");
  }

  const [vehicle] = await db
    .select({ id: vehicles.id, assetType: vehicles.assetType, currentMileage: vehicles.currentMileage })
    .from(vehicles)
    .where(eq(vehicles.id, vehicleId));
  if (!vehicle) {
    throw new Error("Vehicle not found.");
  }

  const isTrailer = vehicle.assetType === "Trailer";
  const validPositions: readonly string[] = isTrailer
    ? TRAILER_TYRE_POSITION_LABELS
    : ALL_TYRE_POSITION_LABELS;

  let tyres: unknown;
  try {
    tyres = typeof tyresRaw === "string" ? JSON.parse(tyresRaw) : null;
  } catch {
    throw new Error("Invalid tyre data.");
  }

  if (!Array.isArray(tyres) || tyres.length === 0) {
    throw new Error("Log at least one tyre.");
  }
  if (!tyres.every((tyre) => isValidTyreInput(tyre, validPositions, !isTrailer))) {
    throw new Error("Invalid tyre entry.");
  }
  if (!isTrailer) {
    for (const tyre of tyres) {
      const rangeError = mileageRangeError(Number(tyre.mileage.trim()), vehicle.currentMileage);
      if (rangeError) throw new Error(rangeError);
    }
  }

  const loggedDate = meta.submittedAt.toISOString().slice(0, 10);

  await db.transaction(async (tx) => {
    await claimSubmission(tx, meta, "tyre-log");
    await tx.insert(tyreLogs).values(
      tyres.map((tyre) => ({
        vehicleId,
        driverName,
        loggedDate,
        position: tyre.position,
        size: tyre.size.trim(),
        tyreType: tyre.type,
        brand: tyre.brand,
        condition: tyre.condition,
        mileage: isTrailer ? null : Number(tyre.mileage.trim()),
      }))
    );

    if (!isTrailer) {
      const mileageForSubmission = Math.max(...tyres.map((tyre) => Number(tyre.mileage.trim())));
      await recordMileageAndRefreshVehicle(tx, {
        vehicleId,
        mileage: mileageForSubmission,
        source: "Tyre Log",
        dateRecorded: meta.submittedAt,
      });
    }
  });
}

function isValidMileageInput(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  const n = Number(trimmed);
  return Number.isInteger(n) && n >= 0;
}

async function uploadIssuePhotos(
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

export async function submitVehicleIssue(formData: FormData) {
  const meta = submissionMeta(formData);
  if (await isAlreadyRecorded(meta)) return;

  const vehicleId = Number(formData.get("vehicleId"));
  const driverName = requiredString(formData.get("driverName"));
  const description = requiredString(formData.get("description"));
  const severityRaw = formData.get("severity");
  const severity = severityRaw === "Major" ? "Major" : "Minor";
  const isMajor = severity === "Major";
  const location = isMajor ? requiredString(formData.get("location")) : null;
  const incidentAtRaw = isMajor ? requiredString(formData.get("incidentAt")) : null;
  const incidentAt = incidentAtRaw ? new Date(incidentAtRaw) : null;
  if (isMajor && (!incidentAt || Number.isNaN(incidentAt.getTime()))) {
    throw new Error("Invalid date and time.");
  }
  const isMotorVehicleAccident = formData.get("isMotorVehicleAccident") === "true";

  if (!Number.isInteger(vehicleId)) {
    throw new Error("Choose a vehicle.");
  }

  const [vehicle] = await db
    .select({
      id: vehicles.id,
      registrationNumber: vehicles.registrationNumber,
    })
    .from(vehicles)
    .where(eq(vehicles.id, vehicleId));
  if (!vehicle) {
    throw new Error("Vehicle not found.");
  }

  const reportedAt = meta.submittedAt;
  const photoRows = await uploadIssuePhotos(formData, `vehicle-issues/${vehicleId}`);

  await db.transaction(async (tx) => {
    await claimSubmission(tx, meta, "report-issue");
    const [issue] = await tx
      .insert(vehicleIssues)
      .values({
        vehicleId,
        driverName,
        description,
        severity,
        location,
        incidentAt,
        isMotorVehicleAccident,
        reportedAt,
      })
      .returning({ id: vehicleIssues.id });

    if (photoRows.length > 0) {
      await tx.insert(vehicleIssuePhotos).values(
        photoRows.map((row) => ({
          issueId: issue.id,
          ...row,
        }))
      );
    }

    await tx
      .update(vehicles)
      .set({ landSupportName: driverName, updatedAt: reportedAt })
      .where(eq(vehicles.id, vehicleId));
  });

  await sendIssueReportEmail({
    registrationNumber: vehicle.registrationNumber,
    driverName,
    mileage: null,
    description,
    reportedAt,
    severity,
    location,
    incidentAt,
    isMotorVehicleAccident,
  });
}

export async function submitCrossBorderDocument(formData: FormData) {
  const meta = submissionMeta(formData);
  if (await isAlreadyRecorded(meta)) return;

  const vehicleId = Number(formData.get("vehicleId"));
  const documentTypeRaw = formData.get("documentType");
  const expiryDate = formData.get("expiryDate");
  const driverName = requiredString(formData.get("driverName"));
  const file = formData.get("file");

  if (!Number.isInteger(vehicleId)) {
    throw new Error("Choose a vehicle.");
  }
  if (documentTypeRaw !== "TIP" && documentTypeRaw !== "IBDF" && documentTypeRaw !== "Carnet") {
    throw new Error("Choose IBDF, TIP, or Carnet.");
  }
  if (typeof expiryDate !== "string" || !expiryDate) {
    throw new Error("Enter the valid until date.");
  }
  if (!(file instanceof File) || file.size === 0) {
    throw new Error("Upload a photo of the document.");
  }

  const [vehicle] = await db
    .select({ id: vehicles.id })
    .from(vehicles)
    .where(eq(vehicles.id, vehicleId));
  if (!vehicle) {
    throw new Error("Vehicle not found.");
  }

  const documentType = documentTypeRaw;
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
    await claimSubmission(tx, meta, "cross-border-document");
    await tx
      .insert(vehicleDocuments)
      .values({ vehicleId, documentType, fileKey, fileName: file.name, expiryDate, driverName })
      .onConflictDoUpdate({
        target: [vehicleDocuments.vehicleId, vehicleDocuments.documentType],
        set: { fileKey, fileName: file.name, expiryDate, driverName, uploadedAt: new Date() },
      });
  });

  revalidatePath("/dashboard");
}

export async function submitServiceLog(formData: FormData) {
  const meta = submissionMeta(formData);
  if (await isAlreadyRecorded(meta)) return;

  const vehicleId = Number(formData.get("vehicleId"));
  const driverName = requiredString(formData.get("driverName"));
  const mileageRaw = formData.get("mileage");
  const mileageInput = typeof mileageRaw === "string" ? mileageRaw : "";
  const invoiceTypeRaw = formData.get("invoiceType");
  const invoiceFile = formData.get("invoiceFile");
  const serviceBookFile = formData.get("serviceBookFile");

  if (!Number.isInteger(vehicleId)) {
    throw new Error("Choose a vehicle.");
  }
  if (!isValidMileageInput(mileageInput)) {
    throw new Error("Enter a valid mileage.");
  }
  if (
    typeof invoiceTypeRaw !== "string" ||
    !(serviceInvoiceTypeEnum.enumValues as readonly string[]).includes(invoiceTypeRaw)
  ) {
    throw new Error("Select whether this is for a service or a repair.");
  }
  if (!(invoiceFile instanceof File) || invoiceFile.size === 0) {
    throw new Error("Upload a photo of the invoice.");
  }
  const requiresServiceBook = invoiceTypeRaw === "Service";
  if (requiresServiceBook && (!(serviceBookFile instanceof File) || serviceBookFile.size === 0)) {
    throw new Error("Upload a photo of the stamped service book.");
  }

  const [vehicle] = await db
    .select({
      id: vehicles.id,
      registrationNumber: vehicles.registrationNumber,
      currentMileage: vehicles.currentMileage,
    })
    .from(vehicles)
    .where(eq(vehicles.id, vehicleId));
  if (!vehicle) {
    throw new Error("Vehicle not found.");
  }

  const mileage = Number(mileageInput.trim());
  const rangeError = mileageRangeError(mileage, vehicle.currentMileage);
  if (rangeError) {
    throw new Error(rangeError);
  }

  async function uploadOne(file: File, label: string) {
    const ext = file.name.includes(".") ? file.name.split(".").pop() : null;
    const fileKey = `vehicles/${vehicleId}/service-invoices/${label}-${Date.now()}${ext ? `.${ext}` : ""}`;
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
  }

  const invoice = await uploadOne(invoiceFile, "invoice");
  const serviceBook =
    requiresServiceBook && serviceBookFile instanceof File
      ? await uploadOne(serviceBookFile, "service-book")
      : null;
  const reportedAt = meta.submittedAt;

  await db.transaction(async (tx) => {
    await claimSubmission(tx, meta, "log-service");
    await tx.insert(serviceLogs).values({
      vehicleId,
      serviceDate: reportedAt.toISOString().slice(0, 10),
      mileageAtService: mileage,
      invoiceType: invoiceTypeRaw as (typeof serviceInvoiceTypeEnum.enumValues)[number],
      driverName,
      fileKey: invoice.fileKey,
      fileName: invoice.fileName,
      serviceBookFileKey: serviceBook?.fileKey,
      serviceBookFileName: serviceBook?.fileName,
    });

    await recordMileageAndRefreshVehicle(tx, {
      vehicleId,
      mileage,
      source: "Service Invoice",
      dateRecorded: reportedAt,
    });

    await tx
      .update(vehicles)
      .set({
        ...(invoiceTypeRaw === "Service" ? { nextServiceDueMileage: mileage + 10000 } : {}),
        landSupportName: driverName,
        updatedAt: reportedAt,
      })
      .where(eq(vehicles.id, vehicleId));
  });

  await checkAndSendServiceDueAlert(vehicleId);

  revalidatePath("/dashboard");
}
