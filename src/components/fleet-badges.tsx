import { Badge } from "@/components/ui/badge";

export function daysUntil(dateStr: string | null): number | null {
  if (!dateStr) return null;
  const diffMs = new Date(dateStr).getTime() - Date.now();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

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
  if (remaining <= 3000) {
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

export function DateExpiryBadge({ expiry }: { expiry: string | null }) {
  if (!expiry) {
    return <Badge variant="secondary">Unknown</Badge>;
  }
  const days = daysUntil(expiry);
  if (days != null && days < 0) {
    return <Badge variant="destructive">{expiry}</Badge>;
  }
  if (days != null && days <= 30) {
    return <Badge className="bg-orange-500 text-black">{expiry}</Badge>;
  }
  return <Badge className="bg-emerald-600 text-white">{expiry}</Badge>;
}

export function BoolBadge({ value }: { value: boolean }) {
  return value ? (
    <Badge className="bg-emerald-600 text-white">Yes</Badge>
  ) : (
    <Badge variant="secondary">No</Badge>
  );
}
