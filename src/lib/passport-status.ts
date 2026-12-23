// Mirrors contract-status.ts's cadence/due-soon-window convention exactly.
const DUE_SOON_WINDOW_DAYS = 30;

export type PassportStatus = "No passport on record" | "Up to date" | "Due soon" | "Overdue";

// passportExpiry is stored as free-text "DD/MM/YYYY" (see seed-team.ts's
// cleanDateLike), not a real date column - this app's other date-string
// helpers (formatDisplayDate, daysUntil) all assume "YYYY-MM-DD" and can't
// parse it, so this needs its own parser.
function parseDdMmYyyy(value: string): Date | null {
  const match = value.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!match) return null;
  const [, day, month, year] = match;
  const date = new Date(Number(year), Number(month) - 1, Number(day));
  return Number.isNaN(date.getTime()) ? null : date;
}

export function passportStatus(expiry: string | null): PassportStatus {
  if (!expiry) return "No passport on record";
  const parsed = parseDdMmYyyy(expiry);
  if (!parsed) return "No passport on record";

  const daysUntilExpiry = Math.round((parsed.getTime() - Date.now()) / 86_400_000);
  if (daysUntilExpiry < 0) return "Overdue";
  if (daysUntilExpiry <= DUE_SOON_WINDOW_DAYS) return "Due soon";
  return "Up to date";
}

export function passportStatusBadgeClassName(status: PassportStatus): string {
  switch (status) {
    case "Overdue":
      return "bg-destructive text-white";
    case "Due soon":
      return "bg-orange-500 text-black";
    case "Up to date":
      return "bg-emerald-600 text-white";
    case "No passport on record":
      return "bg-secondary text-secondary-foreground";
  }
}
