import { daysUntil } from "@/components/fleet-badges";
import { formatMonthYear, formatDisplayDate } from "@/lib/utils";

export function expiryBadgeClassName(expiry: string | null, warningThresholdDays: number): string {
  const days = daysUntil(expiry);
  if (days == null) return "bg-secondary text-secondary-foreground";
  if (days < 0) return "bg-destructive text-white";
  if (days <= warningThresholdDays) return "bg-orange-500 text-black";
  return "bg-emerald-600 text-white";
}

export function expiryBadgeLabel(expiry: string | null): string {
  const days = daysUntil(expiry);
  if (days == null) return "";
  if (days < 0) return `Expired on ${formatDisplayDate(expiry)}`;
  return formatMonthYear(expiry);
}
