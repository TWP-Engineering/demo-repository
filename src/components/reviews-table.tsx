"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { DepartmentBadge } from "@/components/department-badge";
import { reviewStatusBadgeClassName, type ReviewStatus } from "@/lib/review-status";

export type ReviewsTableRow = {
  id: number;
  fullName: string;
  team: string;
  managerName: string;
  lastReviewDisplay: string;
  nextDueDisplay: string;
  status: ReviewStatus;
};

type ColumnKey = "fullName" | "team" | "managerName" | "lastReviewDisplay" | "nextDueDisplay" | "status";

// No real photos yet - initials-based placeholder until profile pictures exist.
function initials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

const COLUMNS: Array<{ key: ColumnKey; label: string; placeholder: string }> = [
  { key: "fullName", label: "Name", placeholder: "Search name..." },
  { key: "team", label: "Team", placeholder: "Search team..." },
  { key: "managerName", label: "Manager", placeholder: "Search manager..." },
  { key: "lastReviewDisplay", label: "Last Review", placeholder: "Search date..." },
  { key: "nextDueDisplay", label: "Next Due", placeholder: "Search date..." },
  { key: "status", label: "Status", placeholder: "Search status..." },
];

export function ReviewsTable({ rows }: { rows: ReviewsTableRow[] }) {
  const [filters, setFilters] = useState<Record<ColumnKey, string>>({
    fullName: "",
    team: "",
    managerName: "",
    lastReviewDisplay: "",
    nextDueDisplay: "",
    status: "",
  });

  const filtered = useMemo(() => {
    return rows.filter((row) =>
      COLUMNS.every(({ key }) => {
        const filterValue = filters[key].trim().toLowerCase();
        if (!filterValue) return true;
        return row[key].toLowerCase().includes(filterValue);
      })
    );
  }, [rows, filters]);

  function setFilter(key: ColumnKey, value: string) {
    setFilters((prev) => ({ ...prev, [key]: value }));
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          {COLUMNS.map(({ key, label, placeholder }) => (
            <TableHead key={key}>
              <div className="space-y-1.5">
                <div>{label}</div>
                <Input
                  value={filters[key]}
                  onChange={(e) => setFilter(key, e.target.value)}
                  placeholder={placeholder}
                  className="h-8 text-xs font-normal"
                />
              </div>
            </TableHead>
          ))}
          <TableHead />
        </TableRow>
      </TableHeader>
      <TableBody>
        {filtered.map((row) => (
          <TableRow key={row.id}>
            <TableCell className="font-medium">
              <div className="flex items-center gap-2">
                <span className="bg-muted text-muted-foreground flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-medium">
                  {initials(row.fullName)}
                </span>
                {row.fullName}
              </div>
            </TableCell>
            <TableCell>
              <DepartmentBadge team={row.team || null} />
            </TableCell>
            <TableCell className="text-muted-foreground">{row.managerName}</TableCell>
            <TableCell>{row.lastReviewDisplay}</TableCell>
            <TableCell>{row.nextDueDisplay}</TableCell>
            <TableCell>
              <Badge className={reviewStatusBadgeClassName(row.status)}>{row.status}</Badge>
            </TableCell>
            <TableCell>
              <Button variant="outline" size="sm" asChild>
                <Link href={`/reviews/${row.id}`}>View Profile</Link>
              </Button>
            </TableCell>
          </TableRow>
        ))}
        {filtered.length === 0 && (
          <TableRow>
            <TableCell colSpan={COLUMNS.length + 1} className="text-muted-foreground text-center">
              {rows.length === 0 ? "No team members yet." : "No team members match your search."}
            </TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  );
}
