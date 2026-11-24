import { Badge } from "@/components/ui/badge";
import { formatMonthYear } from "@/lib/utils";

export function daysUntil(dateStr: string | null): number | null {
  if (!dateStr) return null;
  const diffMs = new Date(dateStr).getTime() - Date.now();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

// A service is "due soon" (orange) within this many km - shared with the
// Fleet Overview's "Service Due Soon" card so the two always agree. The
// service-due email has its own threshold (SERVICE_DUE_THRESHOLD_KM).
export const SERVICE_DUE_SOON_KM = 3000;

export function ServiceStatusBadge({
  currentMileage,
  nextServiceDueMileage,
}: {
  currentMileage: number;
  nextServiceDueMileage: number | null;
}) {
  if (nextServiceDueMileage == null) {
    return <Badge variant="secondary">No service data</Badge>;
  }
  const remaining = nextServiceDueMileage - currentMileage;
  if (remaining <= 0) {
    return (
      <Badge variant="destructive">
        Overdue by {Math.abs(remaining).toLocaleString()} km
      </Badge>
    );
  }
  if (remaining <= SERVICE_DUE_SOON_KM) {
    return (
      <Badge className="bg-orange-500 text-black">
        {remaining.toLocaleString()} km left
      </Badge>
    );
  }
  return (
    <Badge className="bg-emerald-600 text-white">
      {remaining.toLocaleString()} km left
    </Badge>
  );
}

export function ExpiryBadge({ expiry }: { expiry: string | null }) {
  const days = daysUntil(expiry);
  if (days == null) {
    return <Badge variant="secondary">Unknown</Badge>;
  }
  if (days < 0) {
    return <Badge variant="destructive">Expired</Badge>;
  }
  if (days <= 30) {
    return <Badge className="bg-amber-500 text-black">{days}d left</Badge>;
  }
  return <Badge className="bg-emerald-600 text-white">Valid</Badge>;
}

// Background/text classes matching whatever color DateExpiryBadge would
// render for this expiry - reused by the "Add New" trigger in the
// Documents dialog so it visually tracks the License Disc column badge.
export function expiryStatusClassName(expiry: string | null): string {
  if (!expiry) return "bg-secondary text-secondary-foreground";
  const days = daysUntil(expiry);
  if (days != null && days < 0) return "bg-destructive text-white";
  if (days != null && days <= 30) return "bg-orange-500 text-black";
  return "bg-emerald-600 text-white";
}

export function DateExpiryBadge({ expiry }: { expiry: string | null }) {
  if (!expiry) {
    return <Badge variant="secondary">Unknown</Badge>;
  }
  return (
    <Badge className={expiryStatusClassName(expiry)}>
      {formatMonthYear(expiry)}
    </Badge>
  );
}

export function BoolBadge({ value }: { value: boolean }) {
  return value ? (
    <Badge className="bg-emerald-600 text-white">Yes</Badge>
  ) : (
    <Badge variant="secondary">No</Badge>
  );
}
