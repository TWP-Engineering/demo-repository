import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDisplayDate } from "@/lib/utils";
import type { CalendarEvent } from "@/components/expedition-calendar";
import { EditExpeditionDialog } from "@/components/edit-expedition-dialog";
import { DeleteExpeditionButton } from "@/components/delete-expedition-button";

// Mirrors the "2026 Expeditions Plan" sheet's own columns (Basin, River,
// Code, Start, End, Personnel) - this table IS the plan, just sourced from
// the synced data instead of the sheet directly.
export function ExpeditionPlanTable({ events }: { events: CalendarEvent[] }) {
  const sorted = [...events].sort((a, b) => a.startDate.localeCompare(b.startDate));

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Code</TableHead>
          <TableHead>River</TableHead>
          <TableHead>Basin</TableHead>
          <TableHead>Start</TableHead>
          <TableHead>End</TableHead>
          <TableHead>Personnel</TableHead>
          <TableHead />
        </TableRow>
      </TableHeader>
      <TableBody>
        {sorted.map((event) => (
          <TableRow key={event.id}>
            <TableCell className="font-medium">{event.code ?? "—"}</TableCell>
            <TableCell>{event.river ?? "—"}</TableCell>
            <TableCell>{event.basin ?? "—"}</TableCell>
            <TableCell>{formatDisplayDate(event.startDate)}</TableCell>
            <TableCell>{formatDisplayDate(event.endDate)}</TableCell>
            <TableCell className="max-w-xs">
              {event.personnel.length === 0 ? (
                <span className="text-muted-foreground">—</span>
              ) : (
                <span className="text-sm">{event.personnel.map((p) => p.rawName).join(", ")}</span>
              )}
            </TableCell>
            <TableCell>
              <div className="flex items-center gap-1">
                <EditExpeditionDialog event={event} />
                <DeleteExpeditionButton eventId={event.id} />
              </div>
            </TableCell>
          </TableRow>
        ))}
        {sorted.length === 0 && (
          <TableRow>
            <TableCell colSpan={7} className="text-muted-foreground text-center">
              No expeditions yet.
            </TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  );
}
