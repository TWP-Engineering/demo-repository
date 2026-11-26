import "server-only";

// Shared shape for every alert checker: run once immediately, then on a
// fixed interval, inside the single long-lived Next.js server process (see
// instrumentation.ts) - there's no separate worker/cron infrastructure for
// this app, and each checker's own DB-backed dedup makes re-running it
// safely idempotent regardless of exact timing.
const CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000; // every 6 hours

export function createIntervalScheduler(label: string, task: () => Promise<unknown>) {
  let started = false;

  return function start() {
    if (started) return;
    started = true;

    const run = () => {
      task().catch((err) => {
        console.error(`Scheduled ${label} check failed:`, err);
      });
    };

    run();
    setInterval(run, CHECK_INTERVAL_MS);
  };
}
