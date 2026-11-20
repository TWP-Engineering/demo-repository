"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { reviews, developmentPlans } from "@/db/reviews-schema";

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

export async function createReview(formData: FormData) {
  await requireAdmin();

  const teamMemberId = Number(formData.get("teamMemberId"));
  if (!Number.isInteger(teamMemberId)) {
    throw new Error("Invalid team member.");
  }
  const reviewDate = requiredString(formData, "reviewDate", "a review date");
  const reviewerName = requiredString(formData, "reviewerName", "the reviewer's name");
  const notesRaw = formData.get("notes");
  const notes = typeof notesRaw === "string" && notesRaw.trim() ? notesRaw.trim() : null;

  await db.insert(reviews).values({ teamMemberId, reviewDate, reviewerName, notes });

  revalidatePath("/reviews");
}

export async function createDevelopmentPlan(formData: FormData) {
  await requireAdmin();

  const teamMemberId = Number(formData.get("teamMemberId"));
  if (!Number.isInteger(teamMemberId)) {
    throw new Error("Invalid team member.");
  }
  const description = requiredString(formData, "description", "a description");
  const targetDateRaw = formData.get("targetDate");
  const targetDate = typeof targetDateRaw === "string" && targetDateRaw ? targetDateRaw : null;

  await db.insert(developmentPlans).values({ teamMemberId, description, targetDate });

  revalidatePath("/reviews");
}
