import Image from "next/image";
import { db } from "@/db";
import {
  vehicles,
  vehicleDocuments,
  serviceLogs,
  vehicleChecklists,
  vehicleChecklistItems,
  vehicleChecklistPhotos,
  toolkitChecklists,
  toolkitChecklistItems,
  toolkitChecklistPhotos,
  tyreLogs,
  vehicleIssues,
  vehicleIssuePhotos,
  alertRecipients,
} from "@/db/schema";
import { asc, desc } from "drizzle-orm";
import type {
  ChecklistWithItems,
  ToolkitChecklistWithItems,
} from "@/components/checklist-history-dialog";
import type { TyreLogEntry } from "@/components/tyre-log-summary-dialog";
import type { VehicleIssueEntry } from "@/components/issue-history-dialog";
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { SERVICE_DUE_SOON_KM } from "@/components/fleet-badges";
import { buildChecklistFlagsByVehicle } from "@/lib/checklist-flags";
import { assetsOnExpedition } from "@/lib/open-trips";
import { OnExpeditionDialog, type OnExpeditionEntry } from "@/components/on-expedition-dialog";
import { VehiclesTable } from "@/components/vehicles-table";
import { TrailersTable } from "@/components/trailers-table";
import { AddFleetAssetDialog } from "@/components/add-fleet-asset-dialog";
import { ArchivedFleetDialog } from "@/components/archived-fleet-dialog";
import { MailingListDialog } from "@/components/mailing-list-dialog";

// Summary card counts: green at zero (all good), the card's warning colour otherwise.
function summaryCountClassName(count: number, warningClassName: string): string {
  return `text-3xl font-semibold ${count > 0 ? warningClassName : "text-emerald-600"}`;
}

export default async function DashboardPage() {
  // All seven queries are independent of one another (no query depends on
  // another's result), so they run concurrently instead of as a serial
  // waterfall - this is the dominant cost on this page's load time.
  const [
    fleet,
    documents,
    invoiceLogs,
    checklists,
    checklistItemRows,
    checklistPhotoRows,
    toolkitChecklistRows,
    toolkitItemRows,
    toolkitPhotoRows,
    tyreLogRows,
    issueRows,
    issuePhotoRows,
    alertRecipientRows,
  ] = await Promise.all([
    db.select().from(vehicles).orderBy(asc(vehicles.id)),
    db.select().from(vehicleDocuments),
    db
      .select()
      .from(serviceLogs)
      .orderBy(desc(serviceLogs.serviceDate), desc(serviceLogs.id)),
    db
      .select()
      .from(vehicleChecklists)
      .orderBy(desc(vehicleChecklists.checklistDate), desc(vehicleChecklists.id)),
    db.select().from(vehicleChecklistItems),
    db.select().from(vehicleChecklistPhotos),
    db
      .select()
      .from(toolkitChecklists)
      .orderBy(desc(toolkitChecklists.checklistDate), desc(toolkitChecklists.id)),
    db.select().from(toolkitChecklistItems),
    db.select().from(toolkitChecklistPhotos),
    db.select().from(tyreLogs),
    db
      .select()
      .from(vehicleIssues)
      .orderBy(desc(vehicleIssues.reportedAt), desc(vehicleIssues.id)),
    db.select().from(vehicleIssuePhotos),
    db.select().from(alertRecipients),
  ]);

  const documentsByVehicle = new Map<number, (typeof documents)[number][]>();
  for (const doc of documents) {
    const list = documentsByVehicle.get(doc.vehicleId) ?? [];
    list.push(doc);
    documentsByVehicle.set(doc.vehicleId, list);
  }

  const serviceLogsByVehicle = new Map<number, (typeof invoiceLogs)[number][]>();
  for (const log of invoiceLogs) {
    const list = serviceLogsByVehicle.get(log.vehicleId) ?? [];
    list.push(log);
    serviceLogsByVehicle.set(log.vehicleId, list);
  }

  const itemsByChecklistId = new Map<number, (typeof checklistItemRows)[number][]>();
  for (const item of checklistItemRows) {
    const list = itemsByChecklistId.get(item.checklistId) ?? [];
    list.push(item);
    itemsByChecklistId.set(item.checklistId, list);
  }
  const checklistPhotosByChecklistId = new Map<number, (typeof checklistPhotoRows)[number][]>();
  for (const photo of checklistPhotoRows) {
    const list = checklistPhotosByChecklistId.get(photo.checklistId) ?? [];
    list.push(photo);
    checklistPhotosByChecklistId.set(photo.checklistId, list);
  }
  const checklistsByVehicle = new Map<number, ChecklistWithItems[]>();
  for (const checklist of checklists) {
    const list = checklistsByVehicle.get(checklist.vehicleId) ?? [];
    list.push({
      ...checklist,
      items: itemsByChecklistId.get(checklist.id) ?? [],
      photos: checklistPhotosByChecklistId.get(checklist.id) ?? [],
    });
    checklistsByVehicle.set(checklist.vehicleId, list);
  }

  const toolkitItemsByChecklistId = new Map<number, (typeof toolkitItemRows)[number][]>();
  for (const item of toolkitItemRows) {
    const list = toolkitItemsByChecklistId.get(item.checklistId) ?? [];
    list.push(item);
    toolkitItemsByChecklistId.set(item.checklistId, list);
  }
  const toolkitPhotosByChecklistId = new Map<number, (typeof toolkitPhotoRows)[number][]>();
  for (const photo of toolkitPhotoRows) {
    const list = toolkitPhotosByChecklistId.get(photo.checklistId) ?? [];
    list.push(photo);
    toolkitPhotosByChecklistId.set(photo.checklistId, list);
  }
  const toolkitChecklistsByVehicle = new Map<number, ToolkitChecklistWithItems[]>();
  for (const checklist of toolkitChecklistRows) {
    const list = toolkitChecklistsByVehicle.get(checklist.vehicleId) ?? [];
    list.push({
      ...checklist,
      items: toolkitItemsByChecklistId.get(checklist.id) ?? [],
      photos: toolkitPhotosByChecklistId.get(checklist.id) ?? [],
    });
    toolkitChecklistsByVehicle.set(checklist.vehicleId, list);
  }

  // Keeps the latest logged tyre per vehicle+position independently, rather
  // than only the rows from the single most recent submission - so logging
  // just one replacement tyre doesn't blank out the other three positions'
  // last known info.
  const latestLogByVehiclePosition = new Map<string, (typeof tyreLogRows)[number]>();
  for (const log of tyreLogRows) {
    const key = `${log.vehicleId}|${log.position}`;
    const current = latestLogByVehiclePosition.get(key);
    if (!current || log.submittedAt > current.submittedAt) {
      latestLogByVehiclePosition.set(key, log);
    }
  }
  const tyreLogsByVehicle = new Map<number, TyreLogEntry[]>();
  for (const log of latestLogByVehiclePosition.values()) {
    const list = tyreLogsByVehicle.get(log.vehicleId) ?? [];
    list.push({
      position: log.position,
      size: log.size,
      tyreType: log.tyreType,
      brand: log.brand,
      condition: log.condition,
      loggedDate: log.loggedDate,
      mileage: log.mileage,
    });
    tyreLogsByVehicle.set(log.vehicleId, list);
  }

  // A trailer's trips are the vehicle checklists it was towed on.
  const checklistsByTrailer = new Map<number, (typeof checklists)[number][]>();
  for (const checklist of checklists) {
    if (checklist.trailerId == null) continue;
    const list = checklistsByTrailer.get(checklist.trailerId) ?? [];
    list.push(checklist);
    checklistsByTrailer.set(checklist.trailerId, list);
  }

  const issuePhotosByIssueId = new Map<number, (typeof issuePhotoRows)[number][]>();
  for (const photo of issuePhotoRows) {
    const list = issuePhotosByIssueId.get(photo.issueId) ?? [];
    list.push(photo);
    issuePhotosByIssueId.set(photo.issueId, list);
  }

  // issueRows is already ordered newest-first, so each list's first entry is
  // the latest issue for that vehicle.
  const issuesByVehicle = new Map<number, VehicleIssueEntry[]>();
  const resolvedIssuesByVehicle = new Map<number, VehicleIssueEntry[]>();
  for (const issue of issueRows) {
    const target = issue.resolvedAt == null ? issuesByVehicle : resolvedIssuesByVehicle;
    const list = target.get(issue.vehicleId) ?? [];
    list.push({ ...issue, photos: issuePhotosByIssueId.get(issue.id) ?? [] });
    target.set(issue.vehicleId, list);
  }

  const checklistFlagsByVehicle = buildChecklistFlagsByVehicle(
    checklists,
    checklistItemRows.filter((item) => item.resolvedAt == null)
  );
  const resolvedChecklistFlagsByVehicle = buildChecklistFlagsByVehicle(
    checklists,
    checklistItemRows.filter((item) => item.resolvedAt != null)
  );

  const vehicleRegById = new Map(fleet.map((v) => [v.id, v.registrationNumber]));

  const activeFleet = fleet.filter((v) => !v.archivedAt);
  const archivedFleet = fleet.filter((v) => v.archivedAt);
  const fleetVehicles = activeFleet.filter((v) => v.assetType === "Vehicle");
  const trailers = activeFleet.filter((v) => v.assetType === "Trailer");

  const overdueCount = fleetVehicles.filter(
    (v) =>
      v.nextServiceDueMileage != null &&
      v.nextServiceDueMileage - v.currentMileage <= 0
  ).length;

  // Matches the orange Next Service badges; overdue vehicles have their own card.
  const dueSoonCount = fleetVehicles.filter((v) => {
    if (v.nextServiceDueMileage == null) return false;
    const remaining = v.nextServiceDueMileage - v.currentMileage;
    return remaining > 0 && remaining <= SERVICE_DUE_SOON_KM;
  }).length;

  // Same count as the Issues column badges: reported issues plus "Not OK"
  // checklist items, unresolved, on active vehicles and trailers.
  const outstandingIssueCount = activeFleet.reduce(
    (total, v) =>
      total + (issuesByVehicle.get(v.id)?.length ?? 0) + (checklistFlagsByVehicle.get(v.id)?.length ?? 0),
    0
  );

  const parkedAtById = new Map(
    fleet.filter((v) => v.parkedAt).map((v) => [v.id, v.parkedAt as Date])
  );
  const onExpedition = assetsOnExpedition(checklists, parkedAtById);
  const toExpeditionEntry = (asset: (typeof fleet)[number], towedBy?: boolean): OnExpeditionEntry | null => {
    const pre = onExpedition.get(asset.id);
    if (!pre) return null;
    return {
      assetId: asset.id,
      registration: asset.registrationNumber,
      trip: pre.tripName,
      driver: pre.driverName,
      since: pre.checklistDate,
      ...(towedBy ? { towedBy: vehicleRegById.get(pre.vehicleId) ?? "—" } : {}),
    };
  };
  const vehiclesOnExpedition = fleetVehicles
    .map((v) => toExpeditionEntry(v))
    .filter((e): e is OnExpeditionEntry => e !== null);
  const trailersOnExpedition = trailers
    .map((t) => toExpeditionEntry(t, true))
    .filter((e): e is OnExpeditionEntry => e !== null);

  return (
    <div className="min-h-screen p-6 md:p-10">
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Image
              src="/twp-fleet-overview-vehicle.png"
              alt=""
              width={110}
              height={43}
              className="shrink-0"
            />
            <div>
              <h1 className="text-2xl font-semibold tracking-tight">
                Fleet Overview
              </h1>
              <p className="text-muted-foreground text-sm">
                The Wilderness Project Logistics Dashboard
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <MailingListDialog recipients={alertRecipientRows} />
            <ArchivedFleetDialog archived={archivedFleet} />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-muted-foreground text-sm font-medium">
                Outstanding Issues
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className={summaryCountClassName(outstandingIssueCount, "text-rose-500")}>
                {outstandingIssueCount}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-muted-foreground text-sm font-medium">
                Service Due Soon (≤{SERVICE_DUE_SOON_KM.toLocaleString("en-US")} km)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className={summaryCountClassName(dueSoonCount, "text-orange-500")}>{dueSoonCount}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-muted-foreground text-sm font-medium">
                Service Overdue
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className={summaryCountClassName(overdueCount, "text-red-500")}>
                {overdueCount}
              </div>
            </CardContent>
          </Card>
          <OnExpeditionDialog
            title="Vehicles Currently on Expedition"
            entries={vehiclesOnExpedition}
            trigger={
              <button type="button" className="cursor-pointer rounded-xl text-left transition-shadow hover:shadow-md">
                <Card className="h-full">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-muted-foreground text-sm font-medium">
                      Vehicles Currently on Expedition
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-semibold">{vehiclesOnExpedition.length}</div>
                  </CardContent>
                </Card>
              </button>
            }
          />
          <OnExpeditionDialog
            title="Trailers Currently on Expedition"
            entries={trailersOnExpedition}
            trigger={
              <button type="button" className="cursor-pointer rounded-xl text-left transition-shadow hover:shadow-md">
                <Card className="h-full">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-muted-foreground text-sm font-medium">
                      Trailers Currently on Expedition
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-semibold">{trailersOnExpedition.length}</div>
                  </CardContent>
                </Card>
              </button>
            }
          />
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Vehicles</CardTitle>
            <CardAction>
              <AddFleetAssetDialog assetType="Vehicle" />
            </CardAction>
          </CardHeader>
          <CardContent>
            <VehiclesTable
              vehicles={fleetVehicles}
              trailers={trailers}
              documentsByVehicle={documentsByVehicle}
              serviceLogsByVehicle={serviceLogsByVehicle}
              checklistsByVehicle={checklistsByVehicle}
              toolkitChecklistsByVehicle={toolkitChecklistsByVehicle}
              vehicleRegById={vehicleRegById}
              tyreLogsByVehicle={tyreLogsByVehicle}
              issuesByVehicle={issuesByVehicle}
              checklistFlagsByVehicle={checklistFlagsByVehicle}
              resolvedIssuesByVehicle={resolvedIssuesByVehicle}
              resolvedChecklistFlagsByVehicle={resolvedChecklistFlagsByVehicle}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Trailers</CardTitle>
            <CardAction>
              <AddFleetAssetDialog assetType="Trailer" />
            </CardAction>
          </CardHeader>
          <CardContent>
            <TrailersTable
              trailers={trailers}
              documentsByVehicle={documentsByVehicle}
              tyreLogsByVehicle={tyreLogsByVehicle}
              checklistsByTrailer={checklistsByTrailer}
              issuesByVehicle={issuesByVehicle}
              resolvedIssuesByVehicle={resolvedIssuesByVehicle}
              resolvedChecklistFlagsByVehicle={resolvedChecklistFlagsByVehicle}
              checklistFlagsByVehicle={checklistFlagsByVehicle}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
