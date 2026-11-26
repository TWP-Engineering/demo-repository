import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { events, eventPersonnel } from "@/db/expeditions-schema";
import { buildICS, type ICSExportableEvent } from "@/lib/ics-export";

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [allEvents, allPersonnel] = await Promise.all([
    db.select().from(events),
    db
      .select({ eventId: eventPersonnel.eventId, role: eventPersonnel.role, rawName: eventPersonnel.rawName })
      .from(eventPersonnel),
  ]);

  const personnelByEventId = new Map<number, ICSExportableEvent["personnel"]>();
  for (const p of allPersonnel) {
    const list = personnelByEventId.get(p.eventId) ?? [];
    list.push({ role: p.role, rawName: p.rawName });
    personnelByEventId.set(p.eventId, list);
  }

  const exportableEvents: ICSExportableEvent[] = allEvents.map((e) => ({
    id: e.id,
    title: e.title,
    startDate: e.startDate,
    endDate: e.endDate,
    basin: e.basin,
    river: e.river,
    notes: e.notes,
    personnel: personnelByEventId.get(e.id) ?? [],
  }));

  const ics = buildICS(exportableEvents);

  return new NextResponse(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="twp-expeditions.ics"',
    },
  });
}
