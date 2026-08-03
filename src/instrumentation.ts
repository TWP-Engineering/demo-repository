export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  const { startFleetAlertScheduler } = await import("@/lib/fleet-alerts-scheduler");
  startFleetAlertScheduler();
}
