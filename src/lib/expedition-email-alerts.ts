import "server-only";

import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { events, eventPersonnel } from "@/db/expeditions-schema";
import { teamMembers } from "@/db/schema";
import { sendEmail } from "@/emails/server";
import { formatDisplayDate } from "@/lib/utils";
import { PreExpeditionEmail } from "@/emails/templates/pre-expedition-email";
import { PostExpeditionEmail } from "@/emails/templates/post-expedition-email";

// How many days out a pre-expedition notice goes out, and the catch-up
// window afterwards for the post-expedition request - wide enough that a
// scheduler outage of a day or two doesn't silently skip a trip.
const PRE_EXPEDITION_WINDOW_DAYS = 3;
const POST_EXPEDITION_CATCHUP_DAYS = 3;

function daysUntil(dateStr: string): number {
  const diffMs = new Date(`${dateStr}T00:00:00Z`).getTime() - Date.now();
  return Math.floor(diffMs / (1000 * 60 * 60 * 24));
}

async function recipientsFor(eventId: number): Promise<string[]> {
  const rows = await db
    .select({ email: teamMembers.email })
    .from(eventPersonnel)
    .innerJoin(teamMembers, eq(eventPersonnel.teamMemberId, teamMembers.id))
    .where(eq(eventPersonnel.eventId, eventId));

  return Array.from(new Set(rows.map((r) => r.email).filter((email): email is string => Boolean(email))));
}

export async function checkAndSendExpeditionEmails() {
  const candidates = await db
    .select()
    .from(events)
    .where(and(eq(events.type, "Expedition"), eq(events.sendAutomatedEmails, true)));

  let preSent = 0;
  let postSent = 0;

  for (const event of candidates) {
    if (!event.preExpeditionEmailSentAt) {
      const daysToStart = daysUntil(event.startDate);
      if (daysToStart >= 0 && daysToStart <= PRE_EXPEDITION_WINDOW_DAYS) {
        const recipients = await recipientsFor(event.id);
        if (recipients.length > 0) {
          try {
            await sendEmail({
              to: recipients,
              subject: `Upcoming expedition - ${event.title}`,
              react: PreExpeditionEmail({
                expeditionTitle: event.title,
                startDate: formatDisplayDate(event.startDate),
                river: event.river,
                basin: event.basin,
                country: event.country,
              }),
            });
            await db.update(events).set({ preExpeditionEmailSentAt: new Date() }).where(eq(events.id, event.id));
            preSent++;
          } catch (err) {
            console.error(`Failed to send pre-expedition email for ${event.title}:`, err);
          }
        }
      }
    }

    if (!event.postExpeditionEmailSentAt) {
      const daysSinceEnd = -daysUntil(event.endDate);
      if (daysSinceEnd >= 1 && daysSinceEnd <= POST_EXPEDITION_CATCHUP_DAYS) {
        const recipients = await recipientsFor(event.id);
        if (recipients.length > 0) {
          try {
            await sendEmail({
              to: recipients,
              subject: `Expedition feedback - ${event.title}`,
              react: PostExpeditionEmail({ expeditionTitle: event.title, endDate: formatDisplayDate(event.endDate) }),
            });
            await db.update(events).set({ postExpeditionEmailSentAt: new Date() }).where(eq(events.id, event.id));
            postSent++;
          } catch (err) {
            console.error(`Failed to send post-expedition email for ${event.title}:`, err);
          }
        }
      }
    }
  }

  return { checked: candidates.length, preSent, postSent };
}
