import type { CalendarEvent } from "@/components/expedition-calendar";

export type DoubleBooking = {
  personName: string;
  eventA: { id: number; title: string; startDate: string; endDate: string; role: string };
  eventB: { id: number; title: string; startDate: string; endDate: string; role: string };
};

function datesOverlap(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  return aStart <= bEnd && bStart <= aEnd;
}

// Flags the same person (matched by name, same convention used for
// sheet-synced personnel elsewhere) assigned to two Expedition events whose
// date ranges overlap. Packing/Other events aren't checked - a person
// legitimately overlapping their own prep day with the trip it's for isn't
// a conflict.
export function findDoubleBookings(events: CalendarEvent[]): DoubleBooking[] {
  const expeditions = events.filter((e) => e.type === "Expedition");
  const conflicts: DoubleBooking[] = [];

  for (let i = 0; i < expeditions.length; i++) {
    for (let j = i + 1; j < expeditions.length; j++) {
      const a = expeditions[i];
      const b = expeditions[j];
      if (!datesOverlap(a.startDate, a.endDate, b.startDate, b.endDate)) continue;

      for (const pa of a.personnel) {
        const nameA = pa.rawName.trim().toLowerCase();
        if (!nameA) continue;
        for (const pb of b.personnel) {
          if (pb.rawName.trim().toLowerCase() !== nameA) continue;

          conflicts.push({
            personName: pa.rawName,
            eventA: { id: a.id, title: a.title, startDate: a.startDate, endDate: a.endDate, role: pa.role },
            eventB: { id: b.id, title: b.title, startDate: b.startDate, endDate: b.endDate, role: pb.role },
          });
        }
      }
    }
  }

  return conflicts;
}
