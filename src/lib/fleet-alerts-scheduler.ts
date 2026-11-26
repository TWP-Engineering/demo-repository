import "server-only";

import { createIntervalScheduler } from "@/lib/scheduler";
import { checkAndSendLicenseDiscAlerts } from "@/lib/fleet-alerts";

export const startFleetAlertScheduler = createIntervalScheduler("license disc alert", checkAndSendLicenseDiscAlerts);
