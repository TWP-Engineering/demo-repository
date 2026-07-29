import Image from "next/image";
import { db } from "@/db";
import {
  vehicles,
  vehicleDocuments,
  serviceLogs,
  vehicleChecklists,
  vehicleChecklistItems,
} from "@/db/schema";
import { asc, desc } from "drizzle-orm";
import type { ChecklistWithItems } from "@/components/checklist-history-dialog";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { daysUntil } from "@/components/fleet-badges";
import { VehiclesTable } from "@/components/vehicles-table";
import { TrailersTable } from "@/components/trailers-table";

export default async function DashboardPage() {
  const fleet = await db.select().from(vehicles).orderBy(asc(vehicles.id));

  const documents = await db.select().from(vehicleDocuments);
  const documentsByVehicle = new Map<number, (typeof documents)[number][]>();
  for (const doc of documents) {
    const list = documentsByVehicle.get(doc.vehicleId) ?? [];
    list.push(doc);
    documentsByVehicle.set(doc.vehicleId, list);
  }

  const invoiceLogs = await db
    .select()
    .from(serviceLogs)
    .orderBy(desc(serviceLogs.serviceDate), desc(serviceLogs.id));
  const serviceLogsByVehicle = new Map<number, (typeof invoiceLogs)[number][]>();
  for (const log of invoiceLogs) {
    const list = serviceLogsByVehicle.get(log.vehicleId) ?? [];
    list.push(log);
    serviceLogsByVehicle.set(log.vehicleId, list);
  }

  const checklists = await db
    .select()
    .from(vehicleChecklists)
    .orderBy(desc(vehicleChecklists.checklistDate), desc(vehicleChecklists.id));
  const checklistItemRows = await db.select().from(vehicleChecklistItems);
  const itemsByChecklistId = new Map<number, (typeof checklistItemRows)[number][]>();
  for (const item of checklistItemRows) {
    const list = itemsByChecklistId.get(item.checklistId) ?? [];
    list.push(item);
    itemsByChecklistId.set(item.checklistId, list);
  }
  const checklistsByVehicle = new Map<number, ChecklistWithItems[]>();
  for (const checklist of checklists) {
    const list = checklistsByVehicle.get(checklist.vehicleId) ?? [];
    list.push({ ...checklist, items: itemsByChecklistId.get(checklist.id) ?? [] });
    checklistsByVehicle.set(checklist.vehicleId, list);
  }
  const vehicleRegById = new Map(fleet.map((v) => [v.id, v.registrationNumber]));

  const fleetVehicles = fleet.filter((v) => v.assetType === "Vehicle");
  const trailers = fleet.filter((v) => v.assetType === "Trailer");

  const overdueCount = fleetVehicles.filter(
    (v) =>
      v.nextServiceDueMileage != null &&
      v.nextServiceDueMileage - v.currentMileage <= 0
  ).length;

  const expiringDiscCount = fleet.filter((v) => {
    const days = daysUntil(v.licenseDiscExpiry);
    return days != null && days <= 30;
  }).length;

  return (
    <div className="min-h-screen p-6 md:p-10">
      <div className="mx-auto max-w-6xl space-y-6">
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

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-muted-foreground text-sm font-medium">
                Total Vehicles
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-semibold">
                {fleetVehicles.length}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-muted-foreground text-sm font-medium">
                Total Trailers
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-semibold">{trailers.length}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-muted-foreground text-sm font-medium">
                Service Overdue
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-semibold text-red-500">
                {overdueCount}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-muted-foreground text-sm font-medium">
                License Discs Expiring (30d)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-semibold text-amber-500">
                {expiringDiscCount}
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Vehicles</CardTitle>
          </CardHeader>
          <CardContent>
            <VehiclesTable
              vehicles={fleetVehicles}
              trailers={trailers}
              documentsByVehicle={documentsByVehicle}
              serviceLogsByVehicle={serviceLogsByVehicle}
              checklistsByVehicle={checklistsByVehicle}
              vehicleRegById={vehicleRegById}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Trailers</CardTitle>
          </CardHeader>
          <CardContent>
            <TrailersTable trailers={trailers} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
