import { formatMonthYear } from "@/lib/utils";

export function workContractRenewalDate(signedDate: string | null): string | null {
  if (!signedDate) return null;
  const [year, month, day] = signedDate.split("-").map(Number);
  if (!year || !month || !day) return null;
  const renewal = new Date(Date.UTC(year + 1, month - 1, day));
  return renewal.toISOString().slice(0, 10);
}

export function formatWorkContractRenewal(signedDate: string | null): string | null {
  const renewal = workContractRenewalDate(signedDate);
  return renewal ? formatMonthYear(renewal) : null;
}
