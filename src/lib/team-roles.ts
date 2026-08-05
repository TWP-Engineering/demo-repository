// Predetermined roles a team member can be assigned in the Role picker.
// "Other" is handled separately in the UI (free-text), not stored literally.
export const ROLE_OPTIONS = [
  "Expedition Lead",
  "Research Lead",
  "Expedition Researcher",
  "Data Analyst",
  "Land Support",
  "Boat Captain",
  "Camp Manager",
  "Student Researcher",
  "Manager",
] as const;

// Each predetermined role gets a colored badge; anything else (legacy free
// text, custom "Other" entries) displays as plain text. Matched
// case-insensitively against the exact role text.
const HIGHLIGHTED_ROLE_CLASS: Record<string, string> = {
  "expedition lead": "bg-rose-600 text-white",
  "research lead": "bg-violet-600 text-white",
  "expedition researcher": "bg-sky-600 text-white",
  "data analyst": "bg-fuchsia-600 text-white",
  "land support": "bg-teal-600 text-white",
  "boat captain": "bg-lime-600 text-black",
  "camp manager": "bg-orange-600 text-white",
  "student researcher": "bg-cyan-600 text-white",
  manager: "bg-indigo-600 text-white",
};

export function highlightedRoleClassName(role: string | null): string | null {
  if (!role) return null;
  return HIGHLIGHTED_ROLE_CLASS[role.trim().toLowerCase()] ?? null;
}

// A person can hold multiple roles stored as a "/"-joined string (same
// convention as compound departments) - split into individual role names.
export function roleParts(role: string | null): string[] {
  if (!role) return [];
  return role
    .split("/")
    .map((part) => part.trim())
    .filter(Boolean);
}
