"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ExpeditionCalendar, type CalendarEvent } from "@/components/expedition-calendar";
import { ExpeditionPlanTable } from "@/components/expedition-plan-table";

export function ExpeditionOverview({ events }: { events: CalendarEvent[] }) {
  const [tab, setTab] = useState<"plan" | "calendar">("plan");
  const expeditionsOnly = events.filter((e) => e.type === "Expedition");

  return (
    <div className="space-y-4">
      <div className="flex w-fit rounded-md border p-0.5">
        <Button variant={tab === "plan" ? "default" : "ghost"} size="sm" onClick={() => setTab("plan")}>
          Plan
        </Button>
        <Button variant={tab === "calendar" ? "default" : "ghost"} size="sm" onClick={() => setTab("calendar")}>
          Calendar
        </Button>
      </div>

      {tab === "plan" ? <ExpeditionPlanTable events={expeditionsOnly} /> : <ExpeditionCalendar events={events} />}
    </div>
  );
}
