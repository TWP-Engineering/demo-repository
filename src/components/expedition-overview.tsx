"use client";

import { useMemo, useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ExpeditionCalendar, type CalendarEvent } from "@/components/expedition-calendar";
import { ExpeditionPlanTable } from "@/components/expedition-plan-table";
import { AddEventDialog } from "@/components/add-event-dialog";
import { TeamLocationsSidebar } from "@/components/team-locations-sidebar";
import { DoubleBookingBanner } from "@/components/double-booking-banner";
import { findDoubleBookings } from "@/lib/expedition-conflicts";

export function ExpeditionOverview({
  events,
  isAdmin,
  teamMembers,
}: {
  events: CalendarEvent[];
  isAdmin: boolean;
  teamMembers: Array<{ id: number; name: string; surname: string }>;
}) {
  const [tab, setTab] = useState<"plan" | "calendar">("plan");
  const expeditionsOnly = events.filter((e) => e.type === "Expedition");
  const conflicts = useMemo(() => findDoubleBookings(events), [events]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex w-fit rounded-md border p-0.5">
          <Button variant={tab === "plan" ? "default" : "ghost"} size="sm" onClick={() => setTab("plan")}>
            Plan
          </Button>
          <Button variant={tab === "calendar" ? "default" : "ghost"} size="sm" onClick={() => setTab("calendar")}>
            Calendar
          </Button>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" asChild>
            <a href="/api/expeditions/export.ics" download>
              <Download className="size-3.5" /> Export
            </a>
          </Button>
          {tab === "plan" && isAdmin && <AddEventDialog expeditionOptions={expeditionsOnly} />}
        </div>
      </div>

      <DoubleBookingBanner conflicts={conflicts} isAdmin={isAdmin} />

      <div className="flex items-start gap-4">
        <TeamLocationsSidebar events={events} members={teamMembers} />
        <div className="min-w-0 flex-1">
          {tab === "plan" ? (
            <ExpeditionPlanTable events={expeditionsOnly} isAdmin={isAdmin} />
          ) : (
            <ExpeditionCalendar events={events} isAdmin={isAdmin} />
          )}
        </div>
      </div>
    </div>
  );
}
