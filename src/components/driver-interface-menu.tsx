"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Folder, ClipboardList } from "lucide-react";
import { Button } from "@/components/ui/button";
import { selectClassName } from "@/components/vehicle-checklist-form";
import { TyreLogDialog } from "@/components/tyre-log-dialog";

export type DriverFleetOption = {
  id: number;
  registrationNumber: string;
  callsign: string | null;
  assetType: "Vehicle" | "Trailer";
};

export function fleetOptionLabel(v: DriverFleetOption): string {
  if (v.assetType === "Trailer") return `${v.registrationNumber} - Trailer`;
  return v.callsign ? `${v.registrationNumber} - ${v.callsign}` : v.registrationNumber;
}

export type DriverDocumentEntry = {
  id: number;
  documentType: string;
  fileName: string;
};

// Pill-shaped buttons in the Wilderness brand palette (Cloud/Sunrise/Shadows)
// - forced literal colors in both light and dark mode (`!` important
// overrides the button variants' `dark:` classes) since this page
// intentionally ignores the app's theme.
const baseTileClassName =
  "h-auto flex-row justify-center gap-3 rounded-full py-6 text-xl font-bold";
const outlineGoldClassName = `${baseTileClassName} !border-2 !border-[#fcc00c] !bg-white !text-[#00271f] hover:!bg-neutral-50`;
const solidGoldClassName = `${baseTileClassName} !border-none !bg-[#fcc00c] !text-[#00271f] hover:!bg-[#e6b30b]`;
const solidForestClassName = `${baseTileClassName} !border-none !bg-[#536551] !text-white hover:!bg-[#465547]`;

export function DriverInterfaceMenu({
  fleet,
  documentsByVehicleId,
}: {
  fleet: DriverFleetOption[];
  documentsByVehicleId: Record<number, DriverDocumentEntry[]>;
}) {
  const [view, setView] = useState<"menu" | "documents">("menu");
  const [selectedId, setSelectedId] = useState("");

  if (view === "menu") {
    return (
      <div className="flex flex-col items-center gap-4">
        <Button
          variant="outline"
          className={`${outlineGoldClassName} w-[80%]`}
          onClick={() => setView("documents")}
        >
          <Folder className="size-7" />
          Documents
        </Button>
        <Link href="/checklist" className="block w-[80%]">
          <Button variant="outline" className={`${solidGoldClassName} w-full`}>
            <ClipboardList className="size-7" />
            Checklists
          </Button>
        </Link>
        <TyreLogDialog
          fleet={fleet}
          trigger={
            <Button variant="outline" className={`${solidForestClassName} w-[80%]`}>
              <Image src="/log-tyres-icon.png" alt="" width={36} height={36} className="size-9" />
              Log Tyres
            </Button>
          }
        />
      </div>
    );
  }

  const documents = selectedId ? (documentsByVehicleId[Number(selectedId)] ?? []) : [];

  return (
    <div className="space-y-4">
      <Button
        variant="ghost"
        size="sm"
        className="!text-[#00271f] hover:!bg-neutral-100"
        onClick={() => {
          setView("menu");
          setSelectedId("");
        }}
      >
        ← Back
      </Button>

      <div className="space-y-1">
        <label className="text-muted-foreground text-xs">Vehicle / Trailer</label>
        <select
          value={selectedId}
          onChange={(e) => setSelectedId(e.target.value)}
          className={selectClassName}
        >
          <option value="" disabled>
            Select a vehicle or trailer
          </option>
          {fleet.map((v) => (
            <option key={v.id} value={v.id}>
              {fleetOptionLabel(v)}
            </option>
          ))}
        </select>
      </div>

      {selectedId && (
        <div className="space-y-2">
          {documents.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              No documents uploaded for this vehicle yet.
            </p>
          ) : (
            documents.map((doc) => (
              <a
                key={doc.id}
                href={`/api/public-documents/${doc.id}`}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:bg-accent flex items-center justify-between rounded-md border px-3 py-2 text-sm"
              >
                <span>{doc.documentType}</span>
                <span className="text-muted-foreground text-xs underline-offset-4">
                  Download
                </span>
              </a>
            ))
          )}
        </div>
      )}
    </div>
  );
}
