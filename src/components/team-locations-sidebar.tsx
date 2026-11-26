"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronDown, Users } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
  const [collapsed, setCollapsed] = useState(false);
  const [rangeStart, setRangeStart] = useState("");
  const [rangeEnd, setRangeEnd] = useState("");
  const [search, setSearch] = useState("");

  const locations = useMemo(() => computeTeamLocations(events, members, today), [events, members, today]);
  const availability = useMemo(
    () => (rangeStart && rangeEnd ? computeTeamAvailability(events, members, rangeStart, rangeEnd) : null),
    [events, members, rangeStart, rangeEnd]
  );

  const query = search.trim().toLowerCase();
  const filteredLocations = useMemo(
    () => (query ? locations.filter((loc) => loc.name.toLowerCase().includes(query)) : locations),
    [locations, query]
  );
  const filteredAvailability = useMemo(
    () => (availability && query ? availability.filter((a) => a.name.toLowerCase().includes(query)) : availability),
    [availability, query]
  );

  return (
    <Card className="w-64 shrink-0 space-y-3 p-3">
      <Button
        variant="ghost"
        size="sm"
        className="-m-1 flex w-[calc(100%+0.5rem)] items-center justify-between px-1 font-medium"
        onClick={() => setCollapsed((v) => !v)}
      >
        <span className="flex items-center gap-2">
          <Users className="size-3.5" /> Who&apos;s Where
        </span>
        <ChevronDown className={`size-4 transition-transform ${collapsed ? "-rotate-90" : ""}`} />
      </Button>

      {!collapsed && (
        <>
          <Input
            placeholder="Search team members..."
            className="h-8 text-xs"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <div className="space-y-1">
            <label className="text-muted-foreground text-xs">Check availability for a date range</label>
            <div className="flex items-center gap-1">
              <Input type="date" className="h-8 text-xs" value={rangeStart} onChange={(e) => setRangeStart(e.target.value)} />
              <Input type="date" className="h-8 text-xs" value={rangeEnd} onChange={(e) => setRangeEnd(e.target.value)} />
            </div>
          </div>

          {filteredAvailability ? (
            <ul className="space-y-2">
              {filteredAvailability.map((a) => (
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
              {filteredAvailability.length === 0 && (
                <p className="text-muted-foreground text-xs">
                  {availability && availability.length > 0 ? "No match." : "No team members on record."}
                </p>
              )}
            </ul>
          ) : (
            <ul className="space-y-2">
              {filteredLocations.map((loc) => (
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
              {filteredLocations.length === 0 && (
                <p className="text-muted-foreground text-xs">
                  {locations.length > 0 ? "No match." : "No team members on record."}
                </p>
              )}
            </ul>
          )}
        </>
      )}
    </Card>
  );
}
