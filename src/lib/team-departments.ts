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

// Fixed solid-fill badge classes - one per department, assigned once and
// never cycled, so a department's color never shifts as data changes.
// Matches this app's existing badge convention (fleet-badges.tsx): a single
// Tailwind shade plus whichever text color reads best on it, rather than
// separate light/dark variants.
const DEPARTMENT_BADGE_CLASS: Record<string, string> = {
  CEO: "bg-blue-600 text-white",
  CFO: "bg-indigo-600 text-white",
  Fundraising: "bg-orange-500 text-black",
  Communications: "bg-emerald-600 text-white",
  Logistics: "bg-amber-500 text-black",
  Research: "bg-pink-500 text-white",
  Operations: "bg-green-700 text-white",
  Board: "bg-violet-600 text-white",
  Development: "bg-red-600 text-white",
  "Land Support": "bg-cyan-600 text-white",
  Expeditionary: "bg-slate-500 text-white",
};

const FALLBACK_BADGE_CLASS = "bg-secondary text-secondary-foreground";

export function departmentBadgeClassName(part: string): string {
  return DEPARTMENT_BADGE_CLASS[part] ?? FALLBACK_BADGE_CLASS;
}
