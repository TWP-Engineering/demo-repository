"use client";

import { useEffect } from "react";

// Registers public/sw.js, which keeps the driver app and checklist usable
// offline and sends queued checklists in the background where supported.
// Production only: in dev it would cache pages and fight hot reloading.
export function ServiceWorkerRegistration() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .catch((err) => console.error("Service worker registration failed:", err));
  }, []);

  return null;
}
