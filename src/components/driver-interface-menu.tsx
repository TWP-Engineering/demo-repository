"use client";

import { useLayoutEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Folder, ClipboardList, AlertTriangle, Stamp, Wrench, Download, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { selectClassName } from "@/components/vehicle-checklist-form";
import { TyreLogDialog } from "@/components/tyre-log-dialog";
import { ReportIssueDialog } from "@/components/report-issue-dialog";
import { AddCrossBorderDocumentDialog } from "@/components/add-cross-border-document-dialog";
import { LogServiceDialog } from "@/components/log-service-dialog";
import { VehicleOverviewDialog, type VehicleOverviewEntry } from "@/components/vehicle-overview-dialog";

export type DriverFleetOption = {
  id: number;
  registrationNumber: string;
  callsign: string | null;
  assetType: "Vehicle" | "Trailer";
};

export function fleetOptionLabel(v: DriverFleetOption): string {
  // Trailers are numbered instead of given callsigns (stored in `callsign`).
  if (v.assetType === "Trailer") {
    return v.callsign ? `${v.registrationNumber} - Trailer ${v.callsign}` : `${v.registrationNumber} - Trailer`;
  }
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
  "h-auto flex-row items-center justify-center gap-3 rounded-full py-6 text-xl font-bold";
const outlineTileClassName = `${baseTileClassName} !border-2 !bg-white !text-[#00271f] hover:!bg-neutral-50`;
const tileIconSlotClassName = "flex w-7 shrink-0 items-center justify-center";
const outlineSunriseClassName = `${outlineTileClassName} !border-[#fcc00c]`;
const outlineForestClassName = `${outlineTileClassName} !border-[#536551]`;
const outlineLeavesClassName = `${outlineTileClassName} !border-[#bdcc9f]`;
const outlineRiverClassName = `${outlineTileClassName} !border-[#4c7d7c]`;
const outlineSkyClassName = `${outlineTileClassName} !border-[#bcdee4]`;
const outlineRedClassName = `${outlineTileClassName} !border-red-500`;
const outlineDustClassName = `${outlineTileClassName} !border-[#e6e0d4]`;

// Every button centers its icon+label as one group, so each icon's x
// position depends on that button's own label width - they don't line up
// with each other. Rather than reflow the text (which must stay exactly
// where it renders today), each follower icon is nudged with a transform
// to match the reference icon's (Documents) left edge. transform doesn't
// affect layout, so the label position is untouched.
function useAlignIconsToReference(
  referenceRef: React.RefObject<HTMLSpanElement | null>,
  followerRefs: React.RefObject<HTMLSpanElement | null>[]
) {
  useLayoutEffect(() => {
    function align() {
      const referenceEl = referenceRef.current;
      if (!referenceEl) return;
      const referenceLeft = referenceEl.getBoundingClientRect().left;
      for (const ref of followerRefs) {
        const el = ref.current;
        if (!el) continue;
        el.style.transform = "";
        const currentLeft = el.getBoundingClientRect().left;
        el.style.transform = `translateX(${referenceLeft - currentLeft}px)`;
      }
    }
    align();
    window.addEventListener("resize", align);
    return () => window.removeEventListener("resize", align);
  }, [referenceRef, followerRefs]);
}

export function DriverInterfaceMenu({
  fleet,
  documentsByVehicleId,
  overviewByVehicleId,
  lastMileageByVehicleId,
}: {
  fleet: DriverFleetOption[];
  documentsByVehicleId: Record<number, DriverDocumentEntry[]>;
  overviewByVehicleId: Record<number, VehicleOverviewEntry[]>;
  lastMileageByVehicleId: Record<number, number>;
}) {
  const [view, setView] = useState<"menu" | "documents">("menu");
  const [selectedId, setSelectedId] = useState("");

  const documentsIconRef = useRef<HTMLSpanElement>(null);
  const checklistsIconRef = useRef<HTMLSpanElement>(null);
  const serviceIconRef = useRef<HTMLSpanElement>(null);
  const tyresIconRef = useRef<HTMLSpanElement>(null);
  const issueIconRef = useRef<HTMLSpanElement>(null);

  useAlignIconsToReference(documentsIconRef, [
    checklistsIconRef,
    serviceIconRef,
    tyresIconRef,
    issueIconRef,
  ]);

  if (view === "menu") {
    return (
      <div className="flex flex-col items-center gap-4">
        <Button
          variant="outline"
          className={`${outlineSunriseClassName} w-[80%]`}
          onClick={() => setView("documents")}
        >
          <span ref={documentsIconRef} className={tileIconSlotClassName}>
            <Folder className="size-7" />
          </span>
          Documents
        </Button>
        <Link href="/checklist" className="block w-[80%]">
          <Button variant="outline" className={`${outlineForestClassName} w-full`}>
            <span ref={checklistsIconRef} className={tileIconSlotClassName}>
              <ClipboardList className="size-7" />
            </span>
            Checklists
          </Button>
        </Link>
        <AddCrossBorderDocumentDialog
          fleet={fleet}
          trigger={
            <Button variant="outline" className={`${outlineLeavesClassName} w-[80%]`}>
              <span className={tileIconSlotClassName}>
                <Stamp className="size-7" />
              </span>
              IBDF/TIP/Carnet
            </Button>
          }
        />
        <LogServiceDialog
          fleet={fleet}
          lastMileageByVehicleId={lastMileageByVehicleId}
          trigger={
            <Button variant="outline" className={`${outlineSkyClassName} w-[80%]`}>
              <span ref={serviceIconRef} className={tileIconSlotClassName}>
                <Wrench className="size-7" />
              </span>
              Log Service
            </Button>
          }
        />
        <TyreLogDialog
          fleet={fleet}
          lastMileageByVehicleId={lastMileageByVehicleId}
          trigger={
            <Button variant="outline" className={`${outlineRiverClassName} w-[80%]`}>
              <span ref={tyresIconRef} className={tileIconSlotClassName}>
                <Image
                  src="/log-tyres-icon.png"
                  alt=""
                  width={28}
                  height={28}
                  className="size-7 invert"
                />
              </span>
              Log Tyres
            </Button>
          }
        />
        <VehicleOverviewDialog
          fleet={fleet}
          overviewByVehicleId={overviewByVehicleId}
          trigger={
            <Button variant="outline" className={`${outlineDustClassName} w-[80%]`}>
              <span className={tileIconSlotClassName}>
                <Clock className="size-7" />
              </span>
              Issue History
            </Button>
          }
        />
        <ReportIssueDialog
          fleet={fleet}
          trigger={
            <Button variant="outline" className={`${outlineRedClassName} w-[80%]`}>
              <span ref={issueIconRef} className={tileIconSlotClassName}>
                <AlertTriangle className="size-7" />
              </span>
              Report Issue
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

      <Button variant="outline" className="w-full !border-black !bg-black !text-white hover:!bg-neutral-800" asChild>
        <a href="/twp-safari-checklist.pdf" download>
          <Download className="size-4" />
          TWP Safari Checklist
        </a>
      </Button>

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
                <span className="!text-black">{doc.documentType}</span>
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
