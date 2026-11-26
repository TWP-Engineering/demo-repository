import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { formatDisplayDate } from "@/lib/utils";

export type ExpeditionHistoryEntry = {
  id: number;
  title: string;
  code: string | null;
  river: string | null;
  basin: string | null;
  startDate: string;
  endDate: string;
  role: string;
};

export function ExpeditionHistoryCard({ entries }: { entries: ExpeditionHistoryEntry[] }) {
  const today = new Date().toISOString().slice(0, 10);

  return (
    <Card className="space-y-3 p-4">
      <h2 className="font-medium">Expedition History</h2>
      {entries.length === 0 ? (
        <p className="text-muted-foreground text-sm">No expeditions on record.</p>
      ) : (
        <ul className="space-y-2">
          {entries.map((entry) => {
            const upcoming = entry.startDate > today;
            return (
              <li key={entry.id} className="flex items-center justify-between gap-2 rounded-md border p-2 text-sm">
                <div>
                  <div className="font-medium">{entry.title}</div>
                  <div className="text-muted-foreground text-xs">
                    {[entry.river, entry.basin].filter(Boolean).join(" · ") || entry.code}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2 text-right">
                  <div className="text-muted-foreground text-xs">
                    {formatDisplayDate(entry.startDate)} – {formatDisplayDate(entry.endDate)}
                  </div>
                  <Badge variant={upcoming ? "default" : "outline"}>{entry.role}</Badge>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
