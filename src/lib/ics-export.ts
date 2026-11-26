// Narrower than the full CalendarEvent type - this only needs the fields it
// actually renders, so callers (e.g. the export route, which reads events
// straight from the DB without the rest of CalendarEvent's sheet-mirrored
// fields) don't have to construct a full CalendarEvent just to export it.
export type ICSExportableEvent = {
  id: number;
  title: string;
  startDate: string;
  endDate: string;
  basin: string | null;
  river: string | null;
  notes: string | null;
  personnel: Array<{ role: string; rawName: string }>;
};

// Minimal RFC 5545 text escaping - commas, semicolons, newlines, and
// backslashes all need escaping inside a value.
function escapeText(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/,/g, "\\,").replace(/;/g, "\\;").replace(/\n/g, "\\n");
}

function toICSDate(dateStr: string): string {
  return dateStr.replace(/-/g, "");
}

// ICS all-day events use an exclusive DTEND (the day after the last day),
// unlike this app's own inclusive endDate.
function dayAfter(dateStr: string): string {
  const date = new Date(`${dateStr}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

function nowAsICSTimestamp(): string {
  return new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
}

export function buildICS(events: ICSExportableEvent[]): string {
  const dtstamp = nowAsICSTimestamp();

  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//TWP Operations//Expedition Calendar//EN", "CALSCALE:GREGORIAN"];

  for (const event of events) {
    const descriptionParts = [
      event.basin && `Basin: ${event.basin}`,
      event.river && `River: ${event.river}`,
      event.personnel.length > 0 && `Personnel: ${event.personnel.map((p) => `${p.role}: ${p.rawName}`).join(", ")}`,
      event.notes,
    ].filter((part): part is string => Boolean(part));

    lines.push(
      "BEGIN:VEVENT",
      `UID:event-${event.id}@twp-operations`,
      `DTSTAMP:${dtstamp}`,
      `DTSTART;VALUE=DATE:${toICSDate(event.startDate)}`,
      `DTEND;VALUE=DATE:${toICSDate(dayAfter(event.endDate))}`,
      `SUMMARY:${escapeText(event.title)}`
    );
    if (descriptionParts.length > 0) {
      lines.push(`DESCRIPTION:${escapeText(descriptionParts.join("\\n"))}`);
    }
    lines.push("END:VEVENT");
  }

  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}
