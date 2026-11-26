import "server-only";

import { eq, desc } from "drizzle-orm";
import { db } from "@/db";
import { teamMembers } from "@/db/schema";
import { reviews } from "@/db/reviews-schema";
import { sendEmail } from "@/emails/server";
import { serverEnv } from "@/env/server";
import { getAlertRecipients } from "@/lib/alert-recipients";
import { formatDisplayDate } from "@/lib/utils";
import { nextReviewDue, reviewStatus } from "@/lib/review-status";
import { ReviewReminderEmail } from "@/emails/templates/review-reminder-email";

function daysUntil(dateStr: string): number {
  const diffMs = new Date(dateStr).getTime() - Date.now();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

export async function checkAndSendReviewAlerts() {
  const members = await db.select().from(teamMembers);
  const fallbackRecipients = await getAlertRecipients("Performance Reviews");

  let sent = 0;

  for (const member of members) {
    const [lastReview] = await db
      .select({ reviewDate: reviews.reviewDate })
      .from(reviews)
      .where(eq(reviews.teamMemberId, member.id))
      .orderBy(desc(reviews.reviewDate))
      .limit(1);

    const due = nextReviewDue(lastReview?.reviewDate ?? null, member.reviewCadenceMonths);
    if (!due) continue; // no review on record yet - nothing to remind about

    const status = reviewStatus(lastReview?.reviewDate ?? null, member.reviewCadenceMonths);
    if (status !== "Due soon" && status !== "Overdue") continue;
    if (member.reviewAlertSentForDueDate === due) continue;

    let recipients = fallbackRecipients;
    if (member.managerId) {
      const [manager] = await db.select({ email: teamMembers.email }).from(teamMembers).where(eq(teamMembers.id, member.managerId));
      if (manager?.email) recipients = [manager.email];
    }
    if (recipients.length === 0) continue;

    try {
      await sendEmail({
        to: recipients,
        subject: `Performance review ${status === "Overdue" ? "overdue" : "due soon"} - ${member.name} ${member.surname}`,
        react: ReviewReminderEmail({
          memberName: `${member.name} ${member.surname}`,
          dueDate: formatDisplayDate(due),
          daysRemaining: daysUntil(due),
          reviewsUrl: `${serverEnv.NEXT_PUBLIC_APP_URL}/reviews/${member.id}`,
        }),
      });
      await db.update(teamMembers).set({ reviewAlertSentForDueDate: due }).where(eq(teamMembers.id, member.id));
      sent++;
    } catch (err) {
      console.error(`Failed to send review reminder email for ${member.name} ${member.surname}:`, err);
    }
  }

  return { checked: members.length, sent };
}
