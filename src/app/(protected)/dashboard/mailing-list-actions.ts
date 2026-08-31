"use server";

import { headers } from "next/headers";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { alertRecipients, type AlertTrigger } from "@/db/schema";

async function requireSession() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    throw new Error("Not authenticated.");
  }
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function addAlertRecipient(triggerType: AlertTrigger, email: string) {
  await requireSession();

  const trimmed = email.trim().toLowerCase();
  if (!EMAIL_PATTERN.test(trimmed)) {
    throw new Error("Enter a valid email address.");
  }

  await db
    .insert(alertRecipients)
    .values({ triggerType, email: trimmed })
    .onConflictDoNothing({
      target: [alertRecipients.triggerType, alertRecipients.email],
    });

  revalidatePath("/dashboard");
}

export async function removeAlertRecipient(id: number) {
  await requireSession();

  await db.delete(alertRecipients).where(eq(alertRecipients.id, id));

  revalidatePath("/dashboard");
}
