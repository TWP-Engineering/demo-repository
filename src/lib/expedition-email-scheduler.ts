import "server-only";

import { createIntervalScheduler } from "@/lib/scheduler";
import { checkAndSendExpeditionEmails } from "@/lib/expedition-email-alerts";

export const startExpeditionEmailScheduler = createIntervalScheduler("expedition email", checkAndSendExpeditionEmails);
