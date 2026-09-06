import "server-only";

import { serverEnv } from "@/env/server";
import { sendEmail } from "@/emails/server";
import { getAlertRecipients } from "@/lib/alert-recipients";
import { IssueReportEmail } from "@/emails/templates/issue-report-email";

export async function sendIssueReportEmail(props: {
  registrationNumber: string;
  driverName: string;
  mileage: number | null;
  description: string;
  reportedAt: Date;
  severity: "Minor" | "Major";
  location: string | null;
  incidentAt: Date | null;
  isMotorVehicleAccident: boolean;
}) {
  const recipients = await getAlertRecipients("Issues");
  if (recipients.length === 0) return;

  const isMajor = props.severity === "Major";

  try {
    await sendEmail({
      to: recipients,
      subject: isMajor
        ? `MAJOR ISSUE reported - ${props.registrationNumber}`
        : `Issue reported - ${props.registrationNumber}`,
      react: IssueReportEmail({
        registrationNumber: props.registrationNumber,
        driverName: props.driverName,
        mileage: props.mileage,
        description: props.description,
        reportedAt: props.reportedAt.toLocaleString("en-US", {
          dateStyle: "medium",
          timeStyle: "short",
        }),
        severity: props.severity,
        location: props.location,
        incidentAt: props.incidentAt?.toLocaleString("en-US", {
          dateStyle: "medium",
          timeStyle: "short",
        }) ?? null,
        isMotorVehicleAccident: props.isMotorVehicleAccident,
        dashboardUrl: `${serverEnv.NEXT_PUBLIC_APP_URL}/dashboard`,
      }),
    });
  } catch (err) {
    console.error("Failed to send issue report email:", err);
  }
}
