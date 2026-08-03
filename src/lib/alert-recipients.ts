import "server-only";

import { serverEnv } from "@/env/server";

export function getFleetAlertRecipients(): string[] {
  return (
    serverEnv.FLEET_ALERT_EMAILS?.split(",")
      .map((email) => email.trim())
      .filter(Boolean) ?? []
  );
}
