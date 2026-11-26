import type { CalendarEvent } from "@/components/expedition-calendar";

export type TeamLocation = {
  memberId: number;
  name: string;
  current: { title: string; endDate: string } | null;
  next: { title: string; startDate: string } | null;
};

function datesOverlap(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  return aStart <= bEnd && bStart <= aEnd;
}

// One row per team member: where they are today (if assigned to an
// Expedition event covering today), or their next upcoming one otherwise.
// Matches personnel by name against the roster, same convention used
// elsewhere for sheet-synced personnel.
export function computeTeamLocations(
  events: CalendarEvent[],
  members: Array<{ id: number; name: string; surname: string }>,
  today: string
): TeamLocation[] {
  const expeditions = events.filter((e) => e.type === "Expedition");

  return members
    .map((member) => {
      const fullName = `${member.name} ${member.surname}`.trim().toLowerCase();
      const assigned = expeditions.filter((e) => e.personnel.some((p) => p.rawName.trim().toLowerCase() === fullName));

      const current = assigned.find((e) => e.startDate <= today && today <= e.endDate) ?? null;
      const upcoming = assigned
        .filter((e) => e.startDate > today)
        .sort((a, b) => a.startDate.localeCompare(b.startDate))[0];

      return {
        memberId: member.id,
        name: `${member.name} ${member.surname}`,
        current: current ? { title: current.title, endDate: current.endDate } : null,
        next: !current && upcoming ? { title: upcoming.title, startDate: upcoming.startDate } : null,
      };
    })
    .sort((a, b) => {
      if (a.current && !b.current) return -1;
      if (!a.current && b.current) return 1;
      return a.name.localeCompare(b.name);
    });
}

export type TeamAvailability = {
  memberId: number;
  name: string;
  available: boolean;
  conflictingTrip: string | null;
};

// For staffing a new expedition: who's free across a given date range vs
// already assigned to something else that overlaps it.
export function computeTeamAvailability(
  events: CalendarEvent[],
  members: Array<{ id: number; name: string; surname: string }>,
  rangeStart: string,
  rangeEnd: string
): TeamAvailability[] {
  const expeditions = events.filter((e) => e.type === "Expedition");

  return members
    .map((member) => {
      const fullName = `${member.name} ${member.surname}`.trim().toLowerCase();
      const conflict = expeditions.find(
        (e) => e.personnel.some((p) => p.rawName.trim().toLowerCase() === fullName) && datesOverlap(e.startDate, e.endDate, rangeStart, rangeEnd)
      );

      return {
        memberId: member.id,
        name: `${member.name} ${member.surname}`,
        available: !conflict,
        conflictingTrip: conflict?.title ?? null,
      };
    })
    .sort((a, b) => {
      if (a.available && !b.available) return -1;
      if (!a.available && b.available) return 1;
      return a.name.localeCompare(b.name);
    });
}
