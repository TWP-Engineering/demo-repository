import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Formats a date-only string ("YYYY-MM-DD") as "06 Oct 2026" for display.
// Parses as local time (no "Z" suffix) to avoid the classic off-by-one-day
// bug when the browser/server timezone is behind UTC.
export function formatDisplayDate(value: string | null | undefined): string {
  if (!value) return ""
  const parsed = new Date(`${value}T00:00:00`)
  if (Number.isNaN(parsed.getTime())) return value
  const day = String(parsed.getDate()).padStart(2, "0")
  const month = parsed.toLocaleString("en-US", { month: "short" })
  const year = parsed.getFullYear()
  return `${day} ${month} ${year}`
}

// Formats a date-only string ("YYYY-MM-DD") as "Oct 2026" - for expiries
// that are always recorded as the last day of the month, where the day
// itself carries no information.
export function formatMonthYear(value: string | null | undefined): string {
  if (!value) return ""
  const parsed = new Date(`${value}T00:00:00`)
  if (Number.isNaN(parsed.getTime())) return value
  const month = parsed.toLocaleString("en-US", { month: "short" })
  const year = parsed.getFullYear()
  return `${month} ${year}`
}

// Days remaining until a date-only string ("YYYY-MM-DD"), rounded up - used
// by the renewal/review alert checks to report "N days from now".
export function daysUntil(dateStr: string): number {
  const diffMs = new Date(dateStr).getTime() - Date.now()
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24))
}
