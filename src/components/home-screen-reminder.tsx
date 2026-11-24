"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";

const DISMISSED_KEY = "home-screen-reminder-dismissed";

// iPhones may wipe a website's saved data (including checklists waiting to be
// sent) if it isn't opened for 7 days - unless it's added to the home screen.
// So nudge iPhone users who are using the driver app in a normal Safari tab.
export function HomeScreenReminder() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const isIos = /iPad|iPhone|iPod/.test(navigator.userAgent);
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    let dismissed = false;
    try {
      dismissed = localStorage.getItem(DISMISSED_KEY) === "1";
    } catch {
      // Storage unavailable (e.g. private browsing) - just show the reminder.
    }
    // Deferred so the state update isn't synchronous within the effect.
    const id = window.setTimeout(() => setShow(isIos && !isStandalone && !dismissed), 0);
    return () => window.clearTimeout(id);
  }, []);

  if (!show) return null;

  function dismiss() {
    setShow(false);
    try {
      localStorage.setItem(DISMISSED_KEY, "1");
    } catch {
      // Ignore - it will simply show again next time.
    }
  }

  return (
    <div className="flex items-start gap-2 rounded-md border border-sky-300 bg-sky-50 p-3 text-xs text-sky-950">
      <p className="flex-1">
        <span className="font-medium">Add the driver app to your home screen.</span> Tap the Share
        button in Safari, then &ldquo;Add to Home Screen&rdquo;, and open it from there. This keeps
        checklists saved without signal safe until they&apos;re sent.
      </p>
      <button type="button" onClick={dismiss} aria-label="Dismiss" className="shrink-0">
        <X className="size-4" />
      </button>
    </div>
  );
}
