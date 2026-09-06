import "server-only";

import { serverEnv } from "@/env/server";
import { sendEmail } from "@/emails/server";
import { getAlertRecipients } from "@/lib/alert-recipients";
import {
  ChecklistAlertEmail,
  type ChecklistAlertFlaggedItem,
  type ChecklistAlertSection,
} from "@/emails/templates/checklist-alert-email";

export function getFlaggedItems(
  itemRows: { itemKey: string; checked: boolean; comment: string | null }[],
  labelFor: (itemKey: string) => string
): ChecklistAlertFlaggedItem[] {
  return itemRows
    .filter((row) => !row.checked || Boolean(row.comment && row.comment.trim()))
    .map((row) => ({
      label: labelFor(row.itemKey),
      checked: row.checked,
      comment: row.comment,
    }));
}

export async function sendChecklistAlertEmail(props: {
  title: string;
  driverName: string;
  checklistDate: string;
  tripName?: string | null;
  towingTrailerRegistration?: string | null;
  sections: ChecklistAlertSection[];
}) {
  const sectionsWithContent = props.sections.filter(
    (section) =>
      section.flaggedItems.length > 0 || Boolean(section.notesText && section.notesText.trim())
  );
  if (sectionsWithContent.length === 0) return;

  const recipients = await getAlertRecipients("Checklists");
  if (recipients.length === 0) return;

  try {
    await sendEmail({
      to: recipients,
      subject: props.title,
      react: ChecklistAlertEmail({
        title: props.title,
        driverName: props.driverName,
        checklistDate: props.checklistDate,
        tripName: props.tripName,
        towingTrailerRegistration: props.towingTrailerRegistration,
        sections: sectionsWithContent,
        dashboardUrl: `${serverEnv.NEXT_PUBLIC_APP_URL}/dashboard`,
      }),
    });
  } catch (err) {
    console.error("Failed to send checklist alert email:", err);
  }
}
