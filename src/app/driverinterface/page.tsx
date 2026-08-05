import Image from "next/image";
import { isNull, asc } from "drizzle-orm";
import { db } from "@/db";
import { vehicles, vehicleDocuments } from "@/db/schema";
import { Card, CardContent } from "@/components/ui/card";
import {
  DriverInterfaceMenu,
  type DriverDocumentEntry,
} from "@/components/driver-interface-menu";

export const metadata = {
  title: "TWP Driver Interface",
};

export const dynamic = "force-dynamic";

export default async function DriverInterfacePage() {
  const [fleet, documents] = await Promise.all([
    db
      .select({
        id: vehicles.id,
        registrationNumber: vehicles.registrationNumber,
        callsign: vehicles.callsign,
        assetType: vehicles.assetType,
      })
      .from(vehicles)
      .where(isNull(vehicles.archivedAt))
      .orderBy(asc(vehicles.id)),
    db.select().from(vehicleDocuments),
  ]);
  const documentsByVehicleId: Record<number, DriverDocumentEntry[]> = {};
  for (const doc of documents) {
    const list = documentsByVehicleId[doc.vehicleId] ?? [];
    list.push({ id: doc.id, documentType: doc.documentType, fileName: doc.fileName });
    documentsByVehicleId[doc.vehicleId] = list;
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
            <DriverInterfaceMenu fleet={fleet} documentsByVehicleId={documentsByVehicleId} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
