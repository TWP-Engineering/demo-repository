import "server-only";

import { createIntervalScheduler } from "@/lib/scheduler";
import { checkAndSendReviewAlerts } from "@/lib/review-alerts";

export const startReviewAlertScheduler = createIntervalScheduler("review alert", checkAndSendReviewAlerts);
