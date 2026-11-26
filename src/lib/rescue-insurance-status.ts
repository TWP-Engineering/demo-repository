// Mirrors contract-status.ts's cadence/due-soon-window convention exactly.
const DUE_SOON_WINDOW_DAYS = 30;

export type RescueInsuranceStatus = "No policy on record" | "Up to date" | "Due soon" | "Overdue";

export function rescueInsuranceStatus(expiryDate: string | null): RescueInsuranceStatus {
  if (!expiryDate) return "No policy on record";

  const daysUntilExpiry = Math.round((new Date(expiryDate).getTime() - Date.now()) / 86_400_000);
  if (daysUntilExpiry < 0) return "Overdue";
  if (daysUntilExpiry <= DUE_SOON_WINDOW_DAYS) return "Due soon";
  return "Up to date";
}

export function rescueInsuranceStatusBadgeClassName(status: RescueInsuranceStatus): string {
  switch (status) {
    case "Overdue":
      return "bg-destructive text-white";
    case "Due soon":
      return "bg-orange-500 text-black";
    case "Up to date":
      return "bg-emerald-600 text-white";
    case "No policy on record":
      return "bg-secondary text-secondary-foreground";
  }
}
