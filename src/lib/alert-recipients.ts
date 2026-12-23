import "server-only";

import { eq } from "drizzle-orm";
import { db } from "@/db";
import { alertRecipients, teamMembers, type AlertTrigger } from "@/db/schema";

export async function getAlertRecipients(trigger: AlertTrigger): Promise<string[]> {
  const rows = await db
    .select({ email: alertRecipients.email })
    .from(alertRecipients)
    .where(eq(alertRecipients.triggerType, trigger));
  return rows.map((row) => row.email);
}

// A team member's alerts go to their manager when one is assigned and has a
// login email on record; otherwise they fall back to the trigger's mailing
// list (see getAlertRecipients above).
export async function resolveManagerOrFallbackRecipients(managerId: number | null, fallback: string[]): Promise<string[]> {
  if (!managerId) return fallback;
  const [manager] = await db.select({ email: teamMembers.email }).from(teamMembers).where(eq(teamMembers.id, managerId));
  return manager?.email ? [manager.email] : fallback;
}

// For review and contract alerts, admins always want to know - unlike the
// manager-or-fallback triggers above, this sends to the manager (when
// assigned) *and* the trigger's mailing list, not one or the other.
export async function resolveManagerAndAdminRecipients(managerId: number | null, adminRecipients: string[]): Promise<string[]> {
  const [manager] = managerId
    ? await db.select({ email: teamMembers.email }).from(teamMembers).where(eq(teamMembers.id, managerId))
    : [];
  return Array.from(new Set([manager?.email, ...adminRecipients].filter((email): email is string => Boolean(email))));
}
