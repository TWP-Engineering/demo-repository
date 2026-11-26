import "server-only";

import { checkAndSendExpeditionEmails } from "@/lib/expedition-email-alerts";

const CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000; // every 6 hours

let started = false;

export function startExpeditionEmailScheduler() {
  if (started) return;
  started = true;

  const run = () => {
    checkAndSendExpeditionEmails().catch((err) => {
      console.error("Scheduled expedition email check failed:", err);
    });
  };

  run();
  setInterval(run, CHECK_INTERVAL_MS);
}
