import type { InferSelectModel } from "drizzle-orm";
import type { vehicles } from "@/db/schema";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ExpiryBadge, BoolBadge } from "@/components/fleet-badges";
import { LicenseDiscDialog } from "@/components/license-disc-dialog";

type Vehicle = InferSelectModel<typeof vehicles>;

export function TrailersTable({ trailers }: { trailers: Vehicle[] }) {
  if (trailers.length === 0) {
    return (
      <p className="text-muted-foreground py-8 text-center text-sm">
        No trailers yet.
      </p>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Registration</TableHead>
          <TableHead>Purpose</TableHead>
          <TableHead>Location</TableHead>
          <TableHead>License Disc</TableHead>
          <TableHead>AA Carnet</TableHead>
          <TableHead>Insurance</TableHead>
          <TableHead>Police Clearance</TableHead>
          <TableHead>Notes</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {trailers.map((t) => (
          <TableRow key={t.id}>
            <TableCell className="font-medium">
              {t.registrationNumber}
            </TableCell>
            <TableCell>{t.equipment ?? "—"}</TableCell>
            <TableCell>{t.currentLocation ?? "—"}</TableCell>
            <TableCell>
              <LicenseDiscDialog
                vehicleId={t.id}
                registrationNumber={t.registrationNumber}
                expiry={t.licenseDiscExpiry}
              />
            </TableCell>
            <TableCell>
              <ExpiryBadge expiry={t.aaCarnetExpiry} />
            </TableCell>
            <TableCell>{t.insuranceDetails ?? "—"}</TableCell>
            <TableCell>
              <BoolBadge value={t.policeClearance ?? false} />
            </TableCell>
            <TableCell>{t.generalNotes ?? "—"}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
