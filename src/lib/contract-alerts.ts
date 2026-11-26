import "server-only";

import { eq, isNotNull } from "drizzle-orm";
import { db } from "@/db";
import { teamMembers } from "@/db/schema";
import { sendEmail } from "@/emails/server";
import { serverEnv } from "@/env/server";
import { getAlertRecipients } from "@/lib/alert-recipients";
import { formatDisplayDate } from "@/lib/utils";
import { workContractRenewalDate } from "@/lib/team-contracts";
import { contractStatus } from "@/lib/contract-status";
import { ContractRenewalEmail } from "@/emails/templates/contract-renewal-email";

function daysUntil(dateStr: string): number {
  const diffMs = new Date(dateStr).getTime() - Date.now();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

export async function checkAndSendContractAlerts() {
  const candidates = await db.select().from(teamMembers).where(isNotNull(teamMembers.workContractSignedDate));
  const fallbackRecipients = await getAlertRecipients("Work Contracts");

  let sent = 0;

  for (const member of candidates) {
    const renewal = workContractRenewalDate(member.workContractSignedDate);
    if (!renewal) continue;

    const status = contractStatus(member.workContractSignedDate);
    if (status !== "Due soon" && status !== "Overdue") continue;
    if (member.contractAlertSentForDueDate === renewal) continue;

    let recipients = fallbackRecipients;
    if (member.managerId) {
      const [manager] = await db.select({ email: teamMembers.email }).from(teamMembers).where(eq(teamMembers.id, member.managerId));
      if (manager?.email) recipients = [manager.email];
    }
    if (recipients.length === 0) continue;

    try {
      await sendEmail({
        to: recipients,
        subject: `Work contract ${status === "Overdue" ? "overdue" : "due"} for renewal - ${member.name} ${member.surname}`,
        react: ContractRenewalEmail({
          memberName: `${member.name} ${member.surname}`,
          renewalDate: formatDisplayDate(renewal),
          daysRemaining: daysUntil(renewal),
          reviewsUrl: `${serverEnv.NEXT_PUBLIC_APP_URL}/reviews/${member.id}`,
        }),
      });
      await db.update(teamMembers).set({ contractAlertSentForDueDate: renewal }).where(eq(teamMembers.id, member.id));
      sent++;
    } catch (err) {
      console.error(`Failed to send contract renewal email for ${member.name} ${member.surname}:`, err);
    }
  }

  return { checked: candidates.length, sent };
}
