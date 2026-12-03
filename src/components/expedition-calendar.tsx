"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { formatDisplayDate } from "@/lib/utils";
import { AddEventDialog } from "@/components/add-event-dialog";
import { EditExpeditionDialog } from "@/components/edit-expedition-dialog";
import { DeleteExpeditionButton } from "@/components/delete-expedition-button";

export type CalendarEvent = {
  id: number;
  type: "Expedition" | "Packing" | "Other";
  title: string;
  startDate: string;
  endDate: string;
  notes: string | null;
  code: string | null;
  basin: string | null;
  river: string | null;
  color: string | null;
  relatedEventId: number | null;
  personnel: { role: string; rawName: string }[];

  // Rest of the "2026 Expeditions Plan" sheet's columns - see
  // expeditions-schema.ts for why these are mostly free text.
  category: string | null;
  country: string | null;
  status: string | null;
  priorityRanking: string | null;
  estimatedDistance: string | null;
  typicalSeasonality: string | null;
  waterReliability: string | null;
  feasiblePeriod: string | null;
  optimalPeriod: string | null;
  riverHabitat: string | null;
  watercraft: string | null;
  wildlifeRating: string | null;
  maxAllocatedDays: number | null;
  permitsPermissions: boolean | null;
  prepPackDays: number | null;
  riverJustification: string | null;
  strategicReason: string | null;
  riverRecceDocuments: string | null;
  storytellingImportance: string | null;

  // Pre/post-expedition email automation (Expedition events only).
  sendAutomatedEmails: boolean;
  preExpeditionEmailSentAt: string | null;
  postExpeditionEmailSentAt: string | null;
};

const EVENT_TYPES: CalendarEvent["type"][] = ["Expedition", "Packing", "Other"];

// Base look per type - shape and border stay the same everywhere; Packing's
// dotted border is its one fixed visual distinction. Expedition's own
// entry here is just the fallback for one with no color chosen yet.
const EVENT_TYPE_STYLES: Record<CalendarEvent["type"], string> = {
  Expedition: "bg-chart-1/20 text-chart-1 border-chart-1/40",
  Packing: "bg-chart-4/20 text-chart-4 border-chart-4/40 border-dotted",
  Other: "bg-chart-3/20 text-chart-3 border-chart-3/40",
};

// White or near-black text, whichever contrasts better against a given hex
// color - makes a solid-filled chip readable regardless of which color was
// picked, independent of light/dark theme.
function contrastTextFor(hex: string): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.6 ? "#1a1a1a" : "#ffffff";
}

// Shape/border stay identical across all events of a type - only the
// background/text color (Expedition) or border style (Packing) varies.
// An Expedition's `color` is a user-chosen hex value (see EventColorPicker),
// applied as a solid fill (not a translucent tint) so it reads the same way
// in both light and dark theme - a translucent overlay reads vividly against
// dark theme's near-black page background but washes out to a pale,
// barely-distinguishable tint against light theme's white. With no color
// chosen, it falls back to the default Expedition look.
function eventStyle(event: CalendarEvent): { className: string; style?: { backgroundColor: string; color: string; borderColor: string } } {
  if (event.type === "Expedition" && event.color) {
    return {
      className: "border",
      style: { backgroundColor: event.color, color: contrastTextFor(event.color), borderColor: event.color },
    };
  }
  return { className: EVENT_TYPE_STYLES[event.type] };
}

const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_LABELS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function toDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function eventCoversDate(event: CalendarEvent, dateKey: string): boolean {
  return event.startDate <= dateKey && dateKey <= event.endDate;
}

// 6 full weeks (42 days) covers every possible month layout without
// conditionally rendering a 5th/6th row.
function buildMonthDays(year: number, month: number): Date[] {
  const firstOfMonth = new Date(Date.UTC(year, month, 1));
  const start = new Date(firstOfMonth);
  start.setUTCDate(start.getUTCDate() - start.getUTCDay());

  const days: Date[] = [];
  const cursor = new Date(start);
  for (let i = 0; i < 42; i++) {
    days.push(new Date(cursor));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return days;
}

export function ExpeditionCalendar({ events, isAdmin }: { events: CalendarEvent[]; isAdmin: boolean }) {
  const today = useMemo(() => new Date(), []);
  const [view, setView] = useState<"month" | "year">("month");
  const [year, setYear] = useState(today.getUTCFullYear());
  const [month, setMonth] = useState(today.getUTCMonth());
  const [visibleTypes, setVisibleTypes] = useState<Set<CalendarEvent["type"]>>(new Set(EVENT_TYPES));

  const visibleEvents = useMemo(() => events.filter((e) => visibleTypes.has(e.type)), [events, visibleTypes]);
  const expeditionOptions = useMemo(() => events.filter((e) => e.type === "Expedition"), [events]);

  function toggleType(type: CalendarEvent["type"]) {
    setVisibleTypes((prev) => {
      const next = new Set(prev);
      if (next.has(type)) next.delete(type);
      else next.add(type);
      return next;
    });
  }

  function goToMonth(targetYear: number, targetMonth: number) {
    setYear(targetYear + Math.floor(targetMonth / 12));
    setMonth(((targetMonth % 12) + 12) % 12);
    setView("month");
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => (view === "month" ? goToMonth(year, month - 1) : setYear((y) => y - 1))}
          >
            ←
          </Button>
          <div className="w-40 text-center font-medium">{view === "month" ? `${MONTH_LABELS[month]} ${year}` : year}</div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => (view === "month" ? goToMonth(year, month + 1) : setYear((y) => y + 1))}
          >
            →
          </Button>
          <Button variant="ghost" size="sm" onClick={() => goToMonth(today.getUTCFullYear(), today.getUTCMonth())}>
            Today
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded-md border p-0.5">
            <Button variant={view === "month" ? "default" : "ghost"} size="sm" onClick={() => setView("month")}>
              Month
            </Button>
            <Button variant={view === "year" ? "default" : "ghost"} size="sm" onClick={() => setView("year")}>
              Year
            </Button>
          </div>
          {isAdmin && <AddEventDialog expeditionOptions={expeditionOptions} />}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {EVENT_TYPES.map((type) => (
          <button
            key={type}
            onClick={() => toggleType(type)}
            className={`rounded-full border px-3 py-1 text-xs font-medium transition-opacity ${EVENT_TYPE_STYLES[type]} ${
              visibleTypes.has(type) ? "" : "opacity-30"
            }`}
          >
            {type}
          </button>
        ))}
      </div>

      {view === "month" ? (
        <MonthView year={year} month={month} events={visibleEvents} isAdmin={isAdmin} />
      ) : (
        <YearView year={year} events={visibleEvents} isAdmin={isAdmin} onSelectMonth={(m) => goToMonth(year, m)} />
      )}
    </div>
  );
}

function MonthView({
  year,
  month,
  events,
  isAdmin,
}: {
  year: number;
  month: number;
  events: CalendarEvent[];
  isAdmin: boolean;
}) {
  const days = useMemo(() => buildMonthDays(year, month), [year, month]);

  return (
    <Card className="p-4">
      <div className="text-muted-foreground grid grid-cols-7 gap-px text-xs font-medium">
        {WEEKDAY_LABELS.map((label) => (
          <div key={label} className="px-2 pb-2">
            {label}
          </div>
        ))}
      </div>
      <div className="bg-border grid grid-cols-7 gap-px overflow-hidden rounded-md border">
        {days.map((day) => {
          const dateKey = toDateKey(day);
          const inMonth = day.getUTCMonth() === month;
          const dayEvents = events.filter((e) => eventCoversDate(e, dateKey));

          return (
            <div key={dateKey} className={`bg-card min-h-28 space-y-1 p-1.5 ${inMonth ? "" : "opacity-40"}`}>
              <div className="text-muted-foreground text-xs">{day.getUTCDate()}</div>
              {dayEvents.map((event) => (
                <EventPopover key={event.id} event={event} isAdmin={isAdmin}>
                  <button
                    style={eventStyle(event).style}
                    className={`block w-full truncate rounded border px-1.5 py-0.5 text-left text-[11px] ${eventStyle(event).className}`}
                  >
                    {event.title}
                  </button>
                </EventPopover>
              ))}
            </div>
          );
        })}
      </div>
    </Card>
  );
}

function YearView({
  year,
  events,
  isAdmin,
  onSelectMonth,
}: {
  year: number;
  events: CalendarEvent[];
  isAdmin: boolean;
  onSelectMonth: (month: number) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {MONTH_LABELS.map((label, month) => {
        const monthStart = toDateKey(new Date(Date.UTC(year, month, 1)));
        const monthEnd = toDateKey(new Date(Date.UTC(year, month + 1, 0)));
        const monthEvents = events.filter((e) => e.startDate <= monthEnd && e.endDate >= monthStart);

        return (
          <div key={label} onClick={() => onSelectMonth(month)} className="cursor-pointer text-left">
            <Card className="hover:bg-accent h-full p-4 transition-colors">
              <div className="mb-2 font-medium">{label}</div>
              {monthEvents.length === 0 ? (
                <div className="text-muted-foreground text-xs">No events</div>
              ) : (
                <ul className="space-y-1">
                  {monthEvents.map((event) => (
                    <li key={event.id}>
                      <EventPopover event={event} isAdmin={isAdmin}>
                        <button
                          type="button"
                          onClick={(e) => e.stopPropagation()}
                          style={eventStyle(event).style}
                          className={`block w-full truncate rounded border px-1.5 py-0.5 text-left text-[11px] ${eventStyle(event).className}`}
                        >
                          {event.title}
                        </button>
                      </EventPopover>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        );
      })}
    </div>
  );
}

function EventPopover({ event, isAdmin, children }: { event: CalendarEvent; isAdmin: boolean; children: ReactNode }) {
  return (
    <Popover>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent className="w-80 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="font-medium">{event.title}</div>
          <Badge variant="outline" style={eventStyle(event).style} className={eventStyle(event).className}>
            {event.type}
          </Badge>
        </div>
        <div className="text-muted-foreground text-xs">
          {formatDisplayDate(event.startDate)} – {formatDisplayDate(event.endDate)}
        </div>
        {(event.basin || event.river || event.country) && (
          <div className="text-xs">{[event.basin, event.river, event.country].filter(Boolean).join(" · ")}</div>
        )}
        {(event.category || event.status) && (
          <div className="text-muted-foreground text-xs">{[event.category, event.status].filter(Boolean).join(" · ")}</div>
        )}
        {event.personnel.length > 0 && (
          <div className="space-y-0.5 text-xs">
            {event.personnel.map((p, i) => (
              <div key={i}>
                <span className="text-muted-foreground">{p.role}:</span> {p.rawName}
              </div>
            ))}
          </div>
        )}
        {event.notes && <div className="text-muted-foreground text-xs">{event.notes}</div>}
        {event.type === "Expedition" && isAdmin && (
          <div className="flex items-center justify-end gap-1 border-t pt-2">
            <EditExpeditionDialog event={event} />
            <DeleteExpeditionButton eventId={event.id} />
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
