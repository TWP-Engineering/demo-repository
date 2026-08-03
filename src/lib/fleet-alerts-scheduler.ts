import "server-only";

import { checkAndSendLicenseDiscAlerts } from "@/lib/fleet-alerts";

// Runs inside the single long-lived Next.js server process (see
// instrumentation.ts) - there's no separate worker/cron infrastructure for
// this app, and the DB-backed dedup in checkAndSendLicenseDiscAlerts makes
// re-running this safely idempotent regardless of exact timing.
const CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000; // every 6 hours

let started = false;

export function startFleetAlertScheduler() {
  if (started) return;
  started = true;

  const run = () => {
    checkAndSendLicenseDiscAlerts().catch((err) => {
      console.error("Scheduled license disc alert check failed:", err);
    });
  };

  run();
  setInterval(run, CHECK_INTERVAL_MS);
}
