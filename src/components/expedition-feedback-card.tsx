import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { formatDisplayDate } from "@/lib/utils";

export type ExpeditionFeedbackEntry = {
  id: number;
  ratedRole: "Expedition Lead" | "Research Lead";
  expeditionName: string;
  rating: number | null;
  positiveComments: string | null;
  improvementComments: string | null;
  submittedAt: string;
};

export function ExpeditionFeedbackCard({ entries }: { entries: ExpeditionFeedbackEntry[] }) {
  return (
    <Card className="space-y-3 p-4">
      <h2 className="font-medium">Expedition Feedback</h2>
      {entries.length === 0 ? (
        <p className="text-muted-foreground text-sm">No post-expedition feedback on record.</p>
      ) : (
        <ul className="space-y-2">
          {entries.map((entry) => (
            <li key={entry.id} className="rounded-md border p-2 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium">{entry.expeditionName}</span>
                <div className="flex shrink-0 items-center gap-2">
                  <Badge variant="outline">{entry.ratedRole}</Badge>
                  {entry.rating !== null && <Badge>{entry.rating}/10</Badge>}
                </div>
              </div>
              <div className="text-muted-foreground mt-1 text-xs">{formatDisplayDate(entry.submittedAt)}</div>
              {entry.positiveComments && (
                <p className="mt-1 text-xs">
                  <span className="text-muted-foreground">Went well: </span>
                  {entry.positiveComments}
                </p>
              )}
              {entry.improvementComments && (
                <p className="mt-1 text-xs">
                  <span className="text-muted-foreground">To improve: </span>
                  {entry.improvementComments}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
