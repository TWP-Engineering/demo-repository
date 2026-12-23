"use server";

import { headers } from "next/headers";
import { eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { teamMembers, rescueCoPlanEnum, rescueCoDurationEnum } from "@/db/schema";
import { s3, S3_BUCKET } from "@/lib/s3";

const PERSONAL_INFO_FIELDS = [
  "nickname",
  "team",
  "role",
  "employmentStatus",
  "dateOfBirth",
  "passportNationality",
  "phoneNumber",
  "email",
  "nextOfKin",
  "contactKin",
  "medicalAid",
] as const;

function optionalString(value: FormDataEntryValue | null): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export async function updateTeamMemberPersonalInfo(memberId: number, formData: FormData) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    throw new Error("Not authenticated.");
  }

  if (!Number.isInteger(memberId)) {
    throw new Error("Invalid team member.");
  }

  const name = formData.get("name");
  const surname = formData.get("surname");
  if (typeof name !== "string" || !name.trim()) {
    throw new Error("Enter a name.");
  }
  if (typeof surname !== "string" || !surname.trim()) {
    throw new Error("Enter a surname.");
  }

  const values = Object.fromEntries(
    PERSONAL_INFO_FIELDS.map((field) => [field, optionalString(formData.get(field))])
  );

  await db
    .update(teamMembers)
    .set({ ...values, name: name.trim(), surname: surname.trim(), updatedAt: new Date() })
    .where(eq(teamMembers.id, memberId));

  revalidatePath("/team");
}

export async function addTeamMember(formData: FormData) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    throw new Error("Not authenticated.");
  }

  const name = formData.get("name");
  const surname = formData.get("surname");

  if (typeof name !== "string" || !name.trim()) {
    throw new Error("Enter a name.");
  }
  if (typeof surname !== "string" || !surname.trim()) {
    throw new Error("Enter a surname.");
  }

  await db.insert(teamMembers).values({
    name: name.trim(),
    surname: surname.trim(),
  });

  revalidatePath("/team");
}

export async function updateTeamMemberWorkContract(formData: FormData) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    throw new Error("Not authenticated.");
  }

  const memberId = Number(formData.get("memberId"));
  const signedDate = formData.get("signedDate");
  const file = formData.get("file");

  if (!Number.isInteger(memberId)) {
    throw new Error("Invalid team member.");
  }
  if (typeof signedDate !== "string" || !signedDate) {
    throw new Error("Enter the date of signage.");
  }
  if (!(file instanceof File) || file.size === 0) {
    throw new Error("Choose the work contract file.");
  }

  const ext = file.name.includes(".") ? file.name.split(".").pop() : null;
  const fileKey = `team/${memberId}/work-contract${ext ? `.${ext}` : ""}`;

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
    .update(teamMembers)
    .set({
      workContractSignedDate: signedDate,
      workContractFileKey: fileKey,
      workContractFileName: file.name,
      updatedAt: new Date(),
    })
    .where(eq(teamMembers.id, memberId));

  revalidatePath("/team");
}

export async function updateTeamMemberRescueCo(formData: FormData) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    throw new Error("Not authenticated.");
  }

  const memberId = Number(formData.get("memberId"));
  const expiryDate = formData.get("expiryDate");
  const plan = formData.get("plan");
  const duration = formData.get("duration");

  if (!Number.isInteger(memberId)) {
    throw new Error("Invalid team member.");
  }
  if (typeof expiryDate !== "string" || !expiryDate) {
    throw new Error("Enter the expiry date.");
  }
  if (
    typeof plan !== "string" ||
    !(rescueCoPlanEnum.enumValues as readonly string[]).includes(plan)
  ) {
    throw new Error("Select a plan.");
  }
  if (
    typeof duration !== "string" ||
    !(rescueCoDurationEnum.enumValues as readonly string[]).includes(duration)
  ) {
    throw new Error("Select a duration.");
  }

  await db
    .update(teamMembers)
    .set({
      rescueCoExpiryDate: expiryDate,
      rescueCoPlan: plan as (typeof rescueCoPlanEnum.enumValues)[number],
      rescueCoDuration: duration as (typeof rescueCoDurationEnum.enumValues)[number],
      updatedAt: new Date(),
    })
    .where(eq(teamMembers.id, memberId));

  revalidatePath("/team");
}

export async function updateTeamMemberDivvyCard(formData: FormData) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    throw new Error("Not authenticated.");
  }

  const memberId = Number(formData.get("memberId"));
  const expiryDate = formData.get("expiryDate");

  if (!Number.isInteger(memberId)) {
    throw new Error("Invalid team member.");
  }
  if (typeof expiryDate !== "string" || !expiryDate) {
    throw new Error("Enter the expiry date.");
  }

  await db
    .update(teamMembers)
    .set({ divvyCardExpiryDate: expiryDate, updatedAt: new Date() })
    .where(eq(teamMembers.id, memberId));

  revalidatePath("/team");
}

export async function deleteTeamMembers(ids: number[]) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    throw new Error("Not authenticated.");
  }
  if (ids.length === 0) {
    throw new Error("No team members selected.");
  }

  await db.delete(teamMembers).where(inArray(teamMembers.id, ids));

  revalidatePath("/team");
}
