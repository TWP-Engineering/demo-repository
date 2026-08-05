"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

const DEVICES = [
  { name: "iPhone SE", width: 375, height: 667 },
  { name: "iPhone 13 / 14", width: 390, height: 844 },
  { name: "iPhone 14 Pro Max", width: 430, height: 932 },
  { name: "Samsung Galaxy S21", width: 360, height: 800 },
  { name: "Google Pixel 7", width: 412, height: 915 },
] as const;

const PAGES = [
  { label: "Driver Interface", path: "/driverinterface" },
  { label: "Vehicle Checklist", path: "/checklist" },
] as const;

export default function MobilePreviewPage() {
  const [device, setDevice] = useState<(typeof DEVICES)[number]>(DEVICES[1]);
  const [targetPath, setTargetPath] = useState<string>(PAGES[0].path);
  const [reloadKey, setReloadKey] = useState(0);

  return (
    <div className="min-h-screen p-6 md:p-10">
      <div className="mx-auto max-w-5xl space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Mobile Preview</h1>
          <p className="text-muted-foreground text-sm">
            See what the driver-facing pages look like on common phone screen sizes.
          </p>
        </div>

        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            {PAGES.map((p) => (
              <button
                key={p.path}
                type="button"
                onClick={() => {
                  setTargetPath(p.path);
                  setReloadKey((k) => k + 1);
                }}
                className={cn(
                  "rounded-md border px-3 py-1.5 text-sm transition-colors",
                  targetPath === p.path
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-input bg-transparent hover:bg-accent"
                )}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {DEVICES.map((d) => (
              <button
                key={d.name}
                type="button"
                onClick={() => setDevice(d)}
                className={cn(
                  "rounded-md border px-3 py-1.5 text-sm transition-colors",
                  device.name === d.name
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-input bg-transparent hover:bg-accent"
                )}
              >
                {d.name}
                <span className="text-muted-foreground ml-1 text-xs">
                  {d.width}×{d.height}
                </span>
              </button>
            ))}
            <button
              type="button"
              onClick={() => setReloadKey((k) => k + 1)}
              className="rounded-md border border-input bg-transparent px-3 py-1.5 text-sm hover:bg-accent"
            >
              Reload
            </button>
          </div>
        </div>

        <div className="flex justify-center py-4">
          <div
            className="overflow-hidden rounded-[2.5rem] border-[10px] border-neutral-800 bg-black shadow-xl"
            style={{ width: device.width + 20, height: device.height + 20 }}
          >
            <iframe
              key={`${targetPath}-${reloadKey}`}
              src={targetPath}
              width={device.width}
              height={device.height}
              style={{ border: "none", display: "block" }}
              title={`${targetPath} preview on ${device.name}`}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
