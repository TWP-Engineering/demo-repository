export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  const { startFleetAlertScheduler } = await import("@/lib/fleet-alerts-scheduler");
  startFleetAlertScheduler();

  const { startReviewAlertScheduler } = await import("@/lib/review-alerts-scheduler");
  startReviewAlertScheduler();

  const { startExpeditionEmailScheduler } = await import("@/lib/expedition-email-scheduler");
  startExpeditionEmailScheduler();

  const { startContractAlertScheduler } = await import("@/lib/contract-alerts-scheduler");
  startContractAlertScheduler();

  const { startRescueInsuranceAlertScheduler } = await import("@/lib/rescue-insurance-alerts-scheduler");
  startRescueInsuranceAlertScheduler();

  // Expedition sheet sync is temporarily disabled - re-enable by restoring
  // the startExpeditionSyncScheduler() call below once manual edits/deletes
  // on expeditions no longer need to be protected from being overwritten.
}
