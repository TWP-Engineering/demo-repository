import Image from "next/image";
import { isNull, asc, inArray } from "drizzle-orm";
import { db } from "@/db";
import {
  vehicles,
  vehicleDocuments,
  vehicleIssues,
  vehicleChecklists,
  vehicleChecklistItems,
  mileageHistory,
} from "@/db/schema";
import { Card, CardContent } from "@/components/ui/card";
import {
  DriverInterfaceMenu,
  type DriverDocumentEntry,
} from "@/components/driver-interface-menu";
import { buildChecklistFlagsByVehicle } from "@/lib/checklist-flags";
import type { VehicleOverviewEntry } from "@/components/vehicle-overview-dialog";
import { ServiceWorkerRegistration } from "@/components/service-worker-registration";
import { HomeScreenReminder } from "@/components/home-screen-reminder";
import { ChecklistOutboxStatus } from "@/components/checklist-outbox-status";

export const metadata = {
  title: "TWP Driver Interface",
};

export const dynamic = "force-dynamic";

export default async function DriverInterfacePage() {
  const [fleet, documents, issueRows, vehicleChecklistRows, vehicleChecklistItemRows, mileageRows] =
    await Promise.all([
      db
        .select({
          id: vehicles.id,
          registrationNumber: vehicles.registrationNumber,
          callsign: vehicles.callsign,
          assetType: vehicles.assetType,
          currentMileage: vehicles.currentMileage,
        })
        .from(vehicles)
        .where(isNull(vehicles.archivedAt))
        .orderBy(asc(vehicles.id)),
      db.select().from(vehicleDocuments),
      db.select().from(vehicleIssues),
      db.select().from(vehicleChecklists),
      db.select().from(vehicleChecklistItems),
      db
        .select({
          vehicleId: mileageHistory.vehicleId,
          km: mileageHistory.mileageRecorded,
          at: mileageHistory.dateRecorded,
        })
        .from(mileageHistory)
        .where(inArray(mileageHistory.source, ["App Checklist", "Service Invoice"]))
        .orderBy(asc(mileageHistory.dateRecorded)),
    ]);
  const lastMileageByVehicleId: Record<number, number> = Object.fromEntries(
    fleet.map((v) => [v.id, v.currentMileage])
  );
  const trailerIds = new Set(fleet.filter((v) => v.assetType === "Trailer").map((v) => v.id));

  // Issue reports no longer ask for mileage, so their odometer is approximated
  // from the latest checklist / service history reading on or before the issue.
  function estimatedOdometer(vehicleId: number, at: Date): number | null {
    let km: number | null = null;
    for (const row of mileageRows) {
      if (row.vehicleId !== vehicleId) continue;
      if (row.at > at) break;
      km = row.km;
    }
    return km;
  }
  const documentsByVehicleId: Record<number, DriverDocumentEntry[]> = {};
  for (const doc of documents) {
    const list = documentsByVehicleId[doc.vehicleId] ?? [];
    list.push({ id: doc.id, documentType: doc.documentType, fileName: doc.fileName });
    documentsByVehicleId[doc.vehicleId] = list;
  }

  const overviewByVehicleId: Record<number, VehicleOverviewEntry[]> = {};
  function pushOverviewEntry(vehicleId: number, entry: VehicleOverviewEntry) {
    const list = overviewByVehicleId[vehicleId] ?? [];
    list.push(entry);
    overviewByVehicleId[vehicleId] = list;
  }

  for (const issue of issueRows) {
    const estimatedKm = trailerIds.has(issue.vehicleId)
      ? null
      : estimatedOdometer(issue.vehicleId, issue.reportedAt);
    pushOverviewEntry(issue.vehicleId, {
      id: `issue-${issue.id}`,
      date: issue.reportedAt,
      source: "Issue Report",
      driverName: issue.driverName,
      label: issue.description,
      comment: null,
      severity: issue.severity,
      resolved: issue.resolvedAt != null,
      odometer:
        issue.mileage != null
          ? { km: issue.mileage, estimated: false }
          : estimatedKm != null
            ? { km: estimatedKm, estimated: true }
            : null,
    });
  }

  const checklistFlagsByVehicle = buildChecklistFlagsByVehicle(
    vehicleChecklistRows,
    vehicleChecklistItemRows
  );
  for (const [vehicleId, flags] of checklistFlagsByVehicle) {
    for (const flag of flags) {
      pushOverviewEntry(vehicleId, {
        id: flag.id,
        date: flag.date,
        source: "Vehicle Checklist",
        driverName: flag.driverName,
        label: flag.label,
        comment: flag.comment,
        // A trailer's flags come from the tow vehicle's checklist, whose
        // odometer isn't the trailer's.
        odometer: trailerIds.has(vehicleId) ? null : { km: flag.mileage, estimated: false },
      });
    }
  }

  for (const list of Object.values(overviewByVehicleId)) {
    list.sort((a, b) => b.date.getTime() - a.date.getTime());
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-4 sm:p-8">
      <div className="mx-auto w-full max-w-md space-y-4">
        <Card className="!border-none !bg-white">
          <CardContent className="space-y-4">
            <div className="flex items-center justify-center gap-3">
              <Image
                src="/twp-fleet-overview-vehicle.png"
                alt=""
                width={110}
                height={43}
                className="shrink-0"
              />
              <h1 className="text-2xl font-semibold tracking-tight !text-neutral-900">
                TWP Land Support
              </h1>
            </div>
            <ServiceWorkerRegistration />
            <HomeScreenReminder />
            <ChecklistOutboxStatus />
            <DriverInterfaceMenu
              fleet={fleet}
              documentsByVehicleId={documentsByVehicleId}
              overviewByVehicleId={overviewByVehicleId}
              lastMileageByVehicleId={lastMileageByVehicleId}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
