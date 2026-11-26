import "server-only";

import { createIntervalScheduler } from "@/lib/scheduler";
import { checkAndSendRescueInsuranceAlerts } from "@/lib/rescue-insurance-alerts";

export const startRescueInsuranceAlertScheduler = createIntervalScheduler("rescue insurance alert", checkAndSendRescueInsuranceAlerts);
