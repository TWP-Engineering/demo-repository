export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  const { startFleetAlertScheduler } = await import("@/lib/fleet-alerts-scheduler");
  startFleetAlertScheduler();

  const { startExpeditionEmailScheduler } = await import("@/lib/expedition-email-scheduler");
  startExpeditionEmailScheduler();

  const { startRescueInsuranceAlertScheduler } = await import("@/lib/rescue-insurance-alerts-scheduler");
  startRescueInsuranceAlertScheduler();

  // Performance review and work contract alerts are temporarily disabled for
  // the Hetzner cutover - re-enable by restoring the startReviewAlertScheduler()
  // and startContractAlertScheduler() calls (and their imports) below once the
  // cutover is verified.

  // Expedition sheet sync is temporarily disabled - re-enable by restoring
  // the startExpeditionSyncScheduler() call below once manual edits/deletes
  // on expeditions no longer need to be protected from being overwritten.
}
