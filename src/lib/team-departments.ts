// Canonical department display/sort order. Anything not in this list (e.g.
// "Board", "Development") sorts after, alphabetically.
export const DEPARTMENT_ORDER = [
  "Management",
  "Fundraising",
  "Communications",
  "Logistics",
  "Research",
  "Operations",
] as const;

// A handful of team members carry a compound value (e.g.
// "Management/Fundraising") reflecting a hybrid role - bucket by the leading
// department for sorting/color purposes while still displaying the full
// original text.
export function departmentBucket(team: string | null): string {
  if (!team) return "Unassigned";
  const first = team.split("/")[0].trim();
  return first || "Unassigned";
}

export function departmentSortIndex(bucket: string): number {
  const index = DEPARTMENT_ORDER.indexOf(bucket as (typeof DEPARTMENT_ORDER)[number]);
  return index === -1 ? DEPARTMENT_ORDER.length : index;
}

// Fixed categorical palette (validated for CVD-safety and contrast against
// this app's light/dark surfaces) - one hue per bucket, assigned in a fixed
// order rather than cycled, so a department's color never shifts as data changes.
const DEPARTMENT_COLOR_CLASS: Record<string, string> = {
  Management: "text-[#2a78d6] dark:text-[#3987e5]",
  Fundraising: "text-[#eb6834] dark:text-[#d95926]",
  Communications: "text-[#1baf7a] dark:text-[#199e70]",
  Logistics: "text-[#eda100] dark:text-[#c98500]",
  Research: "text-[#e87ba4] dark:text-[#d55181]",
  Operations: "text-[#008300] dark:text-[#008300]",
  Board: "text-[#4a3aa7] dark:text-[#9085e9]",
  Development: "text-[#e34948] dark:text-[#e66767]",
};

export function departmentColorClassName(bucket: string): string {
  return DEPARTMENT_COLOR_CLASS[bucket] ?? "text-muted-foreground";
}
