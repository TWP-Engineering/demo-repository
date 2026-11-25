type TripChecklistRow = {
  vehicleId: number;
  checklistType: "Pre-Expedition" | "Post-Expedition";
  tripName: string | null;
  submittedAt: Date;
};

type AssetChecklistRow = {
  vehicleId: number;
  trailerId: number | null;
  checklistType: "Pre-Expedition" | "Post-Expedition";
  submittedAt: Date;
};

// Vehicles and trailers currently on expedition: the latest checklist they
// appear on (a trailer appears on the checklists it was towed on) is a
// Pre-Expedition one that hasn't been followed by a Post-Expedition one yet,
// and staff haven't "parked" the asset since that Pre-Expedition was submitted.
// Same rule as openTripsByVehicle below. Returns vehicle/trailer id -> that
// Pre-Expedition checklist (which carries the trip name and driver).
export function assetsOnExpedition<T extends AssetChecklistRow>(
  rows: T[],
  parkedAtById: Map<number, Date> = new Map()
): Map<number, T> {
  const latest = new Map<number, T>();
  for (const row of rows) {
    for (const assetId of [row.vehicleId, row.trailerId]) {
      if (assetId == null) continue;
      const current = latest.get(assetId);
      if (!current || row.submittedAt > current.submittedAt) latest.set(assetId, row);
    }
  }
  return new Map(
    [...latest].filter(([assetId, row]) => {
      const parkedAt = parkedAtById.get(assetId);
      return row.checklistType === "Pre-Expedition" && !(parkedAt && parkedAt >= row.submittedAt);
    })
  );
}

// At most this many trips are offered, in case a vehicle has never had a
// Post-Expedition checklist and so has a long tail of "open" ones.
const MAX_OPEN_TRIPS = 3;

// A vehicle does one trip at a time, so its open trips - the ones a
// Post-Expedition checklist can close - are the Pre-Expedition checklists
// submitted since its latest Post-Expedition one. Offering these on the Post
// checklist (instead of free typing) keeps the Pre and Post trip names
// identical, so the Fleet Overview's Trip History can pair them.
// Returns vehicle id -> trip names, newest first, as originally typed.
export function openTripsByVehicle(rows: TripChecklistRow[]): Record<number, string[]> {
  const latestPost = new Map<number, number>();
  for (const row of rows) {
    if (row.checklistType !== "Post-Expedition") continue;
    latestPost.set(row.vehicleId, Math.max(latestPost.get(row.vehicleId) ?? 0, row.submittedAt.getTime()));
  }

  const result: Record<number, string[]> = {};
  const newestFirst = [...rows].sort((a, b) => b.submittedAt.getTime() - a.submittedAt.getTime());
  for (const row of newestFirst) {
    const name = row.tripName?.trim();
    if (row.checklistType !== "Pre-Expedition" || !name) continue;
    if (row.submittedAt.getTime() <= (latestPost.get(row.vehicleId) ?? 0)) continue;

    const trips = (result[row.vehicleId] ??= []);
    if (trips.length < MAX_OPEN_TRIPS && !trips.some((t) => t.toLowerCase() === name.toLowerCase())) {
      trips.push(name);
    }
  }
  return result;
}
