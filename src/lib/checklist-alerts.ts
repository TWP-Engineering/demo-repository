import "server-only";

import { serverEnv } from "@/env/server";
import { sendEmail } from "@/emails/server";
import {
  ChecklistAlertEmail,
  type ChecklistAlertFlaggedItem,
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
  registrationNumber: string;
  checklistLabel: string;
  driverName: string;
  checklistDate: string;
  tripName?: string | null;
  towingTrailerRegistration?: string | null;
  flaggedItems: ChecklistAlertFlaggedItem[];
  notesLabel: string;
  notesText?: string | null;
}) {
  const hasFlaggedItems = props.flaggedItems.length > 0;
  const hasNotes = Boolean(props.notesText && props.notesText.trim());
  if (!hasFlaggedItems && !hasNotes) return;

  const recipients = serverEnv.CHECKLIST_ALERT_EMAILS?.split(",")
    .map((email) => email.trim())
    .filter(Boolean);
  if (!recipients || recipients.length === 0) return;

  try {
    await sendEmail({
      to: recipients,
      subject: `${props.checklistLabel} flagged - ${props.registrationNumber}`,
      react: ChecklistAlertEmail({
        ...props,
        dashboardUrl: `${serverEnv.NEXT_PUBLIC_APP_URL}/dashboard`,
      }),
    });
  } catch (err) {
    console.error("Failed to send checklist alert email:", err);
  }
}
