import { db } from "@/db";
import { vehicles } from "@/db/schema";
import { desc } from "drizzle-orm";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

function daysUntil(dateStr: string | null): number | null {
  if (!dateStr) return null;
  const diffMs = new Date(dateStr).getTime() - Date.now();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

function ServiceStatusBadge({
  currentMileage,
  nextServiceDueMileage,
}: {
  currentMileage: number;
  nextServiceDueMileage: number | null;
}) {
  if (nextServiceDueMileage == null) {
    return <Badge variant="secondary">No service data</Badge>;
  }
  const remaining = nextServiceDueMileage - currentMileage;
  if (remaining <= 0) {
    return <Badge variant="destructive">Overdue</Badge>;
  }
  if (remaining <= 2000) {
    return <Badge className="bg-amber-500 text-black">Due soon</Badge>;
  }
  return <Badge className="bg-emerald-600 text-white">OK</Badge>;
}

function LicenseDiscBadge({ expiry }: { expiry: string | null }) {
  const days = daysUntil(expiry);
  if (days == null) {
    return <Badge variant="secondary">Unknown</Badge>;
  }
  if (days < 0) {
    return <Badge variant="destructive">Expired</Badge>;
  }
  if (days <= 30) {
    return <Badge className="bg-amber-500 text-black">{days}d left</Badge>;
  }
  return <Badge className="bg-emerald-600 text-white">Valid</Badge>;
}

export default async function DashboardPage() {
  const fleet = await db
    .select()
    .from(vehicles)
    .orderBy(desc(vehicles.updatedAt));

  const overdueCount = fleet.filter(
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
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Fleet Overview
          </h1>
          <p className="text-muted-foreground text-sm">
            The Wilderness Project Logistics Dashboard
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-muted-foreground text-sm font-medium">
                Total Vehicles
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-semibold">{fleet.length}</div>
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
            {fleet.length === 0 ? (
              <p className="text-muted-foreground py-8 text-center text-sm">
                No vehicles yet. Add one to get started.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Callsign</TableHead>
                    <TableHead>Registration</TableHead>
                    <TableHead>Make / Model</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead className="text-right">Mileage</TableHead>
                    <TableHead>Service</TableHead>
                    <TableHead>License Disc</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {fleet.map((v) => (
                    <TableRow key={v.id}>
                      <TableCell className="font-medium">
                        {v.callsign ?? "—"}
                      </TableCell>
                      <TableCell>{v.registrationNumber}</TableCell>
                      <TableCell>{v.makeModel}</TableCell>
                      <TableCell>{v.currentLocation ?? "—"}</TableCell>
                      <TableCell className="text-right">
                        {v.currentMileage.toLocaleString()} km
                      </TableCell>
                      <TableCell>
                        <ServiceStatusBadge
                          currentMileage={v.currentMileage}
                          nextServiceDueMileage={v.nextServiceDueMileage}
                        />
                      </TableCell>
                      <TableCell>
                        <LicenseDiscBadge expiry={v.licenseDiscExpiry} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
