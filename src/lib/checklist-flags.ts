import { TRAILER_SECTIONS, resolveItemLabel } from "@/lib/vehicle-checklist-items";

export const TRAILER_CHECKLIST_ITEM_KEYS = new Set(
  TRAILER_SECTIONS.flatMap((section) => section.items.map((item) => item.key))
);

// Routine checks that are too commonly flagged to be useful in issue
// summaries (driver-facing Issue History, staff Issues column) - excluded
// at the request of the user.
export const EXCLUDED_CHECKLIST_ITEM_KEYS = new Set([
  "battery",
  "tyres",
  "oil_level",
  "cooling_water",
  "brake_fluid",
  "windshield_water",
  "bullbar",
  "ubolts",
  "shock_absorber_bolts",
  "tow_bar",
]);

export type ChecklistFlagEntry = {
  id: string;
  itemId: number;
  date: Date;
  driverName: string;
  mileage: number;
  label: string;
  comment: string | null;
};

export type VehicleChecklistRow = {
  id: number;
  vehicleId: number;
  trailerId: number | null;
  towingTrailer: boolean;
  checklistType: string;
  checklistDate: string;
  driverName: string;
  mileage: number;
};

export type VehicleChecklistItemRow = {
  id: number;
  checklistId: number;
  itemKey: string;
  checked: boolean;
  comment: string | null;
  resolvedAt?: Date | null;
};

// Builds "Not OK" checklist item entries keyed by the vehicle (or towed
// trailer) they apply to. A trailer-section item on a checklist that was
// towing a trailer is attributed to the trailer itself, not the tow vehicle -
// matching how trailers are otherwise browsable everywhere in the app.
export function buildChecklistFlagsByVehicle(
  checklistRows: VehicleChecklistRow[],
  itemRows: VehicleChecklistItemRow[]
): Map<number, ChecklistFlagEntry[]> {
  const result = new Map<number, ChecklistFlagEntry[]>();
  function push(vehicleId: number, entry: ChecklistFlagEntry) {
    const list = result.get(vehicleId) ?? [];
    list.push(entry);
    result.set(vehicleId, list);
  }

  const checklistById = new Map(checklistRows.map((c) => [c.id, c]));
  for (const item of itemRows) {
    if (EXCLUDED_CHECKLIST_ITEM_KEYS.has(item.itemKey)) continue;
    if (item.checked && !(item.comment && item.comment.trim())) continue;
    const checklist = checklistById.get(item.checklistId);
    if (!checklist) continue;
    const isTrailerItem = TRAILER_CHECKLIST_ITEM_KEYS.has(item.itemKey);
    const targetVehicleId =
      isTrailerItem && checklist.towingTrailer && checklist.trailerId
        ? checklist.trailerId
        : checklist.vehicleId;
    push(targetVehicleId, {
      id: `vc-item-${item.id}`,
      itemId: item.id,
      date: new Date(checklist.checklistDate),
      driverName: checklist.driverName,
      mileage: checklist.mileage,
      label: resolveItemLabel(item.itemKey, checklist.checklistType),
      comment: item.comment,
    });
  }

  for (const list of result.values()) {
    list.sort((a, b) => b.date.getTime() - a.date.getTime());
  }

  return result;
}
