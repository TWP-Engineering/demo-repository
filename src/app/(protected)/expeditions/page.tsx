import { asc } from "drizzle-orm";
import { db } from "@/db";
import { events, eventPersonnel } from "@/db/expeditions-schema";
import type { CalendarEvent } from "@/components/expedition-calendar";
import { ExpeditionOverview } from "@/components/expedition-overview";

export default async function ExpeditionOverviewPage() {
  const [allEvents, allPersonnel] = await Promise.all([
    db.select().from(events).orderBy(asc(events.startDate)),
    db
      .select({ eventId: eventPersonnel.eventId, role: eventPersonnel.role, rawName: eventPersonnel.rawName })
      .from(eventPersonnel),
  ]);

  const personnelByEventId = new Map<number, CalendarEvent["personnel"]>();
  for (const p of allPersonnel) {
    const list = personnelByEventId.get(p.eventId) ?? [];
    list.push({ role: p.role, rawName: p.rawName });
    personnelByEventId.set(p.eventId, list);
  }

  const calendarEvents: CalendarEvent[] = allEvents.map((e) => ({
    ...e,
    personnel: personnelByEventId.get(e.id) ?? [],
  }));

  return (
    <div className="min-h-screen space-y-6 p-6 md:p-10">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Expedition Overview</h1>
        <p className="text-muted-foreground text-sm">Expedition plan and calendar</p>
      </div>

      <ExpeditionOverview events={calendarEvents} />
    </div>
  );
}
