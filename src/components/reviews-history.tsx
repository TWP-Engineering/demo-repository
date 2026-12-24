import Link from "next/link";
import { formatDisplayDate } from "@/lib/utils";
import { ReviewLineItemsView } from "@/components/review-line-items-view";

export type ReviewHistoryRow = {
  id: number;
  teamMemberId: number;
  fullName: string;
  reviewDate: string;
  reviewerName: string;
  notes: string | null;
  lineItems: Array<{ id: number; category: string; competency: string; rating: string | null; comments: string | null; sortOrder: number }>;
};

export function ReviewsHistory({ rows }: { rows: ReviewHistoryRow[] }) {
  if (rows.length === 0) {
    return <p className="text-muted-foreground text-sm">No reviews on record yet.</p>;
  }

  return (
    <ul className="space-y-2">
      {rows.map((r) => (
        <li key={r.id} className="rounded-md border p-3 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Link href={`/reviews/${r.teamMemberId}`} className="font-medium hover:underline">
              {r.fullName}
            </Link>
            <div className="flex items-center gap-2">
              <span className="font-medium">{formatDisplayDate(r.reviewDate)}</span>
              <span className="text-muted-foreground text-xs">{r.reviewerName}</span>
            </div>
          </div>
          {r.notes && <p className="text-muted-foreground mt-1 text-xs">{r.notes}</p>}
          {r.lineItems.length > 0 && <ReviewLineItemsView lineItems={r.lineItems} />}
        </li>
      ))}
    </ul>
  );
}
