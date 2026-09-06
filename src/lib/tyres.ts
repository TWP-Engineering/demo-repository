export const TYRE_LOCATION_OPTIONS = ["Front", "Rear", "All"] as const;

// Fixed slots for the driver-facing Tyre Log form (src/components/tyre-log-dialog.tsx).
// Order matters - rendered as a 2x2 quadrant grid (top-left, top-right, bottom-left, bottom-right).
export const TYRE_POSITION_LABELS = [
  "Front Left",
  "Front Right",
  "Back Left",
  "Back Right",
] as const;

// The two spare wheels, rendered below the 2x2 quadrant grid. Kept separate
// from TYRE_POSITION_LABELS so "duplicate to all" on a fitted tyre only
// targets the other fitted tyres, not the spares.
export const SPARE_TYRE_POSITION_LABELS = ["Spare Wheel 1", "Spare Wheel 2"] as const;

// Every position logged for a vehicle (not a trailer) via the driver-facing
// Tyre Log form: the 4 fitted tyres plus the 2 spares.
export const ALL_TYRE_POSITION_LABELS = [
  ...TYRE_POSITION_LABELS,
  ...SPARE_TYRE_POSITION_LABELS,
] as const;

// Trailers only have one axle-equivalent pair, and don't track mileage -
// the Tyre Log form and summary use this set instead when a trailer is
// selected.
export const TRAILER_TYRE_POSITION_LABELS = ["Left Side", "Right Side"] as const;

export const TYRE_SIZE_OPTIONS = [
  "265/75R16",
  "275/70R16",
  "265/70R16",
  "Other",
] as const;

export const TYRE_CONDITION_OPTIONS = ["New", "Used - but still good", "Needs replacement soon"] as const;

export const TYRE_TYPE_OPTIONS = ["All Terrain", "Mud Terrain", "Sand Terrain"] as const;

export const TYRE_BRAND_OPTIONS = [
  "BF Goodrich",
  "Continental",
  "Dueler",
  "Dunlop",
  "General Grabber",
  "Goodyear",
  "Kapsen",
  "Michelin",
  "Yokohama",
  "Other",
] as const;
