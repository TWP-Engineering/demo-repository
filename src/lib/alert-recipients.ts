import "server-only";

import { eq } from "drizzle-orm";
import { db } from "@/db";
import { alertRecipients, type AlertTrigger } from "@/db/schema";

export async function getAlertRecipients(trigger: AlertTrigger): Promise<string[]> {
  const rows = await db
    .select({ email: alertRecipients.email })
    .from(alertRecipients)
    .where(eq(alertRecipients.triggerType, trigger));
  return rows.map((row) => row.email);
}
