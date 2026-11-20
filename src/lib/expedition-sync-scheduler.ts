import "server-only";

import { serverEnv } from "@/env/server";
import { syncExpeditionsFromSheet } from "@/lib/expedition-sync";

// Runs inside the single long-lived Next.js server process (see
// instrumentation.ts) - there's no separate worker/cron infrastructure for
// this app, and syncExpeditionsFromSheet's upsert-by-row-key logic makes
// re-running this safely idempotent regardless of exact timing.
const CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000; // every 6 hours

let started = false;

export function startExpeditionSyncScheduler() {
  if (started) return;
  started = true;

  // Sync isn't configured until the Google service account + sheet ID are
  // set, which won't be true until this feature is actually deployed.
  if (!serverEnv.GOOGLE_SERVICE_ACCOUNT_EMAIL || !serverEnv.EXPEDITIONS_SHEET_ID) return;

  const run = () => {
    syncExpeditionsFromSheet().catch((err) => {
      console.error("Scheduled expedition sync failed:", err);
    });
  };

  run();
  setInterval(run, CHECK_INTERVAL_MS);
}
