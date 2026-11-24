"use client";

import { useEffect, useState } from "react";
import { lookupTown } from "@/app/checklist/location-actions";

export type DeviceTown =
  | { status: "locating" }
  | { status: "found"; town: string }
  | { status: "unavailable" };

// Detects the nearest town of the device filling in a checklist. Resolves to
// "unavailable" when the browser has no geolocation, the driver refuses the
// permission prompt, there's no fix in time, or the town lookup fails - the
// form then falls back to the manual country picker.
export function useDeviceTown(): DeviceTown {
  const [state, setState] = useState<DeviceTown>({ status: "locating" });

  useEffect(() => {
    let cancelled = false;

    new Promise<GeolocationPosition>((resolve, reject) => {
      if (!("geolocation" in navigator)) return reject();
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        // Town level only, so a coarse, recently cached fix is fine and much faster.
        enableHighAccuracy: false,
        timeout: 20000,
        maximumAge: 10 * 60 * 1000,
      });
    })
      .then(({ coords }) => lookupTown(coords.latitude, coords.longitude))
      .catch(() => null)
      .then((town) => {
        if (!cancelled) setState(town ? { status: "found", town } : { status: "unavailable" });
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}
