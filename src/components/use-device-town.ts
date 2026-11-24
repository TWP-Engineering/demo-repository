"use client";

import { useEffect, useState } from "react";
import { lookupTown } from "@/app/checklist/location-actions";

export type DeviceTown =
  | { status: "locating" }
  | { status: "found"; town: string }
  // GPS works without signal but the town lookup doesn't: keep the position
  // (rounded to ~1 km, town level is all we need) and let the server look the
  // town up when the queued checklist is sent.
  | { status: "positionOnly"; latitude: number; longitude: number }
  | { status: "unavailable" };

const round2 = (n: number) => Math.round(n * 100) / 100;

// Detects the nearest town of the device filling in a checklist. Resolves to
// "unavailable" when the browser has no geolocation, the driver refuses the
// permission prompt, there's no fix in time, or (online) no town is found - the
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
      .then(async ({ coords }): Promise<DeviceTown> => {
        const latitude = round2(coords.latitude);
        const longitude = round2(coords.longitude);
        if (!navigator.onLine) return { status: "positionOnly", latitude, longitude };
        try {
          const town = await lookupTown(latitude, longitude);
          return town ? { status: "found", town } : { status: "unavailable" };
        } catch {
          // The lookup itself couldn't reach the server - treat as offline.
          return { status: "positionOnly", latitude, longitude };
        }
      })
      .catch((): DeviceTown => ({ status: "unavailable" }))
      .then((next) => {
        if (!cancelled) setState(next);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}
