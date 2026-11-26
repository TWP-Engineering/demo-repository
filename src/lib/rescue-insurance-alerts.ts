import "server-only";

import { eq, isNotNull } from "drizzle-orm";
import { db } from "@/db";
import { teamMembers } from "@/db/schema";
import { sendEmail } from "@/emails/server";
import { serverEnv } from "@/env/server";
import { getAlertRecipients, resolveManagerOrFallbackRecipients } from "@/lib/alert-recipients";
import { daysUntil, formatDisplayDate } from "@/lib/utils";
import { rescueInsuranceStatus } from "@/lib/rescue-insurance-status";
import { RescueInsuranceEmail } from "@/emails/templates/rescue-insurance-email";

export async function checkAndSendRescueInsuranceAlerts() {
  const candidates = await db.select().from(teamMembers).where(isNotNull(teamMembers.rescueCoExpiryDate));
  const fallbackRecipients = await getAlertRecipients("Rescue Insurance");

  let sent = 0;

  for (const member of candidates) {
    const expiry = member.rescueCoExpiryDate;
    if (!expiry) continue;

    const status = rescueInsuranceStatus(expiry);
    if (status !== "Due soon" && status !== "Overdue") continue;
    if (member.rescueCoAlertSentForExpiry === expiry) continue;

    const recipients = await resolveManagerOrFallbackRecipients(member.managerId, fallbackRecipients);
    if (recipients.length === 0) continue;

    try {
      await sendEmail({
        to: recipients,
        subject: `Rescue insurance ${status === "Overdue" ? "overdue" : "due"} for renewal - ${member.name} ${member.surname}`,
        react: RescueInsuranceEmail({
          memberName: `${member.name} ${member.surname}`,
          expiryDate: formatDisplayDate(expiry),
          daysRemaining: daysUntil(expiry),
          reviewsUrl: `${serverEnv.NEXT_PUBLIC_APP_URL}/reviews/${member.id}`,
        }),
      });
      await db.update(teamMembers).set({ rescueCoAlertSentForExpiry: expiry }).where(eq(teamMembers.id, member.id));
      sent++;
    } catch (err) {
      console.error(`Failed to send rescue insurance email for ${member.name} ${member.surname}:`, err);
    }
  }

  return { checked: candidates.length, sent };
}
