import "server-only";

import { checkAndSendContractAlerts } from "@/lib/contract-alerts";

const CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000; // every 6 hours

let started = false;

export function startContractAlertScheduler() {
  if (started) return;
  started = true;

  const run = () => {
    checkAndSendContractAlerts().catch((err) => {
      console.error("Scheduled contract renewal alert check failed:", err);
    });
  };

  run();
  setInterval(run, CHECK_INTERVAL_MS);
}
