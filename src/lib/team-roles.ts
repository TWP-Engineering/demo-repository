// Only these specific roles get a colored badge; everything else displays
// as plain text. Matched case-insensitively against the exact role text.
const HIGHLIGHTED_ROLE_CLASS: Record<string, string> = {
  "land support": "bg-teal-600 text-white",
  "expedition leader": "bg-rose-600 text-white",
  "expedition researcher": "bg-sky-600 text-white",
  "data analyst": "bg-fuchsia-600 text-white",
  "boat captain": "bg-lime-600 text-black",
};

export function highlightedRoleClassName(role: string | null): string | null {
  if (!role) return null;
  return HIGHLIGHTED_ROLE_CLASS[role.trim().toLowerCase()] ?? null;
}
