"use client";

import { useMemo, useState } from "react";
import { Users, TriangleAlert, ChevronDown, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ExpeditionCalendar, type CalendarEvent } from "@/components/expedition-calendar";
import { ExpeditionPlanTable } from "@/components/expedition-plan-table";
import { AddEventDialog } from "@/components/add-event-dialog";
import { TeamLocationsSidebar } from "@/components/team-locations-sidebar";
import { findDoubleBookings } from "@/lib/expedition-conflicts";
import { formatDisplayDate } from "@/lib/utils";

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
  const [showSidebar, setShowSidebar] = useState(false);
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
          <Button variant={showSidebar ? "default" : "outline"} size="sm" onClick={() => setShowSidebar((v) => !v)}>
            <Users className="size-3.5" /> Who&apos;s Where
          </Button>
          <Button variant="outline" size="sm" asChild>
            <a href="/api/expeditions/export.ics" download>
              <Download className="size-3.5" /> Export
            </a>
          </Button>
          {tab === "plan" && isAdmin && <AddEventDialog expeditionOptions={expeditionsOnly} />}
        </div>
      </div>

      {conflicts.length > 0 && (
        <Card className="border-destructive/40 bg-destructive/10 p-3">
          <details className="group">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-medium">
              <span className="flex items-center gap-2">
                <TriangleAlert className="text-destructive size-4" />
                {conflicts.length} double-booking{conflicts.length === 1 ? "" : "s"} detected
              </span>
              <ChevronDown className="size-4 transition-transform group-open:rotate-180" />
            </summary>
            <ul className="mt-2 space-y-1 text-xs">
              {conflicts.map((c, i) => (
                <li key={i}>
                  <span className="font-medium">{c.personName}</span> is on both{" "}
                  <span className="font-medium">{c.eventA.title}</span> ({formatDisplayDate(c.eventA.startDate)} –{" "}
                  {formatDisplayDate(c.eventA.endDate)}) and <span className="font-medium">{c.eventB.title}</span> (
                  {formatDisplayDate(c.eventB.startDate)} – {formatDisplayDate(c.eventB.endDate)})
                </li>
              ))}
            </ul>
          </details>
        </Card>
      )}

      <div className="flex items-start gap-4">
        <div className="min-w-0 flex-1">
          {tab === "plan" ? (
            <ExpeditionPlanTable events={expeditionsOnly} isAdmin={isAdmin} />
          ) : (
            <ExpeditionCalendar events={events} isAdmin={isAdmin} />
          )}
        </div>
        {showSidebar && <TeamLocationsSidebar events={events} members={teamMembers} />}
      </div>
    </div>
  );
}
