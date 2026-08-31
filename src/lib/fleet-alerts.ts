import "server-only";

import { and, isNull, isNotNull, eq } from "drizzle-orm";
import { db } from "@/db";
import { vehicles } from "@/db/schema";
import { sendEmail } from "@/emails/server";
import { serverEnv } from "@/env/server";
import { getAlertRecipients } from "@/lib/alert-recipients";
import { formatDisplayDate } from "@/lib/utils";
import { ServiceDueAlertEmail } from "@/emails/templates/service-due-alert-email";
import { LicenseDiscAlertEmail } from "@/emails/templates/license-disc-alert-email";

const SERVICE_DUE_THRESHOLD_KM = 1500;
const LICENSE_DISC_THRESHOLD_DAYS = 30;

function daysUntil(dateStr: string): number {
  const diffMs = new Date(dateStr).getTime() - Date.now();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

export async function checkAndSendServiceDueAlert(vehicleId: number) {
  const [vehicle] = await db.select().from(vehicles).where(eq(vehicles.id, vehicleId));
  if (!vehicle || vehicle.nextServiceDueMileage == null) return;

  const remainingKm = vehicle.nextServiceDueMileage - vehicle.currentMileage;
  if (remainingKm >= SERVICE_DUE_THRESHOLD_KM) return;
  if (vehicle.serviceAlertSentForMileage === vehicle.nextServiceDueMileage) return;

  const recipients = await getAlertRecipients("Service Due");
  if (recipients.length === 0) return;

  try {
    await sendEmail({
      to: recipients,
      subject: `Service due soon - ${vehicle.registrationNumber}`,
      react: ServiceDueAlertEmail({
        registrationNumber: vehicle.registrationNumber,
        callsign: vehicle.callsign,
        currentMileage: vehicle.currentMileage,
        nextServiceDueMileage: vehicle.nextServiceDueMileage,
        remainingKm,
        dashboardUrl: `${serverEnv.NEXT_PUBLIC_APP_URL}/dashboard`,
      }),
    });
    await db
      .update(vehicles)
      .set({ serviceAlertSentForMileage: vehicle.nextServiceDueMileage })
      .where(eq(vehicles.id, vehicleId));
  } catch (err) {
    console.error("Failed to send service due alert email:", err);
  }
}

export async function checkAndSendLicenseDiscAlerts() {
  const recipients = await getAlertRecipients("License Discs");
  if (recipients.length === 0) return { checked: 0, sent: 0 };

  const candidates = await db
    .select()
    .from(vehicles)
    .where(and(isNull(vehicles.archivedAt), isNotNull(vehicles.licenseDiscExpiry)));

  let sent = 0;

  for (const vehicle of candidates) {
    const expiry = vehicle.licenseDiscExpiry;
    if (!expiry) continue;

    const days = daysUntil(expiry);
    if (days > LICENSE_DISC_THRESHOLD_DAYS) continue;
    if (vehicle.licenseDiscAlertSentForExpiry === expiry) continue;

    try {
      await sendEmail({
        to: recipients,
        subject: `License disc expiring soon - ${vehicle.registrationNumber}`,
        react: LicenseDiscAlertEmail({
          registrationNumber: vehicle.registrationNumber,
          callsign: vehicle.callsign,
          expiryDate: formatDisplayDate(expiry),
          daysRemaining: days,
          dashboardUrl: `${serverEnv.NEXT_PUBLIC_APP_URL}/dashboard`,
        }),
      });
      await db
        .update(vehicles)
        .set({ licenseDiscAlertSentForExpiry: expiry })
        .where(eq(vehicles.id, vehicle.id));
      sent++;
    } catch (err) {
      console.error(
        `Failed to send license disc alert email for ${vehicle.registrationNumber}:`,
        err
      );
    }
  }

  return { checked: candidates.length, sent };
}
