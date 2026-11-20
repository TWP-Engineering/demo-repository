export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  const { startFleetAlertScheduler } = await import("@/lib/fleet-alerts-scheduler");
  startFleetAlertScheduler();

  // Expedition sheet sync is temporarily disabled - re-enable by restoring
  // the startExpeditionSyncScheduler() call below once manual edits/deletes
  // on expeditions no longer need to be protected from being overwritten.
}
