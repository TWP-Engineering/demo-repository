import { workContractRenewalDate } from "@/lib/team-contracts";

// Mirrors review-status.ts's cadence/due-soon-window convention exactly.
const DUE_SOON_WINDOW_DAYS = 30;

export type ContractStatus = "No contract on record" | "Up to date" | "Due soon" | "Overdue";

export function contractStatus(signedDate: string | null): ContractStatus {
  const renewal = workContractRenewalDate(signedDate);
  if (!renewal) return "No contract on record";

  const daysUntilDue = Math.round((new Date(renewal).getTime() - Date.now()) / 86_400_000);
  if (daysUntilDue < 0) return "Overdue";
  if (daysUntilDue <= DUE_SOON_WINDOW_DAYS) return "Due soon";
  return "Up to date";
}

export function contractStatusBadgeClassName(status: ContractStatus): string {
  switch (status) {
    case "Overdue":
      return "bg-destructive text-white";
    case "Due soon":
      return "bg-orange-500 text-black";
    case "Up to date":
      return "bg-emerald-600 text-white";
    case "No contract on record":
      return "bg-secondary text-secondary-foreground";
  }
}
