import { Badge } from "@/components/ui/badge";

const RATING_BADGE_CLASS: Record<string, string> = {
  Excellent: "bg-emerald-600 text-white",
  "Very Good": "bg-emerald-600/70 text-white",
  Good: "bg-emerald-600/50 text-white",
  Mixed: "bg-orange-500 text-black",
  "Significant Issues": "bg-destructive text-white",
};

export function ReviewLineItemsView({
  lineItems,
}: {
  lineItems: Array<{ id: number; category: string; competency: string; rating: string | null; comments: string | null; sortOrder: number }>;
}) {
  const byCategory = new Map<string, typeof lineItems>();
  for (const item of [...lineItems].sort((a, b) => a.sortOrder - b.sortOrder)) {
    const list = byCategory.get(item.category) ?? [];
    list.push(item);
    byCategory.set(item.category, list);
  }

  return (
    <details className="group mt-2">
      <summary className="text-muted-foreground cursor-pointer text-xs font-medium">
        {lineItems.length} categor{lineItems.length === 1 ? "y" : "ies"} rated
      </summary>
      <div className="mt-2 space-y-3">
        {Array.from(byCategory.entries()).map(([category, items]) => (
          <div key={category}>
            <div className="text-xs font-semibold">{category}</div>
            <ul className="mt-1 space-y-1">
              {items.map((item) => (
                <li key={item.id} className="flex items-start justify-between gap-2 text-xs">
                  <div>
                    <span className="font-medium">{item.competency}</span>
                    {item.comments && <span className="text-muted-foreground"> — {item.comments}</span>}
                  </div>
                  {item.rating && (
                    <Badge className={`${RATING_BADGE_CLASS[item.rating] ?? ""} shrink-0`}>{item.rating}</Badge>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </details>
  );
}
