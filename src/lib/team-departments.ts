// Canonical department display/sort order. Anything not in this list (e.g.
// "Board", "Development") sorts after, alphabetically.
export const DEPARTMENT_ORDER = [
  "Board",
  "CEO",
  "CFO",
  "Fundraising",
  "Communications",
  "Logistics",
  "Research",
  "Operations",
] as const;

export function departmentParts(team: string | null): string[] {
  if (!team) return [];
  return team
    .split("/")
    .map((part) => part.trim())
    .filter(Boolean);
}

// A handful of team members carry a compound value (e.g.
// "Management/Fundraising") reflecting a hybrid role - group by the
// trailing department (their most specific/current assignment) while still
// displaying and coloring every part of the original text.
export function departmentBucket(team: string | null): string {
  const parts = departmentParts(team);
  return parts.length > 0 ? parts[parts.length - 1] : "Unassigned";
}

export function departmentSortIndex(bucket: string): number {
  const index = DEPARTMENT_ORDER.indexOf(bucket as (typeof DEPARTMENT_ORDER)[number]);
  return index === -1 ? DEPARTMENT_ORDER.length : index;
}

// Soft, muted badge classes - one per department, assigned once and never
// cycled, so a department's color never shifts as data changes. A light
// tint + matching dark text reads calmer than a solid saturated fill,
// especially now that this palette's main visible use is the wide section
// divider bars rather than a small per-row badge.
const DEPARTMENT_BADGE_CLASS: Record<string, string> = {
  CEO: "bg-blue-100 text-blue-800",
  CFO: "bg-indigo-100 text-indigo-800",
  Fundraising: "bg-orange-100 text-orange-800",
  Communications: "bg-emerald-100 text-emerald-800",
  Logistics: "bg-amber-100 text-amber-800",
  Research: "bg-pink-100 text-pink-800",
  Operations: "bg-green-100 text-green-800",
  Board: "bg-violet-100 text-violet-800",
  Development: "bg-red-100 text-red-800",
  "Land Support": "bg-cyan-100 text-cyan-800",
  Expeditionary: "bg-slate-100 text-slate-800",
  "Senior Management": "bg-violet-100 text-violet-800",
};

const FALLBACK_BADGE_CLASS = "bg-secondary text-secondary-foreground";

export function departmentBadgeClassName(part: string): string {
  return DEPARTMENT_BADGE_CLASS[part] ?? FALLBACK_BADGE_CLASS;
}

// Shortened labels for the compact badge view only - the underlying stored
// value and Personal Information's full DEPARTMENT field still show the
// full name.
const DEPARTMENT_ABBREVIATIONS: Record<string, string> = {
  Communications: "COMS",
  Operations: "OPS",
  Logistics: "LOGS",
  Research: "RSCH",
  Development: "DEV",
  Fundraising: "FUND",
};

export function departmentBadgeLabel(part: string): string {
  return DEPARTMENT_ABBREVIATIONS[part] ?? part;
}

// Board/CEO/CFO share one section divider rather than three separate ones.
const DIVIDER_GROUP_OVERRIDES: Record<string, string> = {
  Board: "Senior Management",
  CEO: "Senior Management",
  CFO: "Senior Management",
};

export function dividerGroupLabel(bucket: string): string {
  return DIVIDER_GROUP_OVERRIDES[bucket] ?? bucket;
}
