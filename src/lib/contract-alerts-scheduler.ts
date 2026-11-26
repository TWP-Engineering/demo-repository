import "server-only";

import { createIntervalScheduler } from "@/lib/scheduler";
import { checkAndSendContractAlerts } from "@/lib/contract-alerts";

export const startContractAlertScheduler = createIntervalScheduler("contract renewal alert", checkAndSendContractAlerts);
