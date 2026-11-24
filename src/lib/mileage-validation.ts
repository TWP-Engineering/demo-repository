// Catches odometer typos (e.g. a dropped digit), which otherwise silently
// rewrite the vehicle's Mileage and Next Service. Used everywhere a mileage is
// logged, both in the form (instant feedback, before photos upload) and in the
// server action (authoritative check).
const MAX_MILEAGE_JUMP_KM = 20000;

export function mileageRangeError(entered: number, lastRecorded: number): string | null {
  // A vehicle with no reading on record yet has nothing to compare against.
  if (lastRecorded <= 0) return null;

  const max = lastRecorded + MAX_MILEAGE_JUMP_KM;
  if (entered >= lastRecorded && entered <= max) return null;

  return `The last recorded mileage for this vehicle is ${lastRecorded.toLocaleString("en-US")} km, please recheck your mileage and try again.`;
}
