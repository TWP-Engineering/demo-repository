"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { teamMembers } from "@/db/schema";

const PERSONAL_INFO_FIELDS = [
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
  if (!Number.isInteger(memberId)) {
    throw new Error("Invalid team member.");
  }

  const values = Object.fromEntries(
    PERSONAL_INFO_FIELDS.map((field) => [field, optionalString(formData.get(field))])
  );

  await db
    .update(teamMembers)
    .set({ ...values, updatedAt: new Date() })
    .where(eq(teamMembers.id, memberId));

  revalidatePath("/team");
}

export async function addTeamMember(formData: FormData) {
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
