"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { formatDisplayDate } from "@/lib/utils";
import { computeTeamLocations, computeTeamAvailability } from "@/lib/team-locations";
import type { CalendarEvent } from "@/components/expedition-calendar";

export function TeamLocationsSidebar({
  events,
  members,
}: {
  events: CalendarEvent[];
  members: Array<{ id: number; name: string; surname: string }>;
}) {
  const today = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const [rangeStart, setRangeStart] = useState("");
  const [rangeEnd, setRangeEnd] = useState("");

  const locations = useMemo(() => computeTeamLocations(events, members, today), [events, members, today]);
  const availability = useMemo(
    () => (rangeStart && rangeEnd ? computeTeamAvailability(events, members, rangeStart, rangeEnd) : null),
    [events, members, rangeStart, rangeEnd]
  );

  return (
    <Card className="w-64 shrink-0 space-y-3 p-3">
      <h2 className="text-sm font-medium">Who&apos;s Where</h2>

      <div className="space-y-1">
        <label className="text-muted-foreground text-xs">Check availability for a date range</label>
        <div className="flex items-center gap-1">
          <Input type="date" className="h-8 text-xs" value={rangeStart} onChange={(e) => setRangeStart(e.target.value)} />
          <Input type="date" className="h-8 text-xs" value={rangeEnd} onChange={(e) => setRangeEnd(e.target.value)} />
        </div>
      </div>

      {availability ? (
        <ul className="space-y-2">
          {availability.map((a) => (
            <li key={a.memberId} className="text-xs">
              <div className="flex items-center justify-between gap-2">
                <Link href={`/reviews/${a.memberId}`} className="font-medium hover:underline">
                  {a.name}
                </Link>
                {a.available ? (
                  <Badge className="bg-emerald-600 text-white">Available</Badge>
                ) : (
                  <Badge variant="outline">Busy</Badge>
                )}
              </div>
              {a.conflictingTrip && <div className="text-muted-foreground">On {a.conflictingTrip}</div>}
            </li>
          ))}
          {availability.length === 0 && <p className="text-muted-foreground text-xs">No team members on record.</p>}
        </ul>
      ) : (
        <ul className="space-y-2">
          {locations.map((loc) => (
            <li key={loc.memberId} className="text-xs">
              <Link href={`/reviews/${loc.memberId}`} className="font-medium hover:underline">
                {loc.name}
              </Link>
              {loc.current ? (
                <div className="flex items-center gap-1">
                  <Badge variant="outline" className="bg-chart-1/20 text-chart-1 border-chart-1/40">
                    {loc.current.title}
                  </Badge>
                  <span className="text-muted-foreground">until {formatDisplayDate(loc.current.endDate)}</span>
                </div>
              ) : loc.next ? (
                <div className="text-muted-foreground">
                  Next: {loc.next.title} ({formatDisplayDate(loc.next.startDate)})
                </div>
              ) : (
                <div className="text-muted-foreground">No upcoming expedition</div>
              )}
            </li>
          ))}
          {locations.length === 0 && <p className="text-muted-foreground text-xs">No team members on record.</p>}
        </ul>
      )}
    </Card>
  );
}
