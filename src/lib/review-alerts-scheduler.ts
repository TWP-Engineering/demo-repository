import "server-only";

import { checkAndSendReviewAlerts } from "@/lib/review-alerts";

// Same shape as fleet-alerts-scheduler.ts - runs in-process, DB-backed dedup
// makes re-running safe regardless of exact timing.
const CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000; // every 6 hours

let started = false;

export function startReviewAlertScheduler() {
  if (started) return;
  started = true;

  const run = () => {
    checkAndSendReviewAlerts().catch((err) => {
      console.error("Scheduled review alert check failed:", err);
    });
  };

  run();
  setInterval(run, CHECK_INTERVAL_MS);
}
