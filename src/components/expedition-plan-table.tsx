"use client";

import { Fragment, useMemo, useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn, formatDisplayDate } from "@/lib/utils";
import type { CalendarEvent } from "@/components/expedition-calendar";
import { EditExpeditionDialog } from "@/components/edit-expedition-dialog";
import { DeleteExpeditionButton } from "@/components/delete-expedition-button";

const COLUMN_COUNT = 9;

type SortMode = "date" | "country" | "expedition";

const SELECT_CLASS =
  "h-9 min-w-0 rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 md:text-sm dark:bg-input/30";

// Matches on Code, River, Basin, Country, and any assigned person's role or
// name - covers "search by country, or rivers" and "research lead and
// expedition lead" in one box rather than several separate filter fields.
function matchesSearch(event: CalendarEvent, query: string): boolean {
  if (!query) return true;
  const haystack = [
    event.code,
    event.river,
    event.basin,
    event.country,
    event.title,
    ...event.personnel.flatMap((p) => [p.role, p.rawName]),
  ]
    .filter((v): v is string => Boolean(v))
    .join(" ")
    .toLowerCase();
  return haystack.includes(query.toLowerCase());
}

// Clusters expeditions that share a color next to each other (ordered by
// that color group's earliest start date), with uncolored expeditions
// - usually the majority - placed after all colored ones instead of
// dominating the top of the list just because one of them starts earliest.
function sortByColorThenDate(events: CalendarEvent[]): CalendarEvent[] {
  const byColor = new Map<string, CalendarEvent[]>();
  for (const event of events) {
    const key = event.color ?? "";
    const list = byColor.get(key) ?? [];
    list.push(event);
    byColor.set(key, list);
  }

  const groups = Array.from(byColor.entries()).map(([color, groupEvents]) => ({
    color: color || null,
    events: [...groupEvents].sort((a, b) => a.startDate.localeCompare(b.startDate)),
  }));

  groups.sort((a, b) => {
    if (a.color === null && b.color !== null) return 1;
    if (a.color !== null && b.color === null) return -1;
    return a.events[0].startDate.localeCompare(b.events[0].startDate);
  });

  return groups.flatMap((g) => g.events);
}

function sortEvents(events: CalendarEvent[], mode: SortMode): CalendarEvent[] {
  if (mode === "date") return sortByColorThenDate(events);

  if (mode === "country") {
    return [...events].sort((a, b) => {
      if (!a.country && b.country) return 1;
      if (a.country && !b.country) return -1;
      return (a.country ?? "").localeCompare(b.country ?? "") || a.startDate.localeCompare(b.startDate);
    });
  }

  // "expedition" - alphabetical by whatever identifies the trip, same
  // fallback order used for its title (code, then river).
  return [...events].sort((a, b) => (a.code || a.river || a.title).localeCompare(b.code || b.river || b.title));
}

// Mirrors the "2026 Expeditions Plan" sheet's own columns (Basin, River,
// Code, Start, End, Personnel) - this table IS the plan, just sourced from
// the synced data instead of the sheet directly. The rest of the sheet's
// columns live behind a per-row "More" toggle instead of cluttering the
// main table. Rows with a chosen color are tinted that color and clustered
// together when sorted by date.
export function ExpeditionPlanTable({ events, isAdmin }: { events: CalendarEvent[]; isAdmin: boolean }) {
  const [sortMode, setSortMode] = useState<SortMode>("date");
  const [search, setSearch] = useState("");
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [priorityFilter, setPriorityFilter] = useState<string | null>(null);

  const statusOptions = useMemo(
    () => Array.from(new Set(events.map((e) => e.status).filter((v): v is string => Boolean(v)))).sort(),
    [events]
  );
  const priorityOptions = useMemo(
    () => Array.from(new Set(events.map((e) => e.priorityRanking).filter((v): v is string => Boolean(v)))).sort(),
    [events]
  );

  const sorted = useMemo(() => {
    const filtered = events.filter(
      (e) =>
        matchesSearch(e, search) &&
        (statusFilter === null || e.status === statusFilter) &&
        (priorityFilter === null || e.priorityRanking === priorityFilter)
    );
    return sortEvents(filtered, sortMode);
  }, [events, search, sortMode, statusFilter, priorityFilter]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Input
          placeholder="Search by code, river, basin, country, or personnel..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-xs"
        />
        <select className={SELECT_CLASS} value={sortMode} onChange={(e) => setSortMode(e.target.value as SortMode)}>
          <option value="date">Sort: Date</option>
          <option value="country">Sort: Country</option>
          <option value="expedition">Sort: Expedition</option>
        </select>
      </div>

      {(statusOptions.length > 0 || priorityOptions.length > 0) && (
        <div className="flex flex-wrap items-center gap-2">
          {statusOptions.length > 0 && (
            <FilterChipGroup label="Status" options={statusOptions} selected={statusFilter} onChange={setStatusFilter} />
          )}
          {priorityOptions.length > 0 && (
            <FilterChipGroup label="Priority" options={priorityOptions} selected={priorityFilter} onChange={setPriorityFilter} />
          )}
        </div>
      )}

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead />
            <TableHead>Code</TableHead>
            <TableHead>River</TableHead>
            <TableHead>Basin</TableHead>
            <TableHead>Country</TableHead>
            <TableHead>Start</TableHead>
            <TableHead>End</TableHead>
            <TableHead>Personnel</TableHead>
            <TableHead />
          </TableRow>
        </TableHeader>
        <TableBody>
          {sorted.map((event) => {
            const expanded = expandedId === event.id;
            // A faint alpha like the old 1a (10%) all but disappears against
            // light theme's white background, even though it read fine
            // against dark theme's near-black - 40% is still a tint (regular
            // row text stays legible) but now holds up in both themes.
            const tint = event.color ? { backgroundColor: `${event.color}66` } : undefined;
            return (
              <Fragment key={event.id}>
                <TableRow style={tint}>
                  <TableCell className="w-8">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      title={expanded ? "Hide more fields" : "Show more fields"}
                      onClick={() => setExpandedId(expanded ? null : event.id)}
                    >
                      {expanded ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
                    </Button>
                  </TableCell>
                  <TableCell className="font-medium">{event.code ?? "—"}</TableCell>
                  <TableCell>{event.river ?? "—"}</TableCell>
                  <TableCell>{event.basin ?? "—"}</TableCell>
                  <TableCell>{event.country ?? "—"}</TableCell>
                  <TableCell>{formatDisplayDate(event.startDate)}</TableCell>
                  <TableCell>{formatDisplayDate(event.endDate)}</TableCell>
                  <TableCell className="max-w-xs">
                    {event.personnel.length === 0 ? (
                      <span className="text-muted-foreground">—</span>
                    ) : (
                      <span className="block truncate text-sm" title={event.personnel.map((p) => p.rawName).join(", ")}>
                        {event.personnel.map((p) => p.rawName).join(", ")}
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {isAdmin && (
                      <div className="flex items-center justify-end gap-1">
                        <EditExpeditionDialog event={event} />
                        <DeleteExpeditionButton eventId={event.id} />
                      </div>
                    )}
                  </TableCell>
                </TableRow>
                {expanded && (
                  <TableRow>
                    <TableCell colSpan={COLUMN_COUNT} className="bg-muted/30">
                      <ExpeditionMoreFields event={event} />
                    </TableCell>
                  </TableRow>
                )}
              </Fragment>
            );
          })}
          {sorted.length === 0 && (
            <TableRow>
              <TableCell colSpan={COLUMN_COUNT} className="text-muted-foreground text-center">
                {events.length === 0 ? "No expeditions yet." : "No expeditions match your search."}
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}

function FilterChipGroup({
  label,
  options,
  selected,
  onChange,
}: {
  label: string;
  options: string[];
  selected: string | null;
  onChange: (value: string | null) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="text-muted-foreground text-xs">{label}:</span>
      {options.map((option) => {
        const active = selected === option;
        return (
          <button
            key={option}
            type="button"
            onClick={() => onChange(active ? null : option)}
            className={cn(
              "rounded-full border px-2.5 py-0.5 text-xs transition-colors",
              active ? "border-primary bg-primary text-primary-foreground" : "hover:bg-accent"
            )}
          >
            {option}
          </button>
        );
      })}
    </div>
  );
}

function ExpeditionMoreFields({ event }: { event: CalendarEvent }) {
  const fields: Array<[string, string | null]> = [
    ["Category", event.category],
    ["Country", event.country],
    ["Status", event.status],
    ["Priority ranking", event.priorityRanking],
    ["Est. distance (km)", event.estimatedDistance],
    ["Typical seasonality", event.typicalSeasonality],
    ["Water reliability", event.waterReliability],
    ["Feasible period", event.feasiblePeriod],
    ["Optimal period", event.optimalPeriod],
    ["River habitat", event.riverHabitat],
    ["Watercraft", event.watercraft],
    ["Wildlife rating", event.wildlifeRating],
    ["Max allocated days", event.maxAllocatedDays !== null ? String(event.maxAllocatedDays) : null],
    ["Prep/pack days either side", event.prepPackDays !== null ? String(event.prepPackDays) : null],
    ["Permits & permissions", event.permitsPermissions === null ? null : event.permitsPermissions ? "Yes" : "No"],
    ["Storytelling importance", event.storytellingImportance],
    ["River Recce documents", event.riverRecceDocuments],
    ["River justification", event.riverJustification],
    ["Strategic reason", event.strategicReason],
    ["Notes", event.notes],
  ].filter((pair): pair is [string, string] => Boolean(pair[1]));

  if (fields.length === 0) {
    return <p className="text-muted-foreground py-2 text-sm">No additional details on record.</p>;
  }

  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-2 py-2 sm:grid-cols-2 lg:grid-cols-3">
      {fields.map(([label, value]) => (
        <div key={label}>
          <dt className="text-muted-foreground text-xs">{label}</dt>
          <dd className="text-sm">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
