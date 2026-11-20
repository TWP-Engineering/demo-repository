// Mirrors the old team-pulse/DueDates.gs recalcReviewStatus logic exactly
// (same cadence default and due-soon window), now computed on read instead
// of recalculated by a daily job.
const REVIEW_CADENCE_MONTHS_DEFAULT = 4;
const DUE_SOON_WINDOW_DAYS = 30;

export type ReviewStatus = "No review on record" | "OK" | "Due soon" | "Overdue";

export function nextReviewDue(lastReviewDate: string | null, cadenceMonths: number | null): string | null {
  if (!lastReviewDate) return null;
  const [year, month, day] = lastReviewDate.split("-").map(Number);
  if (!year || !month || !day) return null;
  const cadence = cadenceMonths ?? REVIEW_CADENCE_MONTHS_DEFAULT;
  const due = new Date(Date.UTC(year, month - 1 + cadence, day));
  return due.toISOString().slice(0, 10);
}

export function reviewStatus(lastReviewDate: string | null, cadenceMonths: number | null): ReviewStatus {
  const due = nextReviewDue(lastReviewDate, cadenceMonths);
  if (!due) return "No review on record";

  const daysUntilDue = Math.round((new Date(due).getTime() - Date.now()) / 86_400_000);
  if (daysUntilDue < 0) return "Overdue";
  if (daysUntilDue <= DUE_SOON_WINDOW_DAYS) return "Due soon";
  return "OK";
}

export function reviewStatusBadgeClassName(status: ReviewStatus): string {
  switch (status) {
    case "Overdue":
      return "bg-destructive text-white";
    case "Due soon":
      return "bg-orange-500 text-black";
    case "OK":
      return "bg-emerald-600 text-white";
    case "No review on record":
      return "bg-secondary text-secondary-foreground";
  }
}
